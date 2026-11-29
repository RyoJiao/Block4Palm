import test from "node:test";
import assert from "node:assert/strict";
import {
  exampleScene,
  validateScene,
  rasterize,
  exportStatic,
  clone,
} from "../src/core.mjs";
import { exportP3d, importP3d, parseNamelists } from "../src/p3d.mjs";
import {
  makeProjection,
  cuboidFaces,
  adjacentBlock,
} from "../src/geometry.mjs";
import { translations, LANGUAGES } from "../src/i18n.mjs";
const small = () => ({
  ...exampleScene(),
  domain: {
    ...exampleScene().domain,
    lx: 8,
    ly: 8,
    dx: 1,
    dy: 1,
    dz: 1,
    nz: 20,
  },
  objects: [],
});
test("reference grid, building bands, source column and original LAD profile", () => {
  const r = rasterize(exampleScene());
  assert.deepEqual([r.nx, r.ny, r.nz, r.nzlad], [240, 80, 161, 41]);
  assert.deepEqual(r.warnings, []);
  for (let j = 0; j < 80; j++)
    for (let i = 0; i < 240; i++) {
      const q = j * 240 + i,
        building = i < 60 || (i >= 100 && i < 140) || i >= 180;
      assert.equal(r.buildings[q], building ? 10 : -9999);
      assert.equal(r.ids[q], building ? 1 : -9999);
      assert.equal(r.ssws[q], i === 80 ? Math.fround(11.456) : 0);
      for (const k of [0, 1, 40, 41, 160])
        assert.equal(r.solid[k * r.cells + q], building && k <= 40 ? 1 : 0);
    }
  assert.equal(r.lad[69], Math.fround(0.0417));
  assert.equal(r.lad[40 * r.cells + 69], 0);
  assert.equal(r.zlad[40], 9.875);
});
test("true 3D topology keeps hollow space under an elevated block and vegetation there", () => {
  const s = small();
  s.objects = [
    { id: 1, type: "building", x: 2, y: 2, w: 3, d: 3, base: 4, h: 6 },
    { id: 2, type: "hedge", x: 2, y: 2, w: 3, d: 3, base: 0, h: 4, lad: 0.4 },
  ];
  const r = rasterize(s);
  const q = 2 * 8 + 2;
  assert.equal(r.solid[q], 0);
  assert.equal(r.solid[4 * 64 + q], 0);
  assert.equal(r.solid[5 * 64 + q], 1);
  assert.equal(r.solid[6 * 64 + q], 1);
  assert.equal(r.solid[7 * 64 + q], 0);
  assert.equal(r.lad[2 * 64 + q], Math.fround(0.4));
  assert.equal(r.buildings[q], 6);
});
test("overlapping emissions and building columns are rejected before rasterization", () => {
  const s = small();
  s.objects = [
    { id: 1, type: "building", x: 2, y: 2, w: 1, d: 1, base: 0, h: 3 },
    { id: 2, type: "source", x: 2.5, y: 0, x2: 2.5, y2: 8, width: 1, flux: 2 },
    { id: 3, type: "source", x: 2.5, y: 0, x2: 2.5, y2: 8, width: 1, flux: 3 },
  ];
  assert.throws(()=>rasterize(s),{code:'overlap'});
  s.objects=s.objects.slice(0,2);
  assert.throws(()=>rasterize(s),{code:'overlap'});
  s.objects[1].x=s.objects[1].x2=5.5;
  const r=rasterize(s);
  assert.equal(r.ssws[5],2);
  assert.equal(r.ssws[2*8+2],0);
});
test("scene rejects invalid geometry, grids and sources without destroying input", () => {
  const s = small(),
    original = clone(s);
  for (const domain of [
    { ...s.domain, dx: 0.3 },
    { ...s.domain, nz: 1 },
    { ...s.domain, lx: 1000000 },
  ])
    assert.throws(() => validateScene({ ...s, domain }));
  assert.throws(() =>
    validateScene({
      ...s,
      objects: [
        { id: 1, type: "source", x: 0, y: 0, x2: 9, y2: 0, width: 1, flux: 2 },
      ],
    }),
  );
  assert.deepEqual(s, original);
});
test("all visible building faces invert projection and attach a block to the correct side", () => {
  const d = small().domain,
    o = { x: 2, y: 2, w: 3, d: 3, base: 1, h: 5 };
  for (const angle of [-2.2, -0.62, 0.7, 2.7]) {
    const pr = makeProjection(d, 900, 600, angle, 1, "3d", 8);
    for (const f of cuboidFaces(o)) {
      const point = f.points.reduce(
        (s, p) => s.map((x, k) => x + p[k] / 4),
        [0, 0, 0],
      );
      const screen = pr.project(...point),
        back = pr.onFace(...screen, f);
      for (const [i, k] of ["x", "y", "z"].entries())
        assert.ok(Math.abs(back[k] - point[i]) < 1e-8);
      const b = adjacentBlock(
        back,
        { ...f, object: o },
        { w: 1, d: 1, height: 1 },
        d,
      );
      if (f.axis === "x") assert.equal(f.normal > 0 ? b.x : b.x + b.w, f.value);
      if (f.axis === "y") assert.equal(f.normal > 0 ? b.y : b.y + b.d, f.value);
      if (f.axis === "z") assert.equal(f.normal > 0 ? b.base : b.h, f.value);
    }
  }
});
test("P3D maintains grid/scalar contract and preserves unknown fields through import", () => {
  const s = exampleScene();
  let text = exportP3d(s)
    .replace("end_time = 4800.0", "end_time = 7200.0")
    .replace(
      "neutral = .T.,",
      "neutral = .T.,\n    u_g = 2.0, ! extra forcing\n    custom_path = 'a/b!c',",
    );
  text += "\n&user_parameters\n user_integer = 17,\n/\n";
  const imported = importP3d(s, text);
  assert.equal(imported.run.end_time, 7200);
  const parsed = parseNamelists(exportP3d(imported));
  assert.equal(parsed.initialization_parameters.nx, "239");
  assert.equal(parsed.initialization_parameters.passive_scalar, ".T.");
  assert.equal(parsed.initialization_parameters.surface_scalarflux, "0.0");
  assert.equal(parsed.initialization_parameters.u_g, "2.0");
  assert.equal(parsed.initialization_parameters.custom_path, "'a/b!c'");
  assert.equal(parsed.user_parameters.user_integer, "17");
  assert.match(parsed.runtime_parameters.data_output, /'uw_product', 's'/);
  assert.throws(() =>
    parseNamelists("&runtime_parameters name = 'unfinished /"),
  );
  assert.throws(() =>
    importP3d(s, text + "\n&chemistry_parameters chemistry = .T. /"),
  );
});
test("P3D removes canopy output when no canopy remains", () => {
  const s = small();
  const p = parseNamelists(exportP3d(s));
  assert.equal(p.plant_canopy_parameters, undefined);
  assert.doesNotMatch(p.runtime_parameters.data_output, /pcm_lad/);
});
test("all translation rows cover all six languages with nonempty text", () => {
  assert.equal(Object.keys(LANGUAGES).length, 6);
  for (const [key, row] of Object.entries(translations)) {
    assert.equal(row.length, 6, key);
    assert.ok(
      row.every((v) => v.trim()),
      key,
    );
  }
});
test("NetCDF contains 3D byte occupancy, typed fills and explicit ssws", () => {
  const r = exportStatic(small());
  const solid = r.variables.find((v) => v.name === "buildings_3d");
  assert.equal(solid.type, 1);
  assert.deepEqual(solid.dims, ["z", "y", "x"]);
  assert.equal(solid.attrs.find((a) => a.name === "_FillValue").value[0], -127);
  assert.equal(r.bytes[3], 1);
  assert.ok(r.variables.some((v) => v.name === "ssws"));
});
