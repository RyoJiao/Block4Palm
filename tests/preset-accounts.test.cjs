const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createAccountStore, hashPassword } = require("../accounts.cjs");

function accountFile(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "block4palm-preset-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return path.join(root, "users.json");
}

test("new installations add the hashed preset once and reject an incorrect password", (t) => {
  const file = accountFile(t), store = createAccountStore(file);
  assert.equal(store.needsSetup(), true);
  assert.equal(store.ensurePresetAccount().added, true);
  assert.equal(store.needsSetup(), false);
  assert.equal(store.login("kyoto", "incorrect-password"), null);
  const saved = fs.readFileSync(file, "utf8"), records = JSON.parse(saved);
  assert.deepEqual(records.map((record) => record.username), ["kyoto"]);
  assert.match(records[0].salt, /^[a-f0-9]{32}$/);
  assert.match(records[0].hash, /^[a-f0-9]{64}$/);
  assert.equal(Object.hasOwn(records[0], "password"), false);
  assert.equal(store.ensurePresetAccount().added, false);
  const reopened = createAccountStore(file);
  assert.equal(reopened.ensurePresetAccount().added, false);
  assert.equal(fs.readFileSync(file, "utf8"), saved);
});

test("adding the preset preserves existing personal accounts and recovery data", (t) => {
  const file = accountFile(t), store = createAccountStore(file);
  store.createFirstAccount("researcher", "personal-password");
  const personal = JSON.parse(fs.readFileSync(file, "utf8"))[0];
  const draftFile = path.join(path.dirname(file), "personal-draft.json");
  fs.writeFileSync(draftFile, "existing-draft");
  assert.equal(store.ensurePresetAccount().added, true);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8"))[0], personal);
  assert.equal(store.login("researcher", "personal-password").username, "researcher");
  assert.equal(fs.readFileSync(draftFile, "utf8"), "existing-draft");
  assert.equal(store.createFirstAccount("replacement", "new-password").code, "setupClosed");
  assert.equal(store.ensurePresetAccount().added, false);
  assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).length, 2);
});

test("an existing kyoto account is kept exactly as saved", (t) => {
  const file = accountFile(t);
  const saved = JSON.stringify([{ username: "kyoto", ...hashPassword("existing-personal-password") }]);
  fs.writeFileSync(file, saved);
  const store = createAccountStore(file);
  assert.equal(store.ensurePresetAccount().added, false);
  assert.equal(store.login("kyoto", "existing-personal-password").username, "kyoto");
  assert.equal(fs.readFileSync(file, "utf8"), saved);
});

test("the configured preset password logs in and a password change survives restart", {
  skip: !process.env.BLOCK4PALM_TEST_PASSWORD,
}, (t) => {
  // Supplied to integration checks by the caller; no plaintext preset is in source.
  const password = process.env.BLOCK4PALM_TEST_PASSWORD;
  const file = accountFile(t), store = createAccountStore(file);
  store.ensurePresetAccount();
  assert.equal(store.login("kyoto", password).username, "kyoto");
  assert.equal(store.changePassword("kyoto", password, "changed-test-password").ok, true);
  const saved = fs.readFileSync(file, "utf8");
  assert.equal(saved.includes(password), false);
  assert.equal(saved.includes("changed-test-password"), false);
  const reopened = createAccountStore(file);
  assert.equal(reopened.ensurePresetAccount().added, false);
  assert.equal(reopened.login("kyoto", password), null);
  assert.equal(reopened.login("kyoto", "changed-test-password").username, "kyoto");
  assert.equal(fs.readFileSync(file, "utf8"), saved);
});
