// Numerical visibility checks; not a browser / native-window test.
import test from "node:test";
import assert from "node:assert/strict";
import { makeProjection, cuboidFaces, pointInPoly } from "../src/geometry.mjs";
import {
  orderDisplayFaces,
  depthAt,
  pointOccluded,
  visibleLineSegments,
  emissionSeeds,
  emissionFrame,
} from "../src/appearance.mjs";
import { exampleScene, validateScene, rasterize } from "../src/core.mjs";
function projected(objects, p) {
  return objects.flatMap((object) =>
    cuboidFaces(object)
      .filter(
        (f) =>
          (f.axis === "x" ? -p.s * p.b : f.axis === "y" ? -p.c * p.b : p.a) *
            f.normal >
          1e-8,
      )
      .map((f) => ({
        ...f,
        object,
        p: f.points.map((v) => p.project(...v)),
        depth: f.points.reduce((s, v) => s + p.depth(...v), 0) / 4,
      })),
  );
}
test("overlapping projected walls draw in ray-depth order through a full orbit", () => {
  const scene = exampleScene();
  scene.domain = {
    ...scene.domain,
    lx: 20,
    ly: 20,
    dx: 1,
    dy: 1,
    dz: 1,
    nz: 24,
  };
  scene.objects = [
    { id: 1, type: "building", x: 7, y: 4, w: 1, d: 2, base: 0, h: 9 },
    { id: 2, type: "building", x: 0, y: 9, w: 3, d: 5, base: 0, h: 5 },
    { id: 3, type: "building", x: 8, y: 9, w: 5, d: 4, base: 0, h: 5 },
    { id: 4, type: "building", x: 12, y: 13, w: 5, d: 1, base: 0, h: 9 },
  ];
  validateScene(scene);
  let comparisons = 0,
    averageErrors = 0;
  for (const pitch of [0.3, 0.65, 1.2, -0.5, 2.4, 3.6])
    for (const yaw of [-0.62, 0.75, 2.7]) {
      const p = makeProjection(scene.domain, 900, 650, yaw, 1, "3d", 12, {
        pitch,
      });
      const input = projected(
          scene.objects.filter(
            (o) => o.type === "building" || o.type === "hedge",
          ),
          p,
        ),
        ordered = orderDisplayFaces(input, p, "3d"),
        average = [...input].sort((a, b) => a.depth - b.depth);
      for (let y = 35; y < 620; y += 9)
        for (let x = 35; x < 870; x += 9) {
          const hits = ordered.filter((f) => pointInPoly(x, y, f.p));
          if (hits.length < 2) continue;
          const nearest = Math.max(...hits.map((f) => depthAt(f, x, y, p)));
          assert.ok(
            Math.abs(depthAt(hits.at(-1), x, y, p) - nearest) < 1e-5,
            `wrong face at ${x},${y}, pitch ${pitch}, yaw ${yaw}`,
          );
          const old = average.filter((f) => pointInPoly(x, y, f.p)).at(-1);
          if (Math.abs(depthAt(old, x, y, p) - nearest) > 1e-5) averageErrors++;
          comparisons++;
        }
    }
  assert.ok(comparisons > 1000);
  assert.ok(
    averageErrors > 0,
    "fixture must reproduce an average-depth ordering failure",
  );
});
test("elevated working-plane wires are cut at opaque faces without edge bleed", () => {
  const domain = { lx: 12, ly: 10, dx: 1, dy: 1, dz: 1, nz: 16 };
  const object = {
    id: 1,
    type: "building",
    x: 4,
    y: 3,
    w: 4,
    d: 4,
    base: 0,
    h: 7,
  };
  for (const pitch of [0.5, -0.5, 2.4]) {
    const p = makeProjection(domain, 900, 650, -0.62, 1, "3d", 8, { pitch }),
      faces = orderDisplayFaces(projected([object], p), p, "3d");
    const inside = [6, 5, 3],
      front = [6 - p.s * p.b * 40, 5 - p.c * p.b * 40, 3 + p.a * 40];
    assert.equal(
      pointOccluded(...p.project(...inside), p.depth(...inside), faces, p),
      true,
    );
    assert.equal(
      pointOccluded(...p.project(...front), p.depth(...front), faces, p),
      false,
    );
    const start = [0, 5, 3],
      end = [12, 5, 3],
      segments = visibleLineSegments(start, end, faces, p);
    let occluded = 0,
      visible = 0;
    for (let n = 1; n < 500; n++) {
      const world = [(12 * n) / 500, 5, 3],
        screen = p.project(...world),
        blocked = faces.some((f) => pointInPoly(...screen, f.p));
      const on = segments.some(
        ([a, b]) =>
          screen[0] >= Math.min(a[0], b[0]) - 1e-6 &&
          screen[0] <= Math.max(a[0], b[0]) + 1e-6,
      );
      assert.equal(on, !blocked);
      if (blocked) occluded++;
      else visible++;
    }
    assert.ok(occluded > 0 && visible > 0);
  }
});
test("emission symbols stay in source cells, are bounded and never modify model arrays", () => {
  const s = exampleScene(),
    before = JSON.stringify(s),
    model = rasterize(s),
    seeds = emissionSeeds(s);
  assert.ok(seeds.length > 0 && seeds.length <= 140);
  for (const seed of seeds) {
    assert.ok(Math.abs(((seed.x / s.domain.dx) % 1) - 0.5) < 1e-7);
    assert.ok(Math.abs(((seed.y / s.domain.dy) % 1) - 0.5) < 1e-7);
  }
  const a = emissionFrame(seeds, 0, s.domain),
    b = emissionFrame(seeds, 1, s.domain);
  assert.notEqual(a[0].z, b[0].z);
  assert.equal(a[0].x, b[0].x);
  assert.equal(a[0].y, b[0].y);
  assert.deepEqual(
    emissionFrame(seeds, 2, s.domain, { reducedMotion: true }),
    [],
  );
  assert.deepEqual(emissionFrame(seeds, 2, s.domain, { enabled: false }), []);
  assert.deepEqual(
    emissionSeeds({ ...s, objects: s.objects.map((o) => ({ ...o, flux: 0 })) }),
    [],
  );
  assert.equal(JSON.stringify(s), before);
  const after = rasterize(s);
  for (const key of ["solid", "lad", "ssws", "buildings"])
    assert.deepEqual(after[key], model[key]);
});
