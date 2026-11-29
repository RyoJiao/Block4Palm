import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { blankScene, validateScene, exportStatic } from "../src/core.mjs";
import {
  prepareWorkbench,
  gridSection,
  workbenchMetrics,
  layoutArray,
  metricCsv,
} from "../src/workbench.mjs";
const require = createRequire(import.meta.url);
const { createRecoveryStore } = require("../recovery.cjs");
const { harness } = require("./editor-harness.cjs");

function sample() {
  const s = blankScene();
  return validateScene({
    ...s,
    domain: { ...s.domain, lx: 12, ly: 10, dx: 0.5, dy: 1, dz: 0.5, nz: 24 },
    run: { ...s.run, surface_mode: "energy", neutral: false },
    objects: [
      {
        id: 1,
        type: "building",
        x: 1,
        y: 2,
        w: 4,
        d: 2,
        base: 2,
        h: 3,
        group: 1,
      },
      {
        id: 2,
        type: "hedge",
        x: 6,
        y: 2,
        w: 2,
        d: 2,
        base: 0,
        h: 2,
        profile: [
          [0, 0],
          [1, 2],
          [2, 0],
        ],
      },
      { id: 3, type: "vegetation", x: 6, y: 2, w: 2, d: 2, h: 0.5 },
      { id: 4, type: "pavement", x: 0, y: 8, w: 6, d: 1, h: 0.5 },
      {
        id: 5,
        type: "source",
        x: 0.25,
        y: 8.5,
        x2: 5.75,
        y2: 8.5,
        width: 1,
        flux: 4,
      },
    ],
  });
}
test("All section orientations preserve actual solid samples and staggered heights", () => {
  const s = sample(),
    p = prepareWorkbench(s),
    r = exportStatic(s);
  for (const axis of ["xy", "xz", "yz"]) {
    const count = axis === "xy" ? r.nz : axis === "xz" ? r.ny : r.nx;
    for (let index = 0; index < count; index++) {
      const section = gridSection(p, axis, index);
      for (let v = 0; v < section.height; v++)
        for (let u = 0; u < section.width; u++) {
          const [i, j, k] = section.locate(u, v),
            q = k * r.cells + j * r.nx + i;
          assert.equal(
            section.codes[v * section.width + u] === 1,
            !!r.solid[q],
          );
        }
    }
  }
  assert.equal(gridSection(p, "xy", 0).coordinate, 0);
  assert.equal(gridSection(p, "xy", 1).coordinate, 0.25);
  assert.equal(gridSection(p, "xz", 2).coordinate, 2.5);
  const below = gridSection(p, "xy", 2),
    deck = gridSection(p, "xy", 5);
  assert.equal(below.codes[2 * r.nx + 3], 0);
  assert.equal(deck.codes[2 * r.nx + 3], 1);
  assert.throws(() => gridSection(p, "xy", -1));
  assert.throws(() => gridSection(p, "xy", 0.5));
});
test("Ground emissions remain a boundary overlay; zero flux sources stay identifiable", () => {
  const s = sample();
  s.objects.find((o) => o.id === 5).flux = 0;
  const p = prepareWorkbench(s),
    ground = gridSection(p, "xy", 0),
    air = gridSection(p, "xy", 1);
  assert.equal(ground.codes[8 * p.raster.nx], 7);
  assert.equal(ground.values[8 * p.raster.nx], 0);
  assert.equal(air.codes[8 * p.raster.nx], 0);
  assert.equal(workbenchMetrics(p).source_area_m2, 6);
});
test("Metrics exclude the boundary row and integrate sampled LAD and source units", () => {
  const m = workbenchMetrics(prepareWorkbench(sample()));
  assert.equal(m.building_projected_area_m2, 8);
  assert.equal(m.solid_voxel_volume_m3, 8);
  assert.equal(m.mean_column_top_m, 3);
  assert.equal(m.sampled_leaf_area_m2, 8);
  assert.equal(m.integrated_source_flux, 24);
  assert.equal(m.ground_area_m2.vegetation, 4);
  assert.match(metricCsv(m), /\uFEFF"parameter","value","unit"/);
  assert.equal(m.palm_run_verified, false);
});
test("Arrays preserve compound building groups and allocate independent copy identities", () => {
  const base = sample();
  base.objects = base.objects.filter((o) => o.id === 1);
  base.objects.push({ ...base.objects[0], id: 6, w: 1, base: 0, h: 2 });
  const original = JSON.stringify(base);
  const n = layoutArray(base, 1, {
    columns: 2,
    rows: 1,
    stepX: 6,
    stepY: 0,
    wholeGroup: true,
  });
  assert.equal(n.objects.length, 4);
  assert.equal(n.objects[2].group, n.objects[3].group);
  assert.notEqual(n.objects[0].group, n.objects[2].group);
  assert.equal(n.objects[2].base, 2);
  assert.equal(n.objects[2].x, 7);
  assert.equal(JSON.stringify(base), original);
});
test("Negative array spacing works; overlaps, fractional offsets and bounds fail atomically", () => {
  const s = sample();
  s.objects = s.objects.filter((o) => o.id === 2);
  const copy = layoutArray(s, 2, { columns: 2, stepX: -3, stepY: 0 });
  assert.equal(copy.objects[1].x, 3);
  assert.deepEqual(copy.objects[1].profile, s.objects[0].profile);
  const before = JSON.stringify(s);
  for (const options of [
    { columns: 2, stepX: 1 },
    { columns: 2, stepX: 10 },
    { columns: 2, stepX: 0.25 },
    { columns: 0, stepX: 3 },
    { columns: 101, stepX: 3 },
  ])
    assert.throws(() => layoutArray(s, 2, options));
  assert.equal(JSON.stringify(s), before);
});
test("Recovery survives reopening, isolates accounts and rejects malformed replacements", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "block4palm-recovery-"));
  try {
    const store = createRecoveryStore(root),
      s = sample();
    assert.equal(store.read("jiao"), null);
    store.save("jiao", JSON.stringify(s));
    assert.equal(store.read("another"), null);
    assert.deepEqual(createRecoveryStore(root).read("jiao").scene, s);
    assert.throws(() => store.save("jiao", "{"));
    assert.throws(() => store.save("jiao", '{"objects":[]}'));
    assert.deepEqual(store.read("jiao").scene, s);
    store.save("../account", JSON.stringify({ ...s, name: "isolated" }));
    assert.equal(fs.readdirSync(root).length, 2);
    assert.ok(
      fs.readdirSync(root).every((n) => /^[a-f0-9]{64}\.json$/.test(n)),
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
test("Section actions and analytics export leave scene and undo history unchanged", async () => {
  const h = harness();
  h.api.start(sample());
  const before = JSON.stringify(h.api.getScene());
  await h.api.action("sections");
  assert.match(h.elements.get("#dialog").innerHTML, /section-canvas/);
  await h.api.action("section-json");
  assert.equal(JSON.parse(h.savedFiles.at(-1).data).axis, "xy");
  await h.api.action("metrics");
  assert.match(h.elements.get("#dialog").innerHTML, /research-cards/);
  await h.api.action("metrics-csv");
  assert.equal(h.savedFiles.at(-1).type, "text/csv");
  assert.equal(JSON.stringify(h.api.getScene()), before);
  assert.equal(h.api.getHistory(), 0);
});
test("Section cell clicks synchronize the inspector without moving geometry", async () => {
  const h = harness();
  h.api.start(sample());
  await h.api.action("sections");
  h.api.setSection("xy", 5);
  const p = h.api.sectionPlot(),
    s = h.api.getSection();
  h.api.pickSectionCell({
    clientX: ((p.x + 3.5 * p.cw) * 900) / 1200,
    clientY: ((p.y + (s.height - 2.5) * p.ch) * 650) / 670,
  });
  assert.equal(h.api.probe().cell.volumeId, 1);
  assert.equal(h.api.probe().cell.k, 5);
  assert.equal(h.api.getHistory(), 0);
});
test("Array UI applies all additions as one undoable edit", async () => {
  const s = sample();
  s.objects = s.objects.filter((o) => o.id === 1);
  const h = harness();
  h.api.start(s);
  h.api.select(1);
  await h.api.action("array");
  for (const [k, v] of Object.entries({
    columns: 2,
    rows: 1,
    stepX: 6,
    stepY: 0,
  }))
    h.doc.querySelector(`[data-array="${k}"]`).value = String(v);
  h.doc.querySelector("#array-group").checked = true;
  h.api.updateArrayPreview();
  await h.api.action("array-apply");
  assert.equal(h.api.getScene().objects.length, 2);
  assert.equal(h.api.getHistory(), 1);
  h.api.undo();
  assert.equal(h.api.getScene().objects.length, 1);
});
test("Autosave debounce and explicit recovery preserve scene parameters", async () => {
  let saved = null;
  const h = harness({
    desktop: {
      saveDraft: async (text) => {
        saved = {
          format: 1,
          savedAt: new Date().toISOString(),
          scene: JSON.parse(text),
        };
        return { savedAt: saved.savedAt };
      },
      readDraft: async () => saved,
    },
  });
  h.api.start(sample());
  h.api.commit({ ...h.api.getScene(), name: "Recover this geometry" });
  assert.ok([...h.timers.values()].some((fn) => fn.delay === 1000));
  await h.api.flushDraft();
  assert.equal(saved.scene.name, "Recover this geometry");
  const newSession = harness({ desktop: { readDraft: async () => saved } });
  newSession.api.start(blankScene());
  assert.equal(newSession.api.getScene().objects.length, 0);
  await newSession.api.action("recovery");
  assert.equal(newSession.api.getScene().objects.length, 0);
  await newSession.api.action("restore-draft");
  assert.equal(newSession.api.getScene().name, "Recover this geometry");
  assert.equal(newSession.api.getHistory(), 1);
});
