// Input-handler unit tests use a minimal DOM/canvas double, not a browser or Windows UI.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { harness } = require("./editor-harness.cjs");
async function empty() {
  const { exampleScene } = await import("../src/core.mjs");
  return {
    ...exampleScene(),
    domain: {
      ...exampleScene().domain,
      lx: 10,
      ly: 8,
      dx: 0.5,
      dy: 0.5,
      dz: 0.5,
      nz: 40,
    },
    objects: [],
  };
}
test("drag events create an elevated bridge with one undo step", async () => {
  const { api, pointer } = harness();
  api.start(await empty());
  api.setPlane(6);
  const start = api.world(1.1, 2.1, 6),
    end = api.world(7.2, 3.2, 6);
  pointer("pointerdown", start);
  pointer("pointermove", end);
  pointer("pointerup", end);
  const o = api.getScene().objects[0];
  assert.equal(o.type, "building");
  assert.equal(o.base, 6);
  assert.equal(o.h, 7);
  assert.ok(o.w > 5);
  assert.ok(o.d > 1);
  api.undo();
  assert.equal(api.getScene().objects.length, 0);
  api.undo(true);
  assert.equal(api.getScene().objects.length, 1);
});
test("source drag diagonal mouse motion produces an axis-locked source", async () => {
  const { api, pointer } = harness();
  api.start(await empty());
  api.setMode("source");
  const start = api.world(1.2, 2.2),
    end = api.world(8.2, 3.2);
  pointer("pointerdown", start);
  pointer("pointermove", end);
  pointer("pointerup", end);
  const o = api.getScene().objects[0];
  assert.equal(o.type, "source");
  assert.equal(o.y, o.y2);
  assert.equal(o.axis, "x");
});
test("middle-drag and blank-space select-drag pan without changing scene geometry", async () => {
  const { api, pointer } = harness();
  api.start(await empty());
  const before = JSON.stringify(api.getScene());
  pointer("pointerdown", [300, 300], { button: 1 });
  pointer("pointermove", [390, 340], { button: 1 });
  pointer("pointerup", [390, 340], { button: 1 });
  assert.equal(api.getCamera().panX, 90);
  assert.equal(api.getCamera().panY, 40);
  assert.equal(JSON.stringify(api.getScene()), before);
  api.setMode("select");
  pointer("pointerdown", [500, 400]);
  pointer("pointermove", [520, 450]);
  pointer("pointerup", [520, 450]);
  assert.equal(api.getCamera().panX, 110);
  assert.equal(api.getCamera().panY, 90);
});
test("canopy drag, profile editor, and vertical movement retain the profile", async () => {
  const { api, pointer, elements } = harness();
  api.start(await empty());
  api.setMode("hedge");
  const a = api.world(2.1, 2.1),
    b = api.world(4.1, 4.1);
  pointer("pointerdown", a);
  pointer("pointermove", b);
  pointer("pointerup", b);
  const o = api.getScene().objects[0];
  assert.equal(o.type, "hedge");
  api.select(o.id);
  api.openProfile();
  api.setProfile([
    [0, 0.2],
    [0.5, 0.5],
    [1, 0],
  ]);
  await api.action("profile-apply");
  assert.equal(api.getScene().objects[0].profile.length, 3);
  api.select(o.id);
  const top = api.world(3, 3, 1);
  pointer("pointerdown", top, { shiftKey: true });
  assert.equal(api.getPointer(), "move");
  pointer("pointermove", [top[0], top[1] - 60], { shiftKey: true });
  pointer("pointerup", [top[0], top[1] - 60], { shiftKey: true });
  const moved = api.getScene().objects[0];
  assert.ok(moved.base > 0);
  assert.equal(moved.profile[0][0], moved.base);
  assert.equal(moved.h - moved.base, 1);
  assert.match(elements.get("#app").innerHTML, /©Han Jiao/);
  assert.doesNotMatch(elements.get("#app").innerHTML, /data-mode="tree"/);
});
test("cylinder entry is removed and bridge piers are rectangular", async () => {
  const { api, elements } = harness();
  api.start(await empty());
  assert.doesNotMatch(elements.get("#app").innerHTML, /data-mode="cylinder"/);
  const preset = api.bridgeExample();
  assert.equal(preset.objects.filter((o) => o.type === "cylinder").length, 0);
  assert.equal(preset.objects.filter((o) => o.type === "building").length, 4);
});

test("dragged height changes geometry and scales LAD, with one undo", async () => {
  const { api, pointer } = harness();
  api.start(await empty());
  api.setMode("hedge");
  const a = api.world(2.1, 2.1),
    b = api.world(4.1, 4.1);
  pointer("pointerdown", a);
  pointer("pointermove", b);
  pointer("pointerup", b);
  assert.equal(api.getMode(), "heightEdit");
  api.openProfile();
  api.setProfile([
    [0, 0.2],
    [0.5, 0.6],
    [1, 0],
  ]);
  await api.action("profile-apply");
  const before = api.getScene(),
    handle = api.handle(),
    h = api.getHistory();
  pointer("pointerdown", [handle.x, handle.y]);
  assert.equal(api.getPointer(), "resize");
  pointer("pointermove", [handle.x, handle.y - 60]);
  pointer("pointerup", [handle.x, handle.y - 60]);
  const o = api.getScene().objects[0];
  assert.ok(o.h > 1);
  assert.equal(o.base, 0);
  assert.equal(o.profile[2][0], o.h);
  assert.equal(api.getHistory(), h + 1);
  api.undo();
  assert.equal(JSON.stringify(api.getScene()), JSON.stringify(before));
});
test("overlapping placement, resize and property edits keep the original scene", async () => {
  const { api, pointer, docEvents, elements } = harness();
  const s = await empty();
  s.objects = [
    {
      id: 1,
      type: "building",
      x: 2,
      y: 2,
      w: 2,
      d: 2,
      base: 0,
      h: 2,
      group: 1,
    },
    {
      id: 2,
      type: "building",
      x: 2,
      y: 2,
      w: 2,
      d: 2,
      base: 3,
      h: 4,
      group: 1,
    },
  ];
  api.start(s);
  api.setView("2d");
  const before = JSON.stringify(api.getScene());
  const a = api.world(2.1, 2.1),
    b = api.world(3.1, 3.1);
  pointer("pointerdown", a);
  pointer("pointermove", b);
  assert.equal(api.getGhost().valid, false);
  pointer("pointerup", b);
  assert.equal(JSON.stringify(api.getScene()), before);
  api.setView("3d");
  api.select(1);
  await api.action("height-edit");
  const handle = api.handle();
  pointer("pointerdown", [handle.x, handle.y]);
  pointer("pointermove", [handle.x, handle.y - 200]);
  pointer("pointerup", [handle.x, handle.y - 200]);
  assert.equal(JSON.stringify(api.getScene()), before);
  await docEvents.get("change")({
    target: { dataset: { prop: "h" }, type: "number", value: "4" },
  });
  assert.equal(JSON.stringify(api.getScene()), before);
  assert.match(elements.get("#toast").textContent, /occupied/);
});
test("surface tiles require explicit energy mode and reject conflicting ground materials", async () => {
  const { api, pointer, docEvents } = harness();
  api.start(await empty());
  api.setMode("pavement");
  const a = api.world(2.1, 2.1),
    b = api.world(4.1, 3.1);
  pointer("pointerdown", a);
  pointer("pointerup", b);
  assert.equal(api.getScene().objects.length, 0);
  await api.action("enable-energy");
  pointer("pointerdown", a);
  pointer("pointermove", b);
  pointer("pointerup", b);
  let s = api.getScene();
  assert.equal(s.objects[0].type, "pavement");
  assert.equal(s.run.surface_mode, "energy");
  assert.equal(s.run.neutral, false);
  api.select(s.objects[0].id);
  await docEvents.get("change")({
    target: {
      dataset: { prop: "surface_type", numeric: "1" },
      type: "select-one",
      value: "3",
    },
  });
  assert.equal(api.getScene().objects[0].surface_type, 3);
  api.setMode("water");
  pointer("pointerdown", a);
  pointer("pointermove", b);
  pointer("pointerup", b);
  assert.equal(api.getScene().objects.length, 1);
});
test("right drag can orbit below and beyond one complete revolution", async () => {
  const { api, pointer } = harness();
  api.start(await empty());
  pointer("pointerdown", [400, 300], { button: 2 });
  pointer("pointermove", [1400, -1200], { button: 2 });
  pointer("pointerup", [1400, -1200], { button: 2 });
  assert.ok(api.getCamera().pitch < -Math.PI * 2);
  api.setCamera(-0.6);
  const point = api.world(3.1, 2.1, 0);
  assert.ok(point.every(Number.isFinite));
});

test("moving into another solid is rejected and restores original position", async () => {
  const { api, pointer } = harness();
  const s = await empty();
  s.objects = [
    { id: 1, type: "building", x: 2, y: 2, w: 2, d: 2, base: 0, h: 2 },
    { id: 2, type: "building", x: 6, y: 2, w: 2, d: 2, base: 0, h: 2 },
  ];
  api.start(s);
  api.select(1);
  const before = JSON.stringify(api.getScene());
  const a = api.world(4, 3, 1),
    b = api.world(8, 3, 1);
  pointer("pointerdown", a);
  assert.equal(api.getPointer(), "move");
  pointer("pointermove", b);
  assert.equal(api.getGhost().valid, false);
  pointer("pointerup", b);
  assert.equal(JSON.stringify(api.getScene()), before);
});

test("visual toggles and animation lifecycle leave scene/history unchanged", async () => {
  const h = harness(),
    s = await empty();
  s.objects = [
    {
      id: 1,
      type: "source",
      x: 0.25,
      y: 1.25,
      x2: 8.25,
      y2: 1.25,
      width: 0.5,
      flux: 2,
      axis: "x",
    },
  ];
  h.api.start(s);
  const before = JSON.stringify(h.api.getScene()),
    initial = h.api.renderOptions();
  assert.equal(h.raf.size, 1);
  h.tick(50);
  h.tick(100);
  assert.equal(h.raf.size, 1);
  await h.api.action("emissions");
  assert.equal(h.raf.size, 0);
  await h.api.action("emissions");
  assert.equal(h.raf.size, 1);
  h.reduceMotion(true);
  assert.equal(h.raf.size, 0);
  h.reduceMotion(false);
  assert.equal(h.raf.size, 1);
  h.doc.hidden = true;
  h.docEvents.get("visibilitychange")();
  assert.equal(h.raf.size, 0);
  h.doc.hidden = false;
  h.docEvents.get("visibilitychange")();
  assert.equal(h.raf.size, 1);
  h.api.setTab("p3d");
  assert.equal(h.raf.size, 0);
  h.api.setTab("scene");
  assert.equal(h.raf.size, 1);
  await h.api.action("materials");
  assert.equal(h.api.renderOptions().showMaterials, false);
  assert.equal(JSON.stringify(h.api.getScene()), before);
  assert.equal(h.api.getHistory(), 0);
  assert.equal(h.api.renderOptions().dirty, initial.dirty);
  assert.equal(h.api.renderOptions().revision, initial.revision);
  for (const lang of ["zh", "en", "ja", "de", "es", "fr"]) {
    h.api.setLanguage(lang);
    assert.equal(h.raf.size, 1);
  }
  await h.api.action("logout");
  assert.equal(h.raf.size, 0);
});
