import test from "node:test";
import assert from "node:assert/strict";
import {
  exampleScene,
  rasterize,
  validateScene,
  exportStatic,
} from "../src/core.mjs";
import {
  axisSource,
  sourceCells,
  sourceAxis,
  dragCuboid,
  solidColumns,
  cylinderFaces,
  moveGeometry,
  materialColor,
  parseLadText,
} from "../src/grid-tools.mjs";
import { makeProjection } from "../src/geometry.mjs";
const d = {
  ...exampleScene().domain,
  lx: 10,
  ly: 8,
  dx: 0.5,
  dy: 1,
  dz: 0.5,
  nz: 40,
};
const base = () => ({ ...exampleScene(), domain: d, objects: [] });
test("new source gestures lock axes and cover an integer number of complete cells", () => {
  const x = axisSource({ x: 1.2, y: 2.3 }, { x: 8.3, y: 3.4 }, d, 2, "auto");
  assert.equal(x.y, x.y2);
  assert.equal(x.axis, "x");
  const cells = sourceCells(x, d);
  assert.equal(cells.length, 15 * 2);
  assert.deepEqual([...new Set(cells.map((c) => c.j))], [2, 3]);
  const y = axisSource({ x: 1.2, y: 2.3 }, { x: 3.1, y: 7.4 }, d, 3, "y");
  assert.equal(y.x, y.x2);
  assert.equal(sourceCells(y, d).length, 6 * 3);
  for (const axis of ["x", "y"]) {
    const point = axisSource({ x: 2, y: 2 }, { x: 2, y: 2 }, d, 2, axis);
    assert.equal(sourceAxis(point), axis);
    assert.equal(sourceCells(point, d).length, 2);
  }
});
test("source preview cell mask matches ssws beside a legacy cylinder", () => {
  const s = base();
  s.objects = [
    { id: 1, type: "cylinder", x: 2, y: 2, w: 4, d: 4, base: 0, h: 4 },
    {
      id: 2,
      type: "source",
      name: "CO",
      flux: 7,
      ...axisSource({ x: 0, y: 0 }, { x: 9, y: 0 }, d, 2, "x"),
    },
  ];
  const r = rasterize(s),
    blocked = solidColumns(r.scene),
    source = r.scene.objects[1],
    expected = new Set(
      sourceCells(source, d)
        .filter(({ i, j }) => !blocked[j * r.nx + i])
        .map(({ i, j }) => j * r.nx + i),
    );
  for (let q = 0; q < r.cells; q++)
    assert.equal(r.ssws[q], expected.has(q) ? 7 : 0);
  const faces = cylinderFaces(r.scene.objects[0], d);
  assert.ok(faces.length > 8);
  for (const f of faces)
    for (const p of f.points) {
      assert.ok(Math.abs(p[0] / d.dx - Math.round(p[0] / d.dx)) < 1e-8);
      assert.ok(Math.abs(p[1] / d.dy - Math.round(p[1] / d.dy)) < 1e-8);
    }
});
test("dragging at an elevated plane preserves open space below a bridge", () => {
  const rect = dragCuboid({ x: 1.1, y: 2.1 }, { x: 7.2, y: 3.8 }, d, 6, 1);
  assert.equal(rect.base, 6);
  assert.equal(rect.h, 7);
  const s = base();
  s.objects = [{ id: 1, type: "building", ...rect }];
  const r = rasterize(s),
    q = 2 * r.nx + 3;
  assert.equal(r.solid[q], 0);
  assert.equal(r.solid[12 * r.cells + q], 0);
  assert.equal(r.solid[13 * r.cells + q], 1);
  assert.equal(r.solid[14 * r.cells + q], 1);
  assert.equal(r.solid[15 * r.cells + q], 0);
});
test("panning and tilting keep elevated-plane picking invertible", () => {
  for (const pitch of [0.18, 0.5, 1.35])
    for (const angle of [-2.1, -0.62, 1.2]) {
      const pr = makeProjection(d, 900, 600, angle, 2, "3d", 12, {
          panX: 123,
          panY: -67,
          pitch,
        }),
        point = [4.5, 3, 6],
        screen = pr.project(...point),
        back = pr.ground(...screen, 6);
      for (const [i, k] of ["x", "y", "z"].entries())
        assert.ok(Math.abs(point[i] - back[k]) < 1e-8);
    }
});
test("LAD parsing reproduces original z levels, and vertical moves translate profiles", () => {
  const domain = { ...d, dz: 0.25 },
    o = {
      id: 1,
      type: "hedge",
      x: 1,
      y: 1,
      w: 2,
      d: 2,
      base: 0,
      h: 10,
      lad: 0.1,
    };
  const profile = parseLadText("[0.0417,0.0422125,0.042725]", o, domain);
  assert.deepEqual(profile, [
    [0, 0.0417],
    [0.125, 0.0422125],
    [0.375, 0.042725],
  ]);
  assert.deepEqual(parseLadText("0,0.1\n2,0.5\n4,0.0", o, domain), [
    [0, 0.1],
    [2, 0.5],
    [4, 0],
  ]);
  assert.throws(() => parseLadText("2,.1\n1,.2", o, domain));
  const moved = moveGeometry({ ...o, profile }, 1, 2, 3);
  assert.deepEqual(moved.profile, [
    [3, 0.0417],
    [3.125, 0.0422125],
    [3.375, 0.042725],
  ]);
  assert.equal(moved.h, 13);
  assert.equal(moved.base, 3);
});
test("object parameter colors are stable when moving in XY and change with material parameters", () => {
  const o = { type: "hedge", x: 1, y: 1, w: 2, d: 2, base: 0, h: 4, lad: 0.4 };
  assert.equal(
    materialColor(o),
    materialColor({ ...o, id: 50, name: "new", x: 5, y: 6 }),
  );
  assert.notEqual(materialColor(o), materialColor({ ...o, lad: 0.8 }));
  const building = { ...o, type: "building" };
  assert.equal(materialColor(building),materialColor({...building,h:8,w:6,base:2,id:90}));
  assert.notEqual(materialColor(building),materialColor({...building,z0_wall:.02}));
});
test("copyright reaches generated static metadata", () => {
  const r = exportStatic(base());
  assert.equal(
    r.attributes.find((a) => a.name === "copyright").value,
    "©Han Jiao",
  );
});
