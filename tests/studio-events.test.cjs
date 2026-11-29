const test = require("node:test"),
  assert = require("node:assert/strict");
const { harness } = require("./editor-harness.cjs");
async function sample() {
  const { exampleScene } = await import("../src/core.mjs");
  const s = exampleScene();
  return {
    ...s,
    domain: { ...s.domain, lx: 16, ly: 12, dx: 1, dy: 1, dz: 1, nz: 24 },
    run: { ...s.run, surface_mode: "energy", neutral: false },
    objects: [
      {
        id: 1,
        type: "building",
        x: 3,
        y: 3,
        w: 3,
        d: 3,
        base: 0,
        h: 4,
        group: 1,
      },
    ],
  };
}
function dragWorld(h, handle, axis, amount) {
  const a = h.api.world(0, 0, 0),
    b = h.api.world(axis === "x" ? amount : 0, axis === "y" ? amount : 0, 0),
    p = [handle.x, handle.y],
    end = [p[0] + b[0] - a[0], p[1] + b[1] - a[1]];
  h.pointer("pointerdown", p);
  h.pointer("pointermove", end);
  h.pointer("pointerup", end);
}
test("X/Y screen handles resize the correct faces with one undo and reject collisions", async () => {
  const h = harness();
  h.api.start(await sample());
  h.api.select(1);
  let handles = h.api.handles();
  assert.ok(handles.some((x) => x.axis === "x"));
  assert.ok(handles.some((x) => x.axis === "y"));
  const x = handles.find((x) => x.axis === "x");
  dragWorld(h, x, "x", 2 * x.side);
  assert.equal(h.api.getScene().objects[0].w, 5);
  assert.equal(h.api.getHistory(), 1);
  h.api.undo();
  h.api.setView("2d");
  h.api.select(1);
  handles = h.api.handles();
  assert.equal(handles.length, 4);
  const y = handles.find((x) => x.axis === "y" && x.side === -1);
  dragWorld(h, y, "y", -2);
  assert.equal(h.api.getScene().objects[0].y, 1);
  assert.equal(h.api.getScene().objects[0].d, 5);
  const n = await sample();
  n.objects.push({
    id: 2,
    type: "building",
    x: 7,
    y: 3,
    w: 2,
    d: 3,
    base: 0,
    h: 4,
    group: 2,
  });
  h.api.start(n);
  h.api.select(1);
  h.api.setView("3d");
  const before = JSON.stringify(h.api.getScene());
  dragWorld(
    h,
    h.api.handles().find((x) => x.axis === "x" && x.side === 1),
    "x",
    4,
  );
  assert.equal(JSON.stringify(h.api.getScene()), before);
  assert.equal(h.api.getHistory(), 0);
});
test("material catalogue draws track classification and pattern persists without changing static arrays", async () => {
  const h = harness(),
    s = await sample();
  s.objects = [];
  h.api.start(s);
  h.api.choosePalette("track");
  const a = h.api.world(1.1, 1.1),
    b = h.api.world(10.1, 6.1);
  h.pointer("pointerdown", a);
  h.pointer("pointermove", b);
  h.pointer("pointerup", b);
  const o = h.api.getScene().objects[0];
  assert.equal(o.type, "pavement");
  assert.equal(o.surface_type, 13);
  assert.equal(o.pattern, "auto");
  const before = h.api.staticResult();
  const n = h.api.getScene();
  n.objects[0].pattern = "plain";
  h.api.commit(n);
  const after = h.api.staticResult();
  assert.deepEqual(Array.from(after.solid), Array.from(before.solid));
  const data = (r) => r.variables.find((v) => v.name === "pavement_type").data;
  assert.deepEqual(Array.from(data(before)), Array.from(data(after)));
});
test("basic envelope edits propagate to a building group, export and undo correctly", async () => {
  const h = harness(),
    s = await sample();
  s.objects.push({ ...s.objects[0], id: 2, x: 8 });
  h.api.start(s);
  h.api.select(1);
  await h.api.action("basic-envelope");
  h.api.changeEnvelope("window_fraction_wall", 0.35);
  h.api.changeEnvelope("wall_thickness", 0.18, "0");
  for (const o of h.api.getScene().objects) {
    assert.equal(o.envelope.window_fraction_wall, 0.35);
    assert.equal(o.envelope.wall_thickness[0], 0.18);
  }
  assert.ok(
    h.api.staticResult().variables.some((v) => v.name === "building_thickness"),
  );
  const before = JSON.stringify(h.api.getScene());
  assert.throws(() => h.api.changeEnvelope("window_fraction_wall", 2), {
    code: "invalidEnvelope",
  });
  assert.equal(JSON.stringify(h.api.getScene()), before);
  h.api.undo();
  assert.equal(h.api.getScene().objects[0].envelope.wall_thickness[0], 0.05);
  await h.api.action("type-envelope");
  assert.ok(h.api.getScene().objects.every((o) => !o.envelope));
});
test("manual intro includes copyright, can be skipped, and respects persistent/reduced-motion preferences", async () => {
  const h = harness();
  assert.equal(h.api.intro(), false);
  h.api.showIntro(true);
  assert.equal(h.api.intro(), true);
  assert.match(h.elements.get("#launch-intro").innerHTML, /©Han Jiao/);
  h.finishTimers();
  assert.equal(h.api.intro(), false);
  assert.equal(h.elements.get("#app").inert, false);
  h.api.showIntro(true);
  await h.api.action("skip-intro");
  assert.equal(h.api.intro(), false);
  h.storage.set("aeroblock-intro", "off");
  h.api.showIntro();
  assert.equal(h.api.intro(), false);
  h.api.showIntro(true);
  h.reduceMotion(true);
  assert.equal(h.api.intro(), false);
  h.api.showIntro(true);
  assert.equal(h.api.intro(), false);
});
test("focus selection centers it without changing geometry or history", async () => {
  const h = harness();
  h.api.start(await sample());
  h.api.select(1);
  const before = JSON.stringify(h.api.getScene());
  h.api.focusSelection();
  const p = h.api.world(4.5, 4.5, 2);
  assert.ok(Math.abs(p[0] - 450) < 0.01 && Math.abs(p[1] - 325) < 0.01);
  assert.equal(JSON.stringify(h.api.getScene()), before);
  assert.equal(h.api.getHistory(), 0);
});
