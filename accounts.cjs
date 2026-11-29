// Local accounts. Passwords are salted scrypt hashes; no network service is involved.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
// A shared offline starter account. Existing records, including changed passwords,
// take precedence; only its salted scrypt verifier is distributed with the app.
const PRESET_ACCOUNT = Object.freeze({
  username: "kyoto",
  salt: "a0a2e59336ec1a8023135e7b7be904eb",
  hash: "0478379d4a06e60f04728fe4545c10816587e0ed2561fd89b1a81f0251635ece",
});
function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(password, salt, 32).toString("hex") };
}
function verifyPassword(password, record) {
  if (typeof password !== "string" || password.length > 1024 || !record)
    return false;
  const expected = Buffer.from(record.hash, "hex");
  const actual = crypto.scryptSync(password, record.salt, 32);
  return (
    expected.length === actual.length &&
    crypto.timingSafeEqual(actual, expected)
  );
}
function createAccountStore(filename) {
  function readUsers() {
    if (!fs.existsSync(filename)) return [];
    const saved = JSON.parse(fs.readFileSync(filename, "utf8"));
    if (!Array.isArray(saved) || saved.some((u) =>
      !u || typeof u.username !== "string" || !u.username || u.username.length > 64 ||
      typeof u.salt !== "string" || !/^[a-f0-9]{32}$/i.test(u.salt) ||
      typeof u.hash !== "string" || !/^[a-f0-9]{64}$/i.test(u.hash)
    ) || new Set(saved.map((u) => u.username)).size !== saved.length)
      throw new Error("Invalid local account store");
    return saved;
  }
  let users = readUsers();
  function persist(next) {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    const temporary = filename + "." + crypto.randomBytes(8).toString("hex") + ".tmp";
    let descriptor, created = false;
    try {
      descriptor = fs.openSync(temporary, "wx", 0o600);
      created = true;
      fs.writeFileSync(descriptor, JSON.stringify(next, null, 2), "utf8");
      fs.fsyncSync(descriptor);
      fs.closeSync(descriptor);
      descriptor = undefined;
      fs.renameSync(temporary, filename);
      users = next;
    } finally {
      if (descriptor !== undefined) {
        try { fs.closeSync(descriptor); } catch {}
      }
      if (created && fs.existsSync(temporary)) fs.unlinkSync(temporary);
    }
  }
  return {
    ensurePresetAccount() {
      users = readUsers();
      if (users.some((user) => user.username === PRESET_ACCOUNT.username))
        return { added: false };
      persist([...users, { ...PRESET_ACCOUNT }]);
      return { added: true };
    },
    needsSetup() {
      users = readUsers();
      return users.length === 0;
    },
    createFirstAccount(username, password) {
      // Re-read before writing, so stale setup screens cannot replace a saved account.
      users = readUsers();
      if (users.length) return { ok: false, code: "setupClosed" };
      if (typeof username !== "string" || !/^[\p{L}\p{N}_-]{1,64}$/u.test(username))
        return { ok: false, code: "usernameRule" };
      if (typeof password !== "string" || password.length < 6 || password.length > 1024)
        return { ok: false, code: "passwordRule" };
      persist([{ username, ...hashPassword(password) }]);
      return { ok: true, user: { username } };
    },
    login(username, password) {
      if (typeof username !== "string" || username.length > 64) return null;
      const user = users.find((u) => u.username === username);
      if (!verifyPassword(password, user)) return null;
      return { username: user.username };
    },
    changePassword(username, oldPassword, newPassword) {
      if (
        typeof newPassword !== "string" ||
        newPassword.length < 6 ||
        newPassword.length > 1024
      )
        return { ok: false, code: "passwordRule" };
      const user = users.find((u) => u.username === username);
      if (!verifyPassword(oldPassword, user))
        return { ok: false, code: "invalidLogin" };
      const next = users.map((u) =>
        u.username === username ? { ...u, ...hashPassword(newPassword) } : u,
      );
      persist(next);
      return { ok: true };
    },
  };
}
module.exports = { hashPassword, verifyPassword, createAccountStore };
