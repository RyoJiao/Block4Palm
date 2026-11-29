const test = require("node:test");
const assert = require("node:assert/strict");
const { harness } = require("./editor-harness.cjs");

async function emptyScene() {
  const { blankScene } = await import("../src/core.mjs");
  const scene = blankScene();
  scene.domain = { ...scene.domain, lx: 12, ly: 12, dx: 1, dy: 1, dz: 1, nz: 24 };
  scene.run.inflow = false;
  return scene;
}
function change(h, dataset, value, type = "number") {
  return h.docEvents.get("change")({ target: {
    dataset, value: String(value), type, checked: Boolean(value),
  } });
}

test("chemistry mode enables the verified setup without changing geometry and is undoable", async () => {
  const h = harness();
  h.api.start(await emptyScene());
  const before = h.api.getScene();
  await h.api.action("chemistry-settings");
  assert.match(h.doc.querySelector("#dialog").innerHTML, /phstatp/);
  assert.match(h.doc.querySelector("#dialog").innerHTML, /data-chem-initial="NO"/);
  assert.deepEqual(h.api.getScene(), before);
  await change(h, { chemMode: "1" }, "phstatp", "select-one");
  const scene = h.api.getScene();
  assert.equal(scene.chemistry.enabled, true);
  assert.equal(scene.run.neutral, false);
  assert.deepEqual(scene.objects, before.objects);
  assert.deepEqual(scene.chemistry.initialPpb, { NO: 40, NO2: 10, O3: 50 });
  h.api.undo();
  assert.equal(Boolean(h.api.getScene().chemistry?.enabled), false);
});

test("chemistry output selection retains the full mechanism and cannot remove the final output", async () => {
  const h = harness();
  h.api.start(await emptyScene());
  await change(h, { chemMode: "1" }, "phstatp", "select-one");
  await change(h, { chemInitial: "NO" }, 12.5);
  await change(h, { chemOutput: "NO2" }, false, "checkbox");
  await change(h, { chemOutput: "O3" }, false, "checkbox");
  assert.deepEqual(h.api.getScene().chemistry.selectedSpecies, ["NO"]);
  assert.deepEqual(Object.keys(h.api.getScene().chemistry.initialPpb), ["NO", "NO2", "O3"]);
  await change(h, { chemOutput: "NO" }, false, "checkbox");
  assert.deepEqual(h.api.getScene().chemistry.selectedSpecies, ["NO"]);
  assert.match(h.doc.querySelector("#toast").textContent, /at least one/i);
  await change(h, { chemMode: "1" }, "passive", "select-one");
  assert.equal(h.api.getScene().chemistry.enabled, false);
  assert.equal(h.api.getScene().chemistry.initialPpb.NO, 12.5);
  await change(h, { chemMode: "1" }, "phstatp", "select-one");
  assert.equal(h.api.getScene().chemistry.initialPpb.NO, 12.5);
});

test("source chemistry flux edits stay independent of the saved passive scalar flux", async () => {
  const scene = await emptyScene();
  scene.chemistry = { enabled: true };
  scene.run.neutral = false;
  scene.objects = [{ id: 1, type: "source", name: "Road", x: 1.5, y: 2.5, x2: 4.5, y2: 2.5, width: 1, flux: 123 }];
  const h = harness();
  h.api.start(scene);
  h.api.select(1);
  h.api.setInspectorPage("edit");
  const inspector = h.doc.querySelector("#inspector").innerHTML;
  assert.match(inspector, /data-chemflux="NO2"/);
  assert.doesNotMatch(inspector, /data-prop="flux"/);
  await change(h, { chemflux: "NO2" }, 2.5);
  assert.equal(h.api.getScene().objects[0].flux, 123);
  assert.equal(h.api.getScene().objects[0].chemistryFlux.NO2, 2.5);
  assert.ok(Array.from(h.api.staticResult().ssws).every((value) => value === 0));
  await h.api.action("save-report");
  const report = JSON.parse(h.savedFiles.at(-1).data);
  assert.equal(report.mode, "chemistry");
  assert.deepEqual(report.species, ["NO", "NO2", "O3"]);
  assert.ok(report.sourceCells > 0);
  const valid = h.api.getScene();
  await change(h, { chemflux: "NO2" }, -1);
  assert.deepEqual(h.api.getScene(), valid);
});

test("drawing a chemistry source uses the three species brush and hides passive pollutant choices", async () => {
  const scene = await emptyScene();
  scene.chemistry = { enabled: true };
  scene.run.neutral = false;
  const h = harness();
  h.api.start(scene);
  h.api.setMode("source");
  const controls = h.doc.querySelector("#brush-settings").innerHTML;
  assert.match(controls, /data-chembrush="O3"/);
  assert.doesNotMatch(controls, /id="species"/);
  await change(h, { chembrush: "NO" }, 1.25);
  await change(h, { chembrush: "NO2" }, 0.5);
  const a = h.api.world(2.5, 3.5), b = h.api.world(6.5, 3.5);
  h.pointer("pointerdown", a);
  h.pointer("pointermove", b);
  h.pointer("pointerup", b);
  const source = h.api.getScene().objects[0];
  assert.equal(source.type, "source");
  assert.deepEqual(source.chemistryFlux, { NO: 1.25, NO2: 0.5, O3: 0 });
  assert.ok(h.api.emissionActive());
});

test("the mechanism selector shows all twelve entries and rejects specialized module presets", async () => {
  const { MECHANISM_CATALOG } = await import("../src/chemistry.mjs");
  const h = harness();
  h.api.start(await emptyScene());
  await h.api.action("chemistry-settings");
  const markup = h.doc.querySelector("#dialog").innerHTML;
  assert.match(markup, /data-chem-mechanism/);
  assert.equal(MECHANISM_CATALOG.length, 12);
  for (const mechanism of MECHANISM_CATALOG) {
    assert.match(markup, new RegExp(`value="${mechanism.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
    if (!mechanism.available) {
      assert.match(markup, new RegExp(`value="${mechanism.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*disabled`));
      const before = h.api.getScene();
      await change(h, { chemMechanism: "1" }, mechanism.id, "select-one");
      assert.deepEqual(h.api.getScene(), before);
    }
  }
});

test("CBM4 exposes searchable prognostic species and nine explicit photolysis rates", async () => {
  const h = harness();
  h.api.start(await emptyScene());
  await change(h, { chemMode: "1" }, "phstatp", "select-one");
  await change(h, { chemMechanism: "1" }, "cbm4", "select-one");
  const config = h.api.getScene().chemistry;
  assert.equal(config.mechanism, "cbm4");
  assert.equal(Object.keys(config.initialPpb).length, 32);
  assert.equal(config.initialPpb.NO, 40);
  assert.equal(config.initialPpb.CO, 0);
  assert.equal(config.photolysisScheme, "custom_constant");
  assert.equal(Object.keys(config.photolysisRates).length, 9);
  assert.ok(Object.values(config.photolysisRates).every((value) => value === null));
  const markup = h.doc.querySelector("#dialog").innerHTML;
  assert.equal((markup.match(/data-chem-j=/g) || []).length, 9);
  assert.doesNotMatch(markup, /data-chem-initial="H2O"/);
  h.docEvents.get("input")({ target: { id: "chemistry-search", value: "h2o2", dataset: {} } });
  const filtered = h.doc.querySelector("#chemistry-species-list").innerHTML;
  assert.match(filtered, /data-chem-initial="H2O2"/);
  assert.doesNotMatch(filtered, /data-chem-initial="NO"/);
  await assert.rejects(h.api.action("save-p3d"), (error) => error.code === "chemistryPhotolysisIncomplete");
  await h.api.action("chemistry-dark");
  assert.ok(Object.values(h.api.getScene().chemistry.photolysisRates).every((value) => value === 0));
  await change(h, { chemJ: "J_NO2" }, 0.006);
  assert.equal(h.api.getScene().chemistry.photolysisRates.J_NO2, 0.006);
  await change(h, { chemJ: "J_NO2" }, "");
  assert.equal(h.api.getScene().chemistry.photolysisRates.J_NO2, null);
  await change(h, { chemJ: "J_NO3O" }, 0.02);
  const beforeSwitch = h.api.getScene();
  await change(h, { chemMechanism: "1" }, "phstatp", "select-one");
  assert.deepEqual(h.api.getScene(), beforeSwitch);
  assert.match(h.doc.querySelector("#dialog").innerHTML, /J_NO3O = 0.02 s⁻¹/);
  await h.api.action("cancel-chemistry-switch");
});

test("changing mechanisms reviews removed nonzero values and restores every unit map with one undo", async () => {
  const scene = await emptyScene();
  scene.run.neutral = false;
  scene.chemistry = { enabled: true, mechanism: "simplep", initialPpb: { RH: 10, NO: 5 }, initialMassUgM3: { PM10: 4 } };
  scene.objects = [{ id: 1, type: "source", name: "Road", x: 1.5, y: 2.5, x2: 4.5, y2: 2.5, width: 1, flux: 123,
    chemistryFlux: { RH: 2, NO: 0.5 }, chemistryMassFlux: { PM10: 3 } }];
  const h = harness();
  h.api.start(scene);
  const before = h.api.getScene();
  await change(h, { chemMechanism: "1" }, "phstatp", "select-one");
  assert.deepEqual(h.api.getScene(), before);
  assert.match(h.doc.querySelector("#dialog").innerHTML, /RH = 10 ppb/);
  await h.api.action("cancel-chemistry-switch");
  assert.deepEqual(h.api.getScene(), before);
  await change(h, { chemMechanism: "1" }, "phstatp", "select-one");
  await h.api.action("confirm-chemistry-switch");
  const next = h.api.getScene();
  assert.equal(next.chemistry.mechanism, "phstatp");
  assert.equal(next.chemistry.initialPpb.NO, 5);
  assert.equal(next.chemistry.initialPpb.RH, undefined);
  assert.equal(next.chemistry.initialMassUgM3.PM10, 4);
  assert.equal(next.objects[0].chemistryMassFlux.PM10, 3);
  assert.equal(next.objects[0].chemistryFlux.NO, 0.5);
  assert.equal(next.objects[0].chemistryFlux.RH, undefined);
  assert.equal(h.api.getHistory(), 1);
  h.api.undo();
  assert.deepEqual(h.api.getScene(), before);
});

test("particle presets use mass initial values and mass source fluxes without gas-unit fields", async () => {
  const scene = await emptyScene();
  scene.run.neutral = false;
  scene.chemistry = { enabled: true, mechanism: "passive", selectedSpecies: ["PM25"], initialMassUgM3: { PM10: 1, PM25: 7 } };
  scene.objects = [{ id: 1, type: "source", name: "Particles", x: 1.5, y: 2.5, x2: 4.5, y2: 2.5, width: 1, flux: 123,
    chemistryMassFlux: { PM25: 2 } }];
  const h = harness();
  h.api.start(scene);
  await h.api.action("chemistry-settings");
  const configMarkup = h.doc.querySelector("#dialog").innerHTML;
  assert.match(configMarkup, /data-chem-mass-initial="PM25"/);
  assert.doesNotMatch(configMarkup, /data-chem-initial=/);
  assert.match(configMarkup, /Transport only; no chemical reactions/);
  await change(h, { chemMassInitial: "PM25" }, 12);
  await h.api.action("close");
  h.api.select(1);
  h.api.setInspectorPage("edit");
  const sourceMarkup = h.doc.querySelector("#inspector").innerHTML;
  assert.match(sourceMarkup, /data-chemmassflux="PM25"/);
  assert.doesNotMatch(sourceMarkup, /data-chemflux=/);
  await change(h, { chemmassflux: "PM25" }, 4.5);
  const result = h.api.getScene();
  assert.equal(result.chemistry.initialMassUgM3.PM25, 12);
  assert.equal(result.objects[0].chemistryMassFlux.PM25, 4.5);
  assert.deepEqual(result.objects[0].chemistryFlux, {});
  assert.equal(result.objects[0].flux, 123);
});
