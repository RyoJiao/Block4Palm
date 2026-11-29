import test from "node:test";
import assert from "node:assert/strict";
import { BASIC_ENVELOPE, normalizeEnvelope } from "../src/building-physics.mjs";
import {
  exampleScene,
  validateScene,
  exportStatic,
  clone,
} from "../src/core.mjs";
import { physicsKey, resizedAxis } from "../src/grid-tools.mjs";
import { exportP3d, importP3d } from "../src/p3d.mjs";
const scene = () => ({
  ...exampleScene(),
  domain: {
    ...exampleScene().domain,
    lx: 12,
    ly: 12,
    dx: 1,
    dy: 1,
    dz: 1,
    nz: 24,
  },
  run: { ...exampleScene().run, surface_mode: "energy", neutral: false },
  objects: [
    {
      id: 1,
      type: "building",
      name: "Basic",
      group: 1,
      x: 1,
      y: 1,
      w: 3,
      d: 3,
      base: 0,
      h: 6,
      envelope: clone(BASIC_ENVELOPE),
    },
    {
      id: 2,
      type: "building",
      name: "Default",
      group: 2,
      x: 7,
      y: 1,
      w: 3,
      d: 3,
      base: 0,
      h: 5,
    },
  ],
});
test("custom wall/roof layer properties and fractions map to native PALM dimensions", () => {
  const s = scene(),
    e = s.objects[0].envelope;
  e.window_fraction_wall = 0.3;
  e.window_fraction_roof = 0.1;
  e.window_emissivity = 0.87;
  e.wall_thickness = [0.01, 0.07, 0.13, 0.22];
  e.roof_thickness = [0.04, 0.08, 0.16, 0.32];
  e.wall_conductivity = [0.5, 0.7, 0.9, 1.2];
  e.roof_heat_capacity = [1e6, 1.5e6, 2e6, 2.5e6];
  const r = exportStatic(s),
    v = Object.fromEntries(r.variables.map((x) => [x.name, x])),
    n = r.cells,
    q = 1 * r.nx + 1,
    untouched = 1 * r.nx + 7;
  assert.deepEqual(v.building_thickness.dims, [
    "nbuilding_surface_type",
    "nbuilding_surface_layer",
    "y",
    "x",
  ]);
  for (let level = 0; level < 3; level++) {
    const win = level === 2 ? 0.1 : 0.3;
    assert.equal(v.building_fraction.data[level * n + q], Math.fround(1 - win));
    assert.equal(
      v.building_fraction.data[(level + 3) * n + q],
      Math.fround(win),
    );
    assert.equal(v.building_fraction.data[(level + 6) * n + q], 0);
    assert.equal(
      v.building_emissivity.data[(level + 3) * n + q],
      Math.fround(0.87),
    );
    for (let layer = 0; layer < 4; layer++) {
      const idx = (level * 4 + layer) * n + q;
      assert.equal(
        v.building_thickness.data[idx],
        Math.fround(e[(level === 2 ? "roof" : "wall") + "_thickness"][layer]),
      );
      assert.equal(
        v.building_heat_capacity.data[idx],
        Math.fround(
          e[(level === 2 ? "roof" : "wall") + "_heat_capacity"][layer],
        ),
      );
      assert.equal(
        v.building_heat_conductivity.data[idx],
        Math.fround(
          e[(level === 2 ? "roof" : "wall") + "_conductivity"][layer],
        ),
      );
    }
  }
  assert.equal(v.building_fraction.data[untouched], -9999);
  assert.equal(
    v.building_thickness.data[3 * 4 * n + q],
    -9999,
    "window thermal layers must inherit their type defaults",
  );
  assert.deepEqual(
    importP3d(s, exportP3d(s)).objects[0].envelope,
    normalizeEnvelope(e),
  );
  const legacy = scene();
  delete legacy.objects[0].envelope;
  assert.ok(
    !exportStatic(legacy).variables.some((v) => v.name === "building_fraction"),
  );
});
test("invalid envelopes and incompatible column materials are rejected", () => {
  for (const value of [
    { window_fraction_wall: 1.01 },
    { wall_thickness: [1, 2, 3] },
    { roof_conductivity: [1, 1, -1, 1] },
    { wall_heat_capacity: [1, NaN, 2, 3] },
  ])
    assert.throws(() => normalizeEnvelope(value), { code: "invalidEnvelope" });
  assert.equal(validateScene(scene()).version, 6);
  assert.throws(() => validateScene({ ...scene(), version: 99 }), {
    code: "newerScene",
  });
  const a = scene();
  a.run.surface_mode = "default";
  a.run.neutral = true;
  assert.throws(() => validateScene(a), { code: "energyRequired" });
  const b = scene();
  b.objects[1] = { ...b.objects[1], group: 1, x: 1, y: 1, base: 6, h: 8 };
  assert.throws(() => validateScene(b), { code: "materialColumn" });
  const c = scene(),
    k = physicsKey(c.objects[0]);
  c.objects[0].envelope.window_fraction_wall = 0.5;
  assert.notEqual(physicsKey(c.objects[0]), k);
  c.objects[0].id = 99;
  c.objects[0].x = 2;
  const k2 = physicsKey(c.objects[0]);
  assert.equal(k2, physicsKey({ ...c.objects[0], id: 12, x: 4, w: 7 }));
});
test("X/Y resize anchors either opposite face and preserves height/LAD/physics", () => {
  const o = {
      id: 1,
      type: "hedge",
      x: 2,
      y: 3,
      w: 4,
      d: 5,
      base: 1,
      h: 5,
      lad: 0.4,
      profile: [
        [1, 0.1],
        [3, 0.4],
        [5, 0],
      ],
    },
    d = { dx: 0.5, dy: 1, dz: 0.5 };
  const x = resizedAxis(o, "x", -1, -1.2, d);
  assert.equal(x.x, 1);
  assert.equal(x.x + x.w, 6);
  assert.equal(x.h, 5);
  assert.deepEqual(x.profile, o.profile);
  const y = resizedAxis(o, "y", 1, 1.3, d);
  assert.equal(y.y, 3);
  assert.equal(y.d, 6);
  const min = resizedAxis(o, "x", 1, -99, d);
  assert.equal(min.w, 0.5);
});
