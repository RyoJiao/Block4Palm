import test from "node:test";
import assert from "node:assert/strict";
import { blankScene, clone, exportStatic, rasterize, validateScene } from "../src/core.mjs";
import { solidColumns } from "../src/grid-tools.mjs";
import { exportP3d, importP3d, parseNamelists } from "../src/p3d.mjs";

function decimalScene() {
  const s = blankScene();
  Object.assign(s.domain, { lx: 1, ly: 1, dx: 0.1, dy: 0.1, dz: 0.1, nz: 20 });
  s.objects = [
    { id: 1, type: "building", x: 0, y: 0, w: 0.1, d: 0.1, base: 0.35, h: 0.55 },
    { id: 2, type: "hedge", x: 0, y: 0, w: 0.1, d: 0.1, base: 0.55, h: 0.75,
      lad: 0.4, profile: [[0.55, 0.4], [0.75, 0.4]] },
  ];
  return s;
}

test("decimal vertical boundaries preserve both bridge layers and adjoining canopy", () => {
  const s = decimalScene(), before = clone(s), r = exportStatic(s);
  const occupied = Array.from({ length: r.nz }, (_, k) => k)
    .filter((k) => r.solid[k * r.cells]);
  assert.deepEqual(occupied, [4, 5]);
  assert.equal(r.solid[3 * r.cells], 0, "the open space below the deck remains empty");
  assert.equal(r.lad[6 * r.cells], Math.fround(0.4));
  assert.equal(r.lad[7 * r.cells], Math.fround(0.4));
  assert.equal(r.warnings.length, 0);
  assert.equal(solidColumns(validateScene(s))[0], 1);
  assert.deepEqual(s, before);
  s.objects[1].base = 0.45;
  assert.throws(() => validateScene(s), { code: "overlap" });
});

test("a decimal top on a cell centre excludes that centre from building occupancy", () => {
  const s = decimalScene();
  s.objects = [{ ...s.objects[0], h: 0.45 }];
  const r = rasterize(s);
  assert.equal(r.solid[4 * r.cells], 1);
  assert.equal(r.solid[5 * r.cells], 0);
  assert.equal(r.counts.get(1), 1);
});

test("P3D import applies location and date before regenerating managed energy fields", () => {
  const source = blankScene();
  Object.assign(source.domain, {
    origin_lat: 31.23, origin_lon: 121.47,
    origin_time: "2026-06-18 06:30:00 +08",
  });
  Object.assign(source.run, { surface_mode: "energy", neutral: false });
  const target = blankScene();
  Object.assign(target.run, { neutral: false, wall_heatflux_1: 0.1 });
  const before = clone(target), imported = importP3d(target, exportP3d(source));
  for (const key of ["origin_lat", "origin_lon", "origin_time"])
    assert.equal(imported.domain[key], source.domain[key]);
  assert.equal(imported.run.surface_mode, "energy");
  assert.equal(imported.run.wall_heatflux_1, 0);
  const a = parseNamelists(exportP3d(imported)).initialization_parameters;
  assert.equal(a.latitude, "31.23");
  assert.equal(a.longitude, "121.47");
  assert.equal(a.origin_date_time, "'2026-06-18 06:30:00 +08'");
  assert.deepEqual(target, before);
});

test("P3D import switches an existing energy scene back to prescribed default surfaces", () => {
  const target = blankScene();
  Object.assign(target.run, { surface_mode: "energy", neutral: false });
  const imported = importP3d(target, exportP3d(blankScene()));
  assert.equal(imported.run.surface_mode, "default");
  assert.equal(imported.run.neutral, true);
  const p = parseNamelists(exportP3d(imported));
  assert.equal(p.land_surface_parameters, undefined);
  assert.equal(p.radiation_parameters, undefined);
});

test("explicit invalid vertical layer counts are rejected instead of treated as legacy defaults", () => {
  const s = blankScene();
  for (const nz of [0, null, NaN])
    assert.throws(() => validateScene({ ...s, domain: { ...s.domain, nz } }));
  assert.throws(() => importP3d(s, exportP3d(s).replace("nz = 160", "nz = 0")));
  delete s.domain.nz;
  assert.equal(validateScene(s).domain.nz, 160, "old scenes without nz still load");
});
