import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { createCaseExport } from "../src/case-export.mjs";
import { blankScene, validateScene, exportStatic } from "../src/core.mjs";
import { exportP3d } from "../src/p3d.mjs";
import { exportPython } from "../src/python-export.mjs";
const require = createRequire(import.meta.url);
const { atomicWriteFile, validateCaseExport, writeCaseDirectory } = require("../case-files.cjs");

function smallScene() {
  const scene = blankScene();
  scene.caseName = "decimal_case";
  scene.domain = { ...scene.domain, lx: 4, ly: 4, dx: 0.5, dy: 0.5, dz: 0.1, nz: 20 };
  scene.run.inflow = false;
  scene.objects = [{ id: 1, group: 1, type: "building", name: "Bridge", x: 0, y: 0, w: 1, d: 1, base: 0.35, h: 0.55 }];
  return validateScene(scene);
}

test("Complete case exports preserve one scene and exact independent export bytes", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1795673800000 });
  const scene = smallScene();
  const original = JSON.stringify(scene);
  const payload = createCaseExport(scene);
  assert.equal(JSON.stringify(scene), original);
  const files = new Map(payload.files.map((file) => [file.name, file]));
  assert.deepEqual(JSON.parse(files.get("decimal_case.json").data), scene);
  assert.deepEqual(files.get("decimal_case_static").data, exportStatic(scene).bytes);
  assert.equal(files.get("decimal_case_p3d").data, exportP3d(scene));
  assert.equal(files.get("create_decimal_case.py").data, exportPython(scene));
  assert.equal(JSON.parse(files.get("decimal_case_report.json").data).palm_run_verified, false);
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "block4palm-case-"));
  try {
    const checked = validateCaseExport(payload);
    const first = await writeCaseDirectory(root, checked);
    const second = await writeCaseDirectory(root, checked);
    assert.notEqual(first.folder, second.folder);
    const directory = path.join(root, first.folder);
    assert.equal((await fs.readdir(directory)).length, 7);
    const manifest = JSON.parse(await fs.readFile(path.join(directory, "manifest.json"), "utf8"));
    for (const entry of manifest.files) {
      const bytes = await fs.readFile(path.join(directory, entry.name));
      assert.equal(entry.bytes, bytes.length);
      assert.equal(entry.sha256, createHash("sha256").update(bytes).digest("hex"));
    }
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test("Interrupted file replacement keeps the previous project and cleans temporary data", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "block4palm-atomic-"));
  const file = path.join(root, "project.json");
  try {
    await fs.writeFile(file, "original project");
    const io = { ...fs, rename: async () => { throw Error("Simulated disk failure"); } };
    await assert.rejects(atomicWriteFile(file, Buffer.from("replacement"), io), /disk failure/);
    assert.equal(await fs.readFile(file, "utf8"), "original project");
    assert.deepEqual(await fs.readdir(root), ["project.json"]);
    await atomicWriteFile(file, Buffer.from("complete replacement"));
    assert.equal(await fs.readFile(file, "utf8"), "complete replacement");
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test("An exclusive-open collision does not remove a temporary file owned by another writer", async () => {
  let unlinks = 0;
  const collision = Object.assign(Error("Already exists"), { code: "EEXIST" });
  const io = {
    open: async () => { throw collision; },
    unlink: async () => { unlinks++; },
  };
  await assert.rejects(atomicWriteFile("project.json", Buffer.from("replacement"), io),
    (error) => error === collision);
  assert.equal(unlinks, 0);
});

test("Incomplete case writes remove staging files and leave existing cases untouched", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "block4palm-interrupt-"));
  try {
    await fs.mkdir(path.join(root, "previous-case"));
    await fs.writeFile(path.join(root, "previous-case", "keep.txt"), "keep");
    let writes = 0;
    const io = { ...fs, writeFile: async (...args) => {
      if (++writes === 3) throw Error("Simulated disk full");
      return fs.writeFile(...args);
    } };
    await assert.rejects(writeCaseDirectory(root, validateCaseExport(createCaseExport(smallScene())), io), /disk full/);
    assert.deepEqual(await fs.readdir(root), ["previous-case"]);
    assert.equal(await fs.readFile(path.join(root, "previous-case", "keep.txt"), "utf8"), "keep");
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test("Case bridge rejects paths, duplicate entries and incomplete bundles before writing", () => {
  for (const mutate of [
    (p) => { p.caseName = "../outside"; },
    (p) => { p.files.pop(); },
    (p) => { p.files[1] = p.files[0]; },
    (p) => { p.files[0].name = "../outside.json"; },
    (p) => { p.files[0].data = "{"; },
  ]) {
    const payload = createCaseExport(smallScene());
    mutate(payload);
    assert.throws(() => validateCaseExport(payload));
  }
});

test("Manifest and final-rename failures clean only the new staging directory", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "block4palm-finalize-"));
  try {
    const existing = path.join(root, "previous-case");
    await fs.mkdir(existing);
    await fs.writeFile(path.join(existing, "keep.txt"), "keep");
    const payload = validateCaseExport(createCaseExport(smallScene()));
    for (const io of [
      { ...fs, writeFile: async (filename, ...args) => {
        if (path.basename(filename) === "manifest.json") throw Error("Manifest write failed");
        return fs.writeFile(filename, ...args);
      } },
      { ...fs, rename: async () => { throw Error("Folder rename failed"); } },
    ]) {
      await assert.rejects(writeCaseDirectory(root, payload, io), /failed/);
      assert.deepEqual(await fs.readdir(root), ["previous-case"]);
      assert.equal(await fs.readFile(path.join(existing, "keep.txt"), "utf8"), "keep");
    }
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});
