// Copy an official, already-extracted Windows x64 Electron distribution.
// `npm ci` on Windows supplies the default runtime. No local user data is copied.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contains = (parent, child) => {
  const relative = path.relative(parent, child);
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
};

export function packageWindows({ root = projectRoot, runtime, target } = {}) {
  root = path.resolve(root);
  const metadata = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  runtime = path.resolve(runtime || path.join(root, "node_modules/electron/dist"));
  target = path.resolve(target || path.join(root, `release/Block4Palm-${metadata.version}-win-x64`));
  if (contains(runtime, target) || contains(target, runtime) || contains(target, root))
    throw new Error("Output must be separate from the runtime and must not contain the source directory.");
  if (fs.existsSync(target))
    throw new Error("Output directory already exists. Choose a new empty output directory.");

  const exe = path.join(runtime, "electron.exe");
  if (!fs.existsSync(exe))
    throw new Error("A Windows x64 Electron distribution is required. On Windows, run npm run install:runtime first.");
  const bytes = fs.readFileSync(exe);
  const pe = bytes.length >= 64 ? bytes.readUInt32LE(0x3c) : -1;
  if (pe < 64 || pe > bytes.length - 6 || bytes.toString("ascii", 0, 2) !== "MZ" ||
      bytes.readUInt32LE(pe) !== 0x4550 || bytes.readUInt16LE(pe + 4) !== 0x8664)
    throw new Error("The supplied Electron runtime is not Windows x64.");
  const runtimeVersion = fs.readFileSync(path.join(runtime, "version"), "utf8").trim();
  if (runtimeVersion !== metadata.devDependencies.electron)
    throw new Error(`Electron version mismatch: expected ${metadata.devDependencies.electron}, found ${runtimeVersion}.`);
  const build = JSON.parse(fs.readFileSync(path.join(root, "ui/build-info.json"), "utf8"));
  if (build.version !== metadata.version || build.electronVersion !== runtimeVersion)
    throw new Error("Built UI is stale. Run npm run build first.");
  const required = ["package.json", "main.cjs", "preload.cjs", "file-policy.cjs", "accounts.cjs", "recovery.cjs", "case-files.cjs", "ui/index.html", "ui/bundle.js"];
  for (const name of required)
    if (!fs.existsSync(path.join(root, name))) throw new Error(`Missing application file: ${name}`);

  fs.cpSync(runtime, target, {
    recursive: true,
    filter: (source) => {
      const relative = path.relative(runtime, source).split(path.sep).join("/");
      return relative !== "resources/app" && relative !== "resources/app.asar" && relative !== "resources/default_app.asar";
    },
  });
  fs.renameSync(path.join(target, "electron.exe"), path.join(target, "Block4Palm.exe"));
  const app = path.join(target, "resources/app");
  fs.mkdirSync(app, { recursive: true });
  for (const name of [
    "package.json", "package-lock.json", "main.cjs", "preload.cjs", "file-policy.cjs",
    "accounts.cjs", "recovery.cjs", "case-files.cjs", "examples", "BUILD_INFO.json",
    "VALIDATION.json", "CHANGELOG.md", "src", "assets", "ui",
    "scripts", "tests", "README.md", "README.en.md", "LICENSE", "CONTRIBUTING.md",
    "SECURITY.md", "docs", "third_party", "THIRD_PARTY_NOTICES.md",
  ]) {
    if (fs.existsSync(path.join(root, name)))
      fs.cpSync(path.join(root, name), path.join(app, name), { recursive: true });
  }
  if (fs.existsSync(path.join(root, "examples")))
    fs.cpSync(path.join(root, "examples"), path.join(target, "examples"), { recursive: true });
  const defaultApp = path.join(target, "resources/default_app.asar");
  if (fs.existsSync(defaultApp)) fs.unlinkSync(defaultApp);
  for (const name of ["README.md", "CHANGELOG.md", "docs", "THIRD_PARTY_NOTICES.md", "third_party"])
    if (fs.existsSync(path.join(root, name)))
      fs.cpSync(path.join(root, name), path.join(target, name), { recursive: true });
  fs.writeFileSync(path.join(app, "PACKAGING.json"), JSON.stringify({
    applicationVersion: metadata.version,
    electronVersion: runtimeVersion,
    architecture: "win-x64",
    electronExeSha256: createHash("sha256").update(bytes).digest("hex"),
  }, null, 2) + "\n");
  fs.writeFileSync(path.join(target, "Rebuild.cmd"), [
    "@echo off", "setlocal", 'set "ELECTRON_RUN_AS_NODE=1"',
    '"%~dp0Block4Palm.exe" "%~dp0resources\\app\\scripts\\build.mjs"',
    "if errorlevel 1 goto failed", "echo Build complete. Restart Block4Palm.exe to see your changes.",
    "pause", "exit /b 0", ":failed", "echo Build failed. Check the error message above.",
    "pause", "exit /b 1", "",
  ].join("\r\n"));
  return target;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href)
  console.log(packageWindows({ runtime: process.argv[2], target: process.argv[3] }));
