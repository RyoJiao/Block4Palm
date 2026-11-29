const {
  app,
  BrowserWindow,
  Menu,
  dialog,
  ipcMain,
  shell,
  clipboard,
} = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const {
  validateSaveRequest,
  isAllowedExternalUrl,
} = require("./file-policy.cjs");
const { createAccountStore } = require("./accounts.cjs");
const APP_VERSION = require("./package.json").version;
const { createRecoveryStore } = require("./recovery.cjs");
const { atomicWriteFile, validateCaseExport, writeCaseDirectory } = require("./case-files.cjs");
app.setName("Block4Palm");
// Retain the existing account store and Chromium preferences across the rename.
const legacyUserData = process.env?.BLOCK4PALM_USER_DATA
  ? path.resolve(process.env.BLOCK4PALM_USER_DATA)
  : path.join(app.getPath("appData"), "AeroBlockStudio");
require("node:fs").mkdirSync(legacyUserData, { recursive: true });
app.setPath("userData", legacyUserData);
if (process.platform === "win32")
  app.setAppUserModelId("AeroBlock.PALM.Studio");
let mainWindow,
  accounts,
  recovery,
  user = null,
  saving = false,
  locale = 0;
const editorPath = path.join(__dirname, "ui", "index.html"),
  editorUrl = pathToFileURL(editorPath).href;
const words = {
  save: ["保存", "Save", "保存", "Speichern", "Guardar", "Enregistrer"],
  unsaved: [
    "场景有未保存的修改。",
    "The scene has unsaved changes.",
    "シーンに未保存の変更があります。",
    "Die Szene hat ungespeicherte Änderungen.",
    "Hay cambios sin guardar.",
    "La scène contient des modifications non enregistrées.",
  ],
  stay: [
    "返回编辑",
    "Return to editor",
    "編集に戻る",
    "Zurück zum Editor",
    "Volver al editor",
    "Retour à l’éditeur",
  ],
  quit: [
    "放弃修改并退出",
    "Discard and exit",
    "変更を破棄して終了",
    "Verwerfen und beenden",
    "Descartar y salir",
    "Ignorer et quitter",
  ],
};
function isEditor(e) {
  return !!(
    mainWindow &&
    !mainWindow.isDestroyed() &&
    e.sender === mainWindow.webContents &&
    e.senderFrame === mainWindow.webContents.mainFrame &&
    e.senderFrame.url === editorUrl
  );
}
function requireEditor(e, login = true) {
  if (!isEditor(e) || (login && !user)) throw Error("Unauthorized request");
}
ipcMain.handle("aeroblock:login", (e, username, password) => {
  requireEditor(e, false);
  user = accounts.login(username, password);
  return user ? { ok: true, user } : { ok: false, code: "invalidLogin" };
});
ipcMain.handle("block4palm:account-state", (e) => {
  requireEditor(e, false);
  return { needsSetup: accounts.needsSetup() };
});
ipcMain.handle("block4palm:account-create", (e, username, password) => {
  requireEditor(e, false);
  const result = accounts.createFirstAccount(username, password);
  if (result.ok) user = result.user;
  return result;
});
ipcMain.handle("aeroblock:logout", (e) => {
  requireEditor(e);
  user = null;
  return true;
});
ipcMain.handle("aeroblock:password", (e, oldPassword, newPassword) => {
  requireEditor(e);
  return accounts.changePassword(user.username, oldPassword, newPassword);
});
ipcMain.handle("aeroblock:language", (e, lang) => {
  requireEditor(e, false);
  const index = ["zh", "en", "ja", "de", "es", "fr"].indexOf(lang);
  if (index >= 0) locale = index;
  return true;
});
ipcMain.handle("aeroblock:copy", (e, text) => {
  requireEditor(e);
  if (typeof text !== "string" || text.length > 500000)
    throw Error("Invalid clipboard request");
  clipboard.writeText(text);
  return true;
});
ipcMain.handle("aeroblock:save", async (e, request) => {
  requireEditor(e);
  if (saving) throw Error("Save dialog already open");
  const payload = validateSaveRequest(request);
  saving = true;
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: words.save[locale] + " " + payload.name,
      defaultPath: path.join(app.getPath("documents"), payload.name),
      filters: [{ name: payload.label, extensions: [payload.dialogExtension] }],
      properties: ["showOverwriteConfirmation", "createDirectory"],
    });
    if (result.canceled || !result.filePath) return { saved: false };
    await atomicWriteFile(result.filePath, payload.bytes);
    return { saved: true, filename: path.basename(result.filePath) };
  } finally {
    saving = false;
  }
});
ipcMain.handle("block4palm:case-export", async (e, request) => {
  requireEditor(e);
  if (saving) throw Error("Save dialog already open");
  const payload = validateCaseExport(request);
  saving = true;
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: words.save[locale] + " " + payload.caseName,
      defaultPath: app.getPath("documents"),
      properties: ["openDirectory", "createDirectory"],
    });
    if (result.canceled || !result.filePaths?.length) return { saved: false };
    return await writeCaseDirectory(result.filePaths[0], payload);
  } finally {
    saving = false;
  }
});
ipcMain.handle("block4palm:draft-save", (e, text) => {
  requireEditor(e);
  return recovery.save(user.username, text);
});
ipcMain.handle("block4palm:draft-read", (e) => {
  requireEditor(e);
  return recovery.read(user.username);
});
function createWindow() {
  recovery = createRecoveryStore(path.join(app.getPath("userData"), "drafts"));
  accounts = createAccountStore(path.join(app.getPath("userData"), "users.json"));
  accounts.ensurePresetAccount();
  Menu.setApplicationMenu(null);
  mainWindow = new BrowserWindow({
    title: `Block4Palm三维城市环境建模软件 V${APP_VERSION}`,
    width: 1520,
    height: 960,
    minWidth: 1050,
    minHeight: 680,
    backgroundColor: "#101922",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
    },
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.webContents.on(
    "did-start-navigation",
    (_e, _url, inPlace, isMainFrame) => {
      if (isMainFrame && !inPlace) user = null;
    },
  );
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) shell.openExternal(url).catch(() => {});
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (e, url) => {
    if (url !== editorUrl) e.preventDefault();
  });
  mainWindow.webContents.on("will-attach-webview", (e) => e.preventDefault());
  mainWindow.webContents.session.setPermissionRequestHandler(
    (_wc, _permission, callback) => callback(false),
  );
  mainWindow.webContents.session.setPermissionCheckHandler(() => false);
  mainWindow.webContents.on("will-prevent-unload", (e) => {
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: "question",
      title: `Block4Palm三维城市环境建模软件 V${APP_VERSION}`,
      message: words.unsaved[locale],
      buttons: [words.stay[locale], words.quit[locale]],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
    });
    if (choice === 1) e.preventDefault();
  });
  mainWindow.loadFile(editorPath).catch((error) => {
    dialog.showErrorBox("Block4Palm", error.message);
    app.exit(1);
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
    user = null;
  });
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
  app
    .whenReady()
    .then(createWindow)
    .catch((e) => {
      dialog.showErrorBox("Block4Palm", e.message);
      app.exit(1);
    });
  app.on("window-all-closed", () => app.quit());
}
