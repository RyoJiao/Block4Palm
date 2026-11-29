// ©Han Jiao — isolated per-account recovery drafts. No arbitrary file paths.
const fs = require("node:fs");
const path = require("node:path");
const { createHash, randomBytes } = require("node:crypto");
const MAX_DRAFT_BYTES = 12 * 1024 * 1024;
const APP_VERSION = require("./package.json").version;
function createRecoveryStore(directory) {
  function filename(username) {
    if (typeof username !== "string" || !username || username.length > 64)
      throw Error("Invalid draft account");
    return path.join(
      directory,
      createHash("sha256").update(username).digest("hex") + ".json",
    );
  }
  function parse(text) {
    if (
      typeof text !== "string" ||
      Buffer.byteLength(text, "utf8") > MAX_DRAFT_BYTES
    )
      throw Error("Draft is too large");
    const scene = JSON.parse(text);
    if (
      !scene ||
      typeof scene !== "object" ||
      !Array.isArray(scene.objects) ||
      scene.objects.length > 3000 ||
      !scene.domain
    )
      throw Error("Invalid scene draft");
    return scene;
  }
  return {
    save(username, text) {
      const scene = parse(text),
        file = filename(username);
      fs.mkdirSync(directory, { recursive: true });
      const draft = {
        format: 1,
        app: `Block4Palm ${APP_VERSION}`,
        savedAt: new Date().toISOString(),
        scene,
      };
      const tmp = file + "." + randomBytes(6).toString("hex") + ".tmp";
      try {
        fs.writeFileSync(tmp, JSON.stringify(draft), {
          encoding: "utf8",
          mode: 0o600,
        });
        fs.renameSync(tmp, file);
      } finally {
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
      }
      return {
        savedAt: draft.savedAt,
        name: scene.name || scene.caseName,
        objects: scene.objects.length,
      };
    },
    read(username) {
      const file = filename(username);
      if (!fs.existsSync(file)) return null;
      if (fs.statSync(file).size > MAX_DRAFT_BYTES + 2048)
        throw Error("Draft is too large");
      const draft = JSON.parse(fs.readFileSync(file, "utf8"));
      if (draft.format !== 1 || typeof draft.savedAt !== "string")
        throw Error("Invalid recovery draft");
      parse(JSON.stringify(draft.scene));
      return draft;
    },
  };
}
module.exports = { createRecoveryStore, MAX_DRAFT_BYTES };
