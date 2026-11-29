const test = require("node:test"),
  assert = require("node:assert/strict");
const { harness } = require("./editor-harness.cjs");
async function simple() {
  const { blankScene } = await import("../src/core.mjs");
  const s = blankScene();
  return {
    ...s,
    domain: { ...s.domain, lx: 20, ly: 16, dx: 1, dy: 1, dz: 1, nz: 24 },
    objects: [
      { id: 1, type: "building", x: 6, y: 6, w: 4, d: 4, base: 0, h: 5 },
    ],
  };
}
function drag(h, handle, axis, amount) {
  const a = h.api.world(0, 0, 0),
    b = h.api.world(axis === "x" ? amount : 0, axis === "y" ? amount : 0, 0),
    p = [handle.x, handle.y],
    q = [p[0] + b[0] - a[0], p[1] + b[1] - a[1]];
  h.pointer("pointerdown", p);
  h.pointer("pointermove", q);
  h.pointer("pointerup", q);
}
test("Launch is empty and direct; the intro remains available for manual replay", () => {
  const h = harness();
  assert.equal(h.api.getScene().objects.length, 0);
  assert.equal(h.api.getScene().caseName, "block4palm");
  assert.equal(h.api.intro(), false);
  assert.ok(![...h.timers.values()].some((fn) => fn.delay === 5200));
  assert.match(h.elements.get("#app").innerHTML, /Block4<span>Palm/);
  h.api.showIntro(true);
  assert.ok([...h.timers.values()].some((fn) => fn.delay === 5200));
  h.api.hideIntro();
  assert.equal(h.api.intro(), false);
});
test("Both ends of both horizontal axes expand and contract in 3D and underside views", async () => {
  for (const pitch of [0.7, -0.7])
    for (const axis of ["x", "y"])
      for (const side of [-1, 1]) {
        const h = harness();
        h.api.start(await simple());
        h.api.select(1);
        h.api.setCamera(pitch, -0.55);
        assert.equal(h.api.handles().filter((v) => v.axis === axis).length, 2);
        const find = () =>
          h.api.handles().find((v) => v.axis === axis && v.side === side);
        drag(h, find(), axis, 2 * side);
        let o = h.api.getScene().objects[0];
        assert.equal(o[axis === "x" ? "w" : "d"], 6);
        assert.equal(o[axis], side < 0 ? 4 : 6);
        drag(h, find(), axis, -side);
        o = h.api.getScene().objects[0];
        assert.equal(o[axis === "x" ? "w" : "d"], 5);
        assert.equal(h.api.getHistory(), 2);
      }
});
test("Sources automatically choose and retain X/Y without a direction menu", async () => {
  for (const axis of ["x", "y"]) {
    const h = harness(),
      s = await simple();
    s.objects = [];
    h.api.start(s);
    h.api.setMode("source");
    assert.doesNotMatch(
      h.elements.get("#brush-settings").innerHTML,
      /source-axis|<select id="source-axis"/,
    );
    const a = h.api.world(3.5, 3.5),
      b = h.api.world(axis === "x" ? 8.5 : 4.5, axis === "y" ? 8.5 : 4.5),
      c = h.api.world(axis === "x" ? 9.5 : 15.5, axis === "y" ? 9.5 : 15.5);
    h.pointer("pointerdown", a);
    h.pointer("pointermove", b);
    h.pointer("pointermove", c);
    h.pointer("pointerup", c);
    const o = h.api.getScene().objects[0];
    assert.equal(o.axis, axis);
    assert.equal(axis === "x" ? o.y : o.x, axis === "x" ? o.y2 : o.x2);
    h.api.select(o.id);
    assert.doesNotMatch(
      h.elements.get("#inspector").innerHTML,
      /data-action="align-/,
    );
  }
});
test("Cell probing changes no objects and supplies a right-side formula report", async () => {
  const h = harness();
  h.api.start(await simple());
  h.api.setMode("inspect");
  const before = JSON.stringify(h.api.getScene()),
    p = h.api.world(7.5, 7.5, 5);
  h.pointer("pointerdown", p);
  h.pointer("pointerup", p);
  assert.equal(h.api.probe().cell.volumeId, 1);
  assert.equal(h.api.probe().cell.k, 5);
  assert.equal(JSON.stringify(h.api.getScene()), before);
  assert.equal(h.api.getHistory(), 0);
  assert.match(h.elements.get("#cell-details").innerHTML, /V = A/);
  await h.api.action("export-details");
  const report = JSON.parse(h.savedFiles[0].data);
  assert.equal(report.object.id, 1);
  assert.equal(report.cell.exported.buildings_3d, 1);
  h.api.togglePresentation();
  assert.equal(h.api.presentation(), true);
  assert.equal(h.api.handles().length, 0);
  h.api.togglePresentation();
  assert.equal(h.api.presentation(), false);
  assert.equal(JSON.stringify(h.api.getScene()), before);
});
test("Gallery scenes replace clean scenes, and New resets to an empty case", async () => {
  const h = harness();
  h.api.start(await simple());
  h.api.openGallery();
  assert.match(h.elements.get("#dialog").innerHTML, /showcase\/campus.png/);
  for (const id of ["riverside", "campus", "terraces"]) {
    h.api.markClean();
    await h.api.loadShowcase(id);
    assert.equal(h.api.getScene().caseName, "showcase_" + id);
  }
  h.api.markClean();
  await h.api.action("new-scene");
  assert.equal(h.api.getScene().objects.length, 0);
});
test("PNG saving accepts image bytes and rejects wrong signatures, strings and file types", () => {
  const { validateSaveRequest } = require("../file-policy.cjs");
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==",
    "base64",
  );
  assert.deepEqual(
    validateSaveRequest({ name: "view.png", type: "image/png", data: png })
      .bytes,
    png,
  );
  for (const data of ["fake", new Uint8Array(100)])
    assert.throws(() =>
      validateSaveRequest({ name: "view.png", type: "image/png", data }),
    );
  assert.throws(() =>
    validateSaveRequest({ name: "view.exe", type: "image/png", data: png }),
  );
});
