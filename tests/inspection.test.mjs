import test from "node:test";
import assert from "node:assert/strict";
import { blankScene, validateScene, rasterize } from "../src/core.mjs";
import {
  inspectCell,
  integratedLAD,
  objectMetrics,
  inspectionReport,
} from "../src/inspection.mjs";
import { BASIC_ENVELOPE } from "../src/building-physics.mjs";
import { SHOWCASES, showcaseScene } from "../src/showcases.mjs";
import { exportP3d } from "../src/p3d.mjs";
test("Cell inspection matches rasterized solid, LAD and ground source values", () => {
  const b = blankScene();
  const s = validateScene({
      ...b,
      domain: { ...b.domain, lx: 12, ly: 10, dx: 1, dy: 1, dz: 1, nz: 16 },
      run: { ...b.run, surface_mode: "energy", neutral: false },
      objects: [
        { id: 1, type: "building", x: 1, y: 1, w: 2, d: 2, base: 0, h: 3 },
        { id: 2, type: "building", x: 4, y: 1, w: 2, d: 2, base: 3, h: 4 },
        {
          id: 3,
          type: "hedge",
          x: 1,
          y: 5,
          w: 2,
          d: 2,
          base: 0,
          h: 3,
          lad: 0.8,
          profile: [
            [0, 0],
            [1, 1],
            [3, 0],
          ],
        },
        { id: 4, type: "pavement", x: 5, y: 5, w: 5, d: 3, surface_type: 2 },
        {
          id: 5,
          type: "source",
          x: 5.5,
          y: 6.5,
          x2: 9.5,
          y2: 6.5,
          width: 1,
          flux: 11.456,
        },
      ],
    }),
    r = rasterize(s),
    g = r.grid || { nx: 12, cells: 120 };
  for (let k = 0; k <= 5; k++)
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < 12; i++) {
        const cell = inspectCell(
            s,
            { x: i + 0.5, y: j + 0.5, z: k ? k - 0.5 : 0 },
            k === 0,
          ),
          q = k * 120 + j * 12 + i;
        assert.equal(cell.exported.buildings_3d, r.solid[q]);
        const expected = k < r.zlad.length ? r.lad[q] : -9999;
        if (expected === -9999) assert.equal(cell.exported.lad, null);
        else assert.ok(Math.abs(cell.exported.lad - expected) < 1e-7);
        if (k === 0)
          assert.ok(Math.abs(cell.exported.ssws - r.ssws[j * 12 + i]) < 1e-6);
      }
  const c = inspectCell(s, { x: 6.5, y: 6.5, z: 0 }, true);
  assert.equal(c.groundId, 4);
  assert.deepEqual(c.sourceIds, [5]);
  assert.equal(inspectCell(s, { x: -1, y: 0, z: 0 }, true), null);
  assert.equal(inspectCell(s, { x: 1, y: 0, z: 20 }), null);
});
test("Derived LAI, thermal resistance and emitting area use their physical units", () => {
  const canopy = {
    type: "hedge",
    base: 0,
    h: 8,
    profile: [
      [2, 1],
      [4, 1],
    ],
    lad: 0.9,
  };
  assert.equal(integratedLAD(canopy), 2); // Outside profile support is zero, not extrapolated.
  assert.equal(integratedLAD({ ...canopy, base: 3, h: 4 }), 1);
  const s = blankScene();
  s.domain = { ...s.domain, dx: 1, dy: 2, lx: 12, ly: 12 };
  const metrics = objectMetrics(
    { type: "source", x: 0.5, y: 1, x2: 4.5, y2: 1, width: 2, flux: 10 },
    s,
  );
  assert.equal(metrics.find((m) => m.key === "emittingArea").value, 10);
  assert.equal(metrics.find((m) => m.key === "integratedSource").value, 100);
  assert.equal(
    metrics.find((m) => m.key === "integratedSource").unit,
    "ppm m³ s⁻¹",
  );
  const wall = objectMetrics(
    { type: "building", w: 2, d: 3, h: 4, base: 0, envelope: BASIC_ENVELOPE },
    s,
  );
  assert.ok(
    Math.abs(wall.find((m) => m.key === "wallResistance").value - 0.3 / 1.4) <
      1e-12,
  );
  assert.equal(wall.find((m) => m.key === "wallCapacity").value, 600000);
});
test("All showcase layouts satisfy occupancy and export a PALM namelist", () => {
  for (const spec of SHOWCASES) {
    const scene = showcaseScene(spec.id);
    assert.ok(scene.objects.length > 50);
    for (const type of [
      "building",
      "hedge",
      "source",
      "pavement",
      "soil",
      "water",
      "vegetation",
    ])
      assert.ok(
        scene.objects.some((o) => o.type === type),
        type,
      );
    assert.match(exportP3d(scene), /urban_surface_parameters/);
    assert.deepEqual(validateScene(scene), scene);
    const report = inspectionReport(scene, scene.objects[0].id);
    assert.equal(report.copyright, "©Han Jiao");
    assert.deepEqual(report.object, scene.objects[0]);
  }
});
