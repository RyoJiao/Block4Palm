import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { packageWindows } from "../scripts/package-windows.mjs";

function fixture(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "block4palm-packaging-"));
  t.after(() => {
    assert.equal(path.dirname(temp), path.resolve(os.tmpdir()));
    assert.ok(path.basename(temp).startsWith("block4palm-packaging-"));
    fs.rmSync(temp, { recursive: true, force: true });
  });
  const root = path.join(temp, "source"), runtime = path.join(temp, "runtime");
  const write = (file, value) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, value);
  };
  write(path.join(root, "package.json"), JSON.stringify({
    name: "block4palm", version: "9.8.7", devDependencies: { electron: "44.3.0" },
  }));
  for (const file of ["main.cjs", "preload.cjs", "file-policy.cjs", "accounts.cjs", "recovery.cjs", "case-files.cjs", "ui/index.html", "ui/bundle.js", "scripts/build.mjs", "src/version.mjs", "package-lock.json"])
    write(path.join(root, file), "fixture");
  write(path.join(root, "ui/build-info.json"), JSON.stringify({ version: "9.8.7", electronVersion: "44.3.0" }));
  write(path.join(root, "README.md"), "[Guide](docs/guide.md)\n[Changes](CHANGELOG.md)\n");
  write(path.join(root, "CHANGELOG.md"), "fixture changelog");
  write(path.join(root, "docs/guide.md"), "fixture guide");
  write(path.join(root, "users.json"), "PRIVATE ACCOUNT DATA");
  write(path.join(root, ".env"), "PRIVATE ENVIRONMENT");
  const exe = Buffer.alloc(128);
  exe.write("MZ");
  exe.writeUInt32LE(64, 0x3c);
  exe.writeUInt32LE(0x4550, 64);
  exe.writeUInt16LE(0x8664, 68);
  write(path.join(runtime, "electron.exe"), exe);
  write(path.join(runtime, "version"), "44.3.0\n");
  write(path.join(runtime, "resources/default_app.asar"), "official default app");
  write(path.join(runtime, "resources/app.asar"), "OLD APPLICATION");
  write(path.join(runtime, "resources/app/old-private-users.json"), "OLD PRIVATE ACCOUNTS");
  return { root, runtime, temp, write };
}

test("Portable packaging derives its version, includes the case bridge and excludes local data", (t) => {
  const f = fixture(t);
  const output = packageWindows(f);
  assert.equal(output, path.join(f.root, "release/Block4Palm-9.8.7-win-x64"));
  assert.ok(fs.existsSync(path.join(output, "Block4Palm.exe")));
  assert.ok(!fs.existsSync(path.join(output, "electron.exe")));
  assert.ok(!fs.existsSync(path.join(output, "resources/default_app.asar")));
  assert.ok(!fs.existsSync(path.join(output, "resources/app.asar")));
  assert.ok(!fs.existsSync(path.join(output, "resources/app/old-private-users.json")));
  for (const file of ["case-files.cjs", "src/version.mjs", "package-lock.json"])
    assert.ok(fs.existsSync(path.join(output, "resources/app", file)));
  for (const file of ["README.md", "CHANGELOG.md", "docs/guide.md"])
    for (const base of [output, path.join(output, "resources/app")])
      assert.equal(fs.readFileSync(path.join(base, file), "utf8"), fs.readFileSync(path.join(f.root, file), "utf8"));
  for (const file of ["users.json", ".env"])
    assert.ok(!fs.existsSync(path.join(output, "resources/app", file)));
  const info = JSON.parse(fs.readFileSync(path.join(output, "resources/app/PACKAGING.json"), "utf8"));
  assert.equal(info.applicationVersion, "9.8.7");
  assert.equal(info.electronVersion, "44.3.0");
  assert.match(info.electronExeSha256, /^[a-f0-9]{64}$/);
  assert.match(fs.readFileSync(path.join(output, "Rebuild.cmd"), "utf8"), /resources\\app\\scripts\\build\.mjs/);
});

test("Packaging refuses existing output and paths that overlap the runtime or source", (t) => {
  const f = fixture(t);
  for (const target of [f.root, path.join(f.runtime, "nested"), f.temp])
    assert.throws(() => packageWindows({ ...f, target }), /separate|contain/);
  const target = path.join(f.temp, "existing");
  fs.mkdirSync(target);
  assert.throws(() => packageWindows({ ...f, target }), /already exists/);
  assert.equal(fs.readFileSync(path.join(f.root, "users.json"), "utf8"), "PRIVATE ACCOUNT DATA");
});

test("Packaging rejects malformed or wrong-architecture executables and runtime version mismatch", (t) => {
  const f = fixture(t);
  for (const value of [Buffer.from("MZ"), Buffer.alloc(128)]) {
    f.write(path.join(f.runtime, "electron.exe"), value);
    assert.throws(() => packageWindows(f), /not Windows x64/);
  }
  const exe = Buffer.alloc(128);
  exe.write("MZ");
  exe.writeUInt32LE(64, 0x3c);
  exe.writeUInt32LE(0x4550, 64);
  exe.writeUInt16LE(0xaa64, 68);
  f.write(path.join(f.runtime, "electron.exe"), exe);
  assert.throws(() => packageWindows(f), /not Windows x64/);
  exe.writeUInt16LE(0x8664, 68);
  f.write(path.join(f.runtime, "electron.exe"), exe);
  f.write(path.join(f.runtime, "version"), "43.0.0");
  assert.throws(() => packageWindows(f), /version mismatch/);
});

test("Packaging refuses stale UI and incomplete application files before creating output", (t) => {
  const f = fixture(t);
  f.write(path.join(f.root, "ui/build-info.json"), JSON.stringify({ version: "1.0.0" }));
  assert.throws(() => packageWindows(f), /UI is stale/);
  f.write(path.join(f.root, "ui/build-info.json"), JSON.stringify({ version: "9.8.7", electronVersion: "44.3.0" }));
  fs.unlinkSync(path.join(f.root, "case-files.cjs"));
  assert.throws(() => packageWindows(f), /Missing application file: case-files.cjs/);
  assert.ok(!fs.existsSync(path.join(f.root, "release")));
});
