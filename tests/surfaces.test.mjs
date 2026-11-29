import test from "node:test";
import assert from "node:assert/strict";
import {
  exampleScene,
  validateScene,
  exportStatic,
  clone,
} from "../src/core.mjs";
import {
  collisionPairs,
  materialColor,
  moveGeometry,
} from "../src/grid-tools.mjs";
import { makeProjection, cuboidFaces } from "../src/geometry.mjs";
import { exportP3d, parseNamelists, importP3d } from "../src/p3d.mjs";
export function mixedSurfaceScene() {
  const s = exampleScene();
  s.name = "城市地表 ©Han Jiao";
  s.caseName = "surfaces";
  s.domain = { ...s.domain, lx: 16, ly: 12, dx: 0.5, dy: 0.5, dz: 0.5, nz: 40 };
  s.run = {
    ...s.run,
    surface_mode: "energy",
    neutral: false,
    recycling_width: 15,
  };
  s.objects = [
    {
      id: 1,
      type: "building",
      group: 1,
      x: 1,
      y: 1,
      w: 3,
      d: 3,
      base: 0,
      h: 4,
      z0_wall: 0.02,
      z0_roof: 0.03,
      z0h_wall: 0.002,
      z0h_roof: 0.003,
      emissivity_wall: 0.85,
      emissivity_roof: 0.95,
      building_type: 3,
    },
    {
      id: 2,
      type: "building",
      group: 2,
      x: 10,
      y: 1,
      w: 3,
      d: 3,
      base: 0,
      h: 4,
      z0_wall: 0.04,
      z0_roof: 0.05,
      building_type: 6,
    },
    { id: 3, type: "pavement", x: 1, y: 6, w: 3, d: 3, surface_type: 2 },
    {
      id: 4,
      type: "vegetation",
      x: 4,
      y: 6,
      w: 3,
      d: 3,
      surface_type: 3,
      soil_type: 2,
    },
    { id: 5, type: "soil", x: 7, y: 6, w: 3, d: 3, soil_type: 4 },
    {
      id: 6,
      type: "water",
      x: 10,
      y: 6,
      w: 3,
      d: 3,
      surface_type: 2,
      water_temperature: 292,
    },
    {
      id: 7,
      type: "hedge",
      x: 4,
      y: 6,
      w: 1,
      d: 3,
      base: 0,
      h: 3,
      lad: 0.4,
      profile: [
        [0, 0.1],
        [1, 0.3],
        [3, 0],
      ],
    },
    {
      id: 8,
      type: "source",
      x: 1.25,
      y: 7.25,
      x2: 3.75,
      y2: 7.25,
      flux: 1,
      width: 0.5,
    },
  ];
  return validateScene(s);
}
test("mixed native surface classifications are exclusive, typed and preserve water temperature", () => {
  const r = exportStatic(mixedSurfaceScene()),
    vars = Object.fromEntries(r.variables.map((v) => [v.name, v]));
  const q = (x, y) => Math.floor(y / 0.5) * r.nx + Math.floor(x / 0.5);
  for (let i = 0; i < r.cells; i++) {
    const count = [
      "building_type",
      "vegetation_type",
      "pavement_type",
      "water_type",
    ].filter((k) => vars[k].data[i] > 0).length;
    assert.equal(count, 1, "one land-cover classification per XY cell");
    if (vars.vegetation_type.data[i] > 0 || vars.pavement_type.data[i] > 0)
      assert.ok(vars.soil_type.data[i] > 0);
  }
  assert.equal(vars.building_type.data[q(1, 1)], 3);
  assert.equal(vars.building_type.data[q(10, 1)], 6);
  assert.equal(vars.pavement_type.data[q(1, 6)], 2);
  assert.equal(vars.vegetation_type.data[q(4, 6)], 3);
  assert.equal(vars.vegetation_type.data[q(7, 6)], 1);
  assert.equal(vars.water_type.data[q(10, 6)], 2);
  assert.equal(vars.water_pars.data[q(10, 6)], 292);
  assert.equal(vars.building_roughness_length.data[q(1, 1)], Math.fround(0.02));
  assert.equal(
    vars.building_roughness_length.data[2 * r.cells + q(1, 1)],
    Math.fround(0.03),
  );
  assert.equal(
    vars.building_roughness_length_qh.data[2 * r.cells + q(1, 1)],
    Math.fround(0.003),
  );
  assert.equal(
    vars.building_emissivity.data[2 * r.cells + q(1, 1)],
    Math.fround(0.95),
  );
  assert.ok(vars.ssws.data[q(1, 7)] > 0); // Emissions can be on pavement, not a competing material.
  assert.equal(r.warnings.length, 0);
  for (const k of [
    "building_type",
    "vegetation_type",
    "pavement_type",
    "water_type",
    "soil_type",
  ])
    assert.equal(vars[k].type, 1);
});
test("stacked and touching cuboids stay separate; occupied voxels reject all volume pairs", () => {
  const s = mixedSurfaceScene();
  s.run.surface_mode = "default";
  s.run.neutral = true;
  s.objects = [
    { id: 1, type: "building", x: 2, y: 2, w: 2, d: 2, base: 0, h: 2 },
    { id: 2, type: "hedge", x: 2, y: 2, w: 2, d: 2, base: 2, h: 4, lad: 0.2 },
  ];
  assert.equal(collisionPairs(s).length, 0);
  assert.doesNotThrow(() => validateScene(s));
  const before = clone(s);
  s.objects[1].base = 1.5;
  assert.throws(() => exportStatic(s), { code: "overlap" });
  s.objects = before.objects;
  s.objects[1].type = "building";
  s.objects[1].x = 4;
  s.objects[1].base = 0;
  assert.doesNotThrow(() => validateScene(s));
});
test("building materials cannot silently differ down the same XY column", () => {
  const s = mixedSurfaceScene();
  s.objects = [
    s.objects[0],
    { ...s.objects[0], id: 99, base: 4, h: 5, z0_roof: 0.04 },
  ];
  assert.throws(() => validateScene(s), { code: "materialColumn" });
  s.objects[1].z0_roof = s.objects[0].z0_roof;
  assert.doesNotThrow(() => validateScene(s));
  s.objects[0].z0_wall = 0.2;
  assert.throws(() => validateScene(s), { code: "roughnessGrid" });
});
test("thermal P3D separates global oriented flux from urban/land energy balance and round-trips controls", () => {
  const s = exampleScene();
  s.run.neutral = false;
  s.run.wall_heatflux_1 = 0.08;
  const p = parseNamelists(exportP3d(s));
  assert.equal(p.initialization_parameters["wall_heatflux(1)"], "0.08");
  assert.equal(p.initialization_parameters.bc_pt_b, "'neumann'");
  assert.equal(p.initialization_parameters.flux_input_mode, "'kinematic'");
  assert.equal(p.urban_surface_parameters, undefined);
  const imported = importP3d(s, exportP3d(s));
  assert.equal(imported.run.wall_heatflux_1, 0.08);
  const energy = mixedSurfaceScene();
  energy.run.soil_temperature = 285;
  const e = parseNamelists(exportP3d(energy));
  assert.ok(e.land_surface_parameters);
  assert.ok(e.urban_surface_parameters);
  assert.ok(e.radiation_parameters);
  assert.equal(e.initialization_parameters.neutral, ".F.");
  assert.equal(e.initialization_parameters.humidity, ".T.");
  assert.equal(e.initialization_parameters["wall_heatflux(1)"], undefined);
  assert.equal(e.land_surface_parameters.soil_temperature, "8*285.0");
  assert.equal(importP3d(energy, exportP3d(energy)).run.soil_temperature, 285);
  energy.run.wall_heatflux_1 = 0.05;
  assert.throws(() => exportP3d(energy), { code: "heatModeConflict" });
});
test("full pitch revolution has finite depths, correct underside orientation and reversible picking", () => {
  const d = mixedSurfaceScene().domain;
  for (const pitch of [
    -7,
    -Math.PI,
    -2,
    -Math.PI / 2,
    -0.4,
    0,
    0.4,
    Math.PI / 2,
    2,
    Math.PI,
    7,
  ]) {
    const pr = makeProjection(d, 900, 650, 0.7, 1, "3d", 10, {
      pitch,
      panX: 30,
      panY: -20,
    });
    const screen = pr.project(3, 4, 6);
    assert.ok(screen.every(Number.isFinite));
    assert.ok(Number.isFinite(pr.depth(3, 4, 6)));
    const back = pr.ground(...screen, 6);
    if (Math.abs(Math.sin(pitch)) < 1e-5) assert.equal(back, null);
    else {
      assert.ok(Math.abs(back.x - 3) < 1e-8);
      assert.ok(Math.abs(back.y - 4) < 1e-8);
    }
  }
  const pr = makeProjection(d, 900, 650, 0.7, 1, "3d", 10, { pitch: -0.4 });
  assert.ok(pr.a < 0);
  assert.ok(-pr.a > 0); // bottom face normal faces viewer
});
test("colour depends on material rather than dimensions or identifiers", () => {
  const s = mixedSurfaceScene(),
    a = s.objects[0];
  assert.equal(
    materialColor(a),
    materialColor({
      ...a,
      x: 12,
      y: 9,
      id: 90,
      group: 800,
      w: 7,
      d: 8,
      base: 4,
      h: 6,
      name: "other",
    }),
  );
  assert.notEqual(materialColor(a), materialColor({ ...a, z0_roof: 0.08 }));
  const canopy = s.objects[6];
  assert.equal(
    materialColor(canopy),
    materialColor(moveGeometry(canopy, 0, 0, 4)),
  );
});
