const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const { EventEmitter } = require("node:events");
const { pathToFileURL } = require("node:url");
const {
  validateSaveRequest,
  isAllowedExternalUrl,
} = require("../file-policy.cjs");

test("Save requests preserve UTF-8 scene JSON and the exact NetCDF bytes", async () => {
  const sceneText = '{"name":"焦涵的场景","objects":[]}';
  assert.equal(
    validateSaveRequest({
      name: "scene.json",
      type: "application/json",
      data: sceneText,
    }).bytes.toString("utf8"),
    sceneText,
  );
  const { exampleScene, exportStatic } = await import("../src/core.mjs");
  const result = exportStatic(exampleScene());
  const accepted = validateSaveRequest({
    name: "aeroblock_static.nc",
    type: "application/x-netcdf",
    data: result.bytes,
  });
  assert.deepEqual(accepted.bytes, Buffer.from(result.bytes));
  const p3d = validateSaveRequest({
    name: "street_3_p3d",
    type: "text/x-fortran",
    data: "&runtime_parameters end_time=1.0 /",
  });
  assert.equal(p3d.extension, "p3d");
  assert.equal(p3d.dialogExtension, "*");
  const nc = validateSaveRequest({
    name: "street_3_static",
    type: "application/x-netcdf",
    data: result.bytes,
  });
  assert.equal(nc.dialogExtension, "*");
});

test("File bridge rejects invalid paths, executable suffixes, malformed JSON and invalid NetCDF", () => {
  for (const request of [
    { name: "../scene.json", type: "application/json", data: "{}" },
    { name: "run.exe", type: "application/x-netcdf", data: new Uint8Array(8) },
    { name: "scene.json", type: "application/json", data: "{" },
    { name: "scene.nc", type: "application/x-netcdf", data: new Uint8Array(8) },
    { name: "scene.json", type: "text/plain", data: "{}" },
  ])
    assert.throws(() => validateSaveRequest(request));
  assert.equal(
    isAllowedExternalUrl("https://docs.palm-model.com/25.04/"),
    true,
  );
  for (const url of [
    "file:///C:/Windows/System32/cmd.exe",
    "https://example.com/",
    "https://docs.palm-model.com.evil.test/",
    "javascript:alert(1)",
  ]) {
    assert.equal(isAllowedExternalUrl(url), false);
  }
});

test("Native save flow handles cancellation, chosen paths and untrusted renderer requests", async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "aeroblock-test-"));
  try {
    const root = path.resolve(__dirname, "..");
    const handlers = new Map();
    let window;
    let nextDialog = { canceled: true };
    let nextOpenDialog = { canceled: true };
    let dialogCalls = 0;
    let openDialogCalls = 0;
    class Window extends EventEmitter {
      constructor(options) {
        super();
        assert.equal(options.webPreferences.nodeIntegration, false);
        assert.equal(options.webPreferences.contextIsolation, true);
        assert.equal(options.webPreferences.sandbox, true);
        this.webContents = new EventEmitter();
        this.webContents.mainFrame = {
          url: pathToFileURL(path.join(root, "ui/index.html")).href,
        };
        this.webContents.setWindowOpenHandler = () => {};
        this.webContents.session = {
          setPermissionRequestHandler() {},
          setPermissionCheckHandler() {},
        };
        this.webContents.send = () => {};
        window = this;
      }
      isDestroyed() {
        return false;
      }
      loadFile() {
        return Promise.resolve();
      }
      show() {}
    }
    const app = new EventEmitter(),
      savedPaths = {};
    Object.assign(app, {
      setName(value) {
        assert.equal(value, "Block4Palm");
      },
      setPath(key, value) {
        assert.equal(key, "userData");
        assert.equal(value, path.join(temp, "AeroBlockStudio"));
        assert.ok(fs.statSync(value).isDirectory());
        savedPaths[key] = value;
      },
      setAppUserModelId() {},
      requestSingleInstanceLock: () => true,
      whenReady: () => Promise.resolve(),
      getPath: (key) => savedPaths[key] || temp,
      quit() {},
      exit() {},
    });
    const electron = {
      app,
      BrowserWindow: Window,
      Menu: { setApplicationMenu() {}, buildFromTemplate: (x) => x },
      ipcMain: { handle: (name, callback) => handlers.set(name, callback) },
      dialog: {
        showSaveDialog: async () => {
          dialogCalls++;
          return nextDialog;
        },
        showOpenDialog: async () => {
          openDialogCalls++;
          return nextOpenDialog;
        },
        showErrorBox() {},
        showMessageBoxSync: () => 0,
      },
      shell: { openExternal: async () => {} },
      clipboard: { writeText() {} },
    };
    // Existing personal accounts remain usable when the built-in account is added.
    createAccountStore(path.join(temp, "AeroBlockStudio", "users.json"))
      .createFirstAccount("researcher", "my-local-password");
    vm.runInNewContext(fs.readFileSync(path.join(root, "main.cjs"), "utf8"), {
      require: (name) =>
        name === "electron"
          ? electron
          : name.startsWith(".")
            ? require(path.join(root, name))
            : require(name),
      __dirname: root,
      process: { platform: "win32" },
      console,
    });
    await new Promise((resolve) => setImmediate(resolve));
    const event = {
      sender: window.webContents,
      senderFrame: window.webContents.mainFrame,
    };
    const save = handlers.get("aeroblock:save");
    const login = handlers.get("aeroblock:login");
    const logout = handlers.get("aeroblock:logout");
    const accountState = handlers.get("block4palm:account-state");
    const createAccount = handlers.get("block4palm:account-create");
    const exportCase = handlers.get("block4palm:case-export");
    const { createCaseExport } = await import("../src/case-export.mjs");
    const { blankScene } = await import("../src/core.mjs");
    const small = blankScene();
    Object.assign(small.domain, { lx: 4, ly: 4, dx: 1, dy: 1, dz: 1, nz: 8 });
    small.run.inflow = false;
    const casePayload = createCaseExport(small);
    const request = {
      name: "aeroblock_scene.json",
      type: "application/json",
      data: '{"name":"场景"}',
    };
    await assert.rejects(() => save(event, request));
    await assert.rejects(() => exportCase(event, casePayload), /Unauthorized/);
    assert.equal(accountState(event).needsSetup, false);
    assert.throws(() => createAccount({
      sender: window.webContents,
      senderFrame: { url: "https://example.com" },
    }, "researcher", "my-local-password"), /Unauthorized/);
    assert.equal(login(event, "researcher", "wrong").ok, false);
    assert.equal(login(event, "researcher", "my-local-password").ok, true);
    assert.equal(accountState(event).needsSetup, false);
    assert.equal(createAccount(event, "replacement", "other-password").code, "setupClosed");
    assert.equal((await save(event, request)).saved, false);
    assert.deepEqual(fs.readdirSync(temp), ["AeroBlockStudio"]);
    assert.ok(fs.existsSync(path.join(temp, "AeroBlockStudio", "users.json")));
    nextDialog = {
      canceled: false,
      filePath: path.join(temp, "用户选择的场景.json"),
    };
    const saved = await save(event, request);
    assert.equal(saved.saved, true);
    assert.equal(fs.readFileSync(nextDialog.filePath, "utf8"), request.data);
    await assert.rejects(() => exportCase({
      sender: window.webContents,
      senderFrame: { url: "https://example.com" },
    }, casePayload), /Unauthorized/);
    const caseParent = path.join(temp, "case-exports");
    fs.mkdirSync(caseParent);
    assert.equal((await exportCase(event, casePayload)).saved, false);
    assert.deepEqual(fs.readdirSync(caseParent), []);
    nextOpenDialog = { canceled: false, filePaths: [caseParent] };
    const caseSaved = await exportCase(event, casePayload);
    assert.equal(caseSaved.saved, true);
    assert.deepEqual(fs.readdirSync(caseParent), [caseSaved.folder]);
    assert.equal(fs.readdirSync(path.join(caseParent, caseSaved.folder)).length, 7);
    assert.equal(openDialogCalls, 2);
    await assert.rejects(() =>
      save(
        {
          sender: window.webContents,
          senderFrame: { url: "https://example.com" },
        },
        request,
      ),
    );
    assert.equal(dialogCalls, 2);
    logout(event);
    await assert.rejects(() => save(event, request));
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

const { createAccountStore, hashPassword } = require("../accounts.cjs");
test("first use creates a personal account and persists password changes without plaintext", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "aeroblock-auth-"));
  try {
    const file = path.join(temp, "users.json");
    const store = createAccountStore(file);
    assert.equal(store.needsSetup(), true);
    assert.equal(store.login("researcher", "wrong"), null);
    assert.equal(store.createFirstAccount("researcher", "my-local-password").ok, true);
    assert.equal(store.needsSetup(), false);
    assert.equal(store.login("researcher", "my-local-password").username, "researcher");
    assert.equal(
      store.changePassword("researcher", "wrong", "new-password").ok,
      false,
    );
    assert.equal(
      store.changePassword("researcher", "my-local-password", "new-password").ok,
      true,
    );
    const reopened = createAccountStore(file);
    assert.equal(reopened.login("researcher", "my-local-password"), null);
    assert.ok(reopened.login("researcher", "new-password"));
    assert.ok(!fs.readFileSync(file, "utf8").includes("new-password"));
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test("setup validates credentials and stale setup screens cannot overwrite saved accounts", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "block4palm-setup-"));
  try {
    const file = path.join(temp, "users.json");
    const store = createAccountStore(file), stale = createAccountStore(file);
    for (const name of ["", "has space", "../path", "a\n", "x".repeat(65), null])
      assert.equal(store.createFirstAccount(name, "valid-password").code, "usernameRule");
    for (const password of ["", "short", "x".repeat(1025), null])
      assert.equal(store.createFirstAccount("researcher", password).code, "passwordRule");
    assert.equal(fs.existsSync(file), false);
    assert.equal(store.createFirstAccount("研究者_1", "valid-password").ok, true);
    const saved = fs.readFileSync(file, "utf8");
    assert.equal(stale.createFirstAccount("replacement", "other-password").code, "setupClosed");
    assert.equal(fs.readFileSync(file, "utf8"), saved);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test("existing account stores and drafts remain unchanged when opening the new version", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "block4palm-existing-"));
  try {
    const file = path.join(temp, "users.json");
    const records = [{ username: "legacy.user", ...hashPassword("legacy-password") }];
    const saved = JSON.stringify(records, null, 2);
    fs.writeFileSync(file, saved);
    fs.mkdirSync(path.join(temp, "drafts"));
    fs.writeFileSync(path.join(temp, "drafts", "keep.json"), "keep-this-draft");
    const store = createAccountStore(file);
    assert.equal(store.needsSetup(), false);
    assert.equal(store.login("legacy.user", "legacy-password").username, "legacy.user");
    assert.equal(store.createFirstAccount("new-user", "new-password").code, "setupClosed");
    assert.equal(fs.readFileSync(file, "utf8"), saved);
    assert.equal(fs.readFileSync(path.join(temp, "drafts", "keep.json"), "utf8"), "keep-this-draft");
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test("failed account writes leave the previous credentials usable and remove temporary files", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "block4palm-auth-failure-"));
  const originalRename = fs.renameSync;
  try {
    const file = path.join(temp, "users.json"), store = createAccountStore(file);
    fs.renameSync = () => { throw new Error("Simulated save failure"); };
    assert.throws(() => store.createFirstAccount("researcher", "old-password"), /Simulated/);
    assert.equal(store.needsSetup(), true);
    assert.deepEqual(fs.readdirSync(temp), []);
    fs.renameSync = originalRename;
    store.createFirstAccount("researcher", "old-password");
    const saved = fs.readFileSync(file, "utf8");
    fs.renameSync = () => { throw new Error("Simulated save failure"); };
    assert.throws(() => store.changePassword("researcher", "old-password", "new-password"), /Simulated/);
    assert.ok(store.login("researcher", "old-password"));
    assert.equal(store.login("researcher", "new-password"), null);
    assert.equal(fs.readFileSync(file, "utf8"), saved);
    assert.deepEqual(fs.readdirSync(temp), ["users.json"]);
  } finally {
    fs.renameSync = originalRename;
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test("invalid saved accounts fail closed instead of resetting the local account", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "block4palm-invalid-auth-"));
  try {
    const file = path.join(temp, "users.json");
    for (const saved of ['{}', '[{"username":"broken"}]', 'not json']) {
      fs.writeFileSync(file, saved);
      assert.throws(() => createAccountStore(file));
      assert.equal(fs.readFileSync(file, "utf8"), saved);
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test("an account temporary-file collision preserves the other writer's file", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "block4palm-auth-collision-"));
  const originalOpen = fs.openSync;
  let otherFile;
  try {
    const store = createAccountStore(path.join(temp, "users.json"));
    const intercept = (filename, ...args) => {
      if (String(filename).endsWith(".tmp")) {
        otherFile = filename;
        fs.openSync = originalOpen;
        fs.writeFileSync(otherFile, "owned by another writer");
        fs.openSync = intercept;
        throw Object.assign(Error("Temporary file exists"), { code: "EEXIST" });
      }
      return originalOpen(filename, ...args);
    };
    fs.openSync = intercept;
    assert.throws(() => store.createFirstAccount("researcher", "local-password"),
      { code: "EEXIST" });
    fs.openSync = originalOpen;
    assert.equal(fs.readFileSync(otherFile, "utf8"), "owned by another writer");
    assert.equal(store.needsSetup(), true);
  } finally {
    fs.openSync = originalOpen;
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
