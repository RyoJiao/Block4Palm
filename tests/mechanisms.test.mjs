import test from "node:test";
import assert from "node:assert/strict";
import { blankScene, validateScene } from "../src/core.mjs";
import { normalizeChemistry, normalizeChemistryFlux, normalizeMassFlux, getMechanism,
  mechanismSpecies, gasSpecies, massSpecies, switchChemistryMechanism, chemistryParameters,
  validatePhotolysisRates, MECHANISM_CATALOG } from "../src/chemistry.mjs";
import { exportP3d, importP3d, parseNamelists } from "../src/p3d.mjs";
import { workbenchMetrics, prepareWorkbench, metricCsv } from "../src/workbench.mjs";
import { inspectCell } from "../src/inspection.mjs";

function configured(mechanism, additions = {}) {
  const scene = blankScene();
  Object.assign(scene.domain, { lx: 4, ly: 4, dx: 1, dy: 1, dz: 1, nz: 8 });
  Object.assign(scene.run, { neutral: false, inflow: false });
  scene.chemistry = normalizeChemistry({ enabled: true, mechanism, ...additions });
  return scene;
}
function dark(chemistry) {
  return { ...chemistry, photolysisRates: Object.fromEntries(getMechanism(chemistry).photolysisNames.map((name) => [name, 0])) };
}

test("catalog exposes eight ordinary mechanisms and excludes fixed species and specialized modules", () => {
  assert.deepEqual(MECHANISM_CATALOG.filter((entry) => entry.available).map((entry) => entry.id).sort(),
    ["cbm4", "passive", "passive1", "phstat", "phstatp", "simple", "simplep", "smog"].sort());
  for (const mechanism of MECHANISM_CATALOG) {
    assert.equal(mechanismSpecies(mechanism.id).length, mechanism.nvar);
    if (!mechanism.available) assert.throws(() => normalizeChemistry({ mechanism: mechanism.id }));
  }
  assert.ok(gasSpecies("smog").includes("CO"));
  assert.ok(!gasSpecies("smog").includes("CO2"), "fixed CO2 cannot be initialized as a transported variable");
  assert.ok(!gasSpecies("cbm4").includes("H2O"));
  assert.throws(() => normalizeChemistry({ mechanism: "smog", selectedSpecies: ["H2O"] }));
});

test("legacy PHSTATP data preserves gas values and adds a separate zero particle configuration", () => {
  const chemistry = normalizeChemistry({ enabled: true, mechanism: "phstatp", selectedSpecies: ["O3"],
    initialPpb: { NO: 40, NO2: 10, O3: 50 }, gasphaseOn: true, photolysisScheme: "constant" });
  assert.deepEqual(chemistry.initialPpb, { NO: 40, NO2: 10, O3: 50 });
  assert.deepEqual(chemistry.initialMassUgM3, { PM10: 0 });
  assert.deepEqual(normalizeMassFlux(undefined, "phstatp"), { PM10: 0 });
  assert.throws(() => normalizeChemistryFlux({ PM10: 1 }, "phstatp"));
  assert.throws(() => normalizeMassFlux({ NO: 1 }, "phstatp"));
  const large = chemistryParameters({ ...chemistry, initialPpb: { NO: 1e24, NO2: 10, O3: 50 } });
  assert.ok(!/e[+-]?\d+\.0/.test(large.cs_surface), "scientific notation remains a valid Fortran real literal");
});

test("particle initials and source statistics use mass units and never gas mixing-ratio units", () => {
  const scene = configured("passive", { initialMassUgM3: { PM10: 12, PM25: 7 }, selectedSpecies: ["PM25"] });
  scene.objects = [{ id: 1, type: "source", name: "Particles", x: 0, y: 0, x2: 2, y2: 0,
    width: 1, axis: "x", flux: 1234, chemistryMassFlux: { PM10: 0.2, PM25: 0.4 } }];
  const valid = validateScene(scene), params = parseNamelists(exportP3d(valid)).chemistry_parameters;
  const values = params.cs_surface.split(",").map(Number);
  assert.ok(Math.abs(values[0] - 12e-9) < 1e-22);
  assert.ok(Math.abs(values[1] - 7e-9) < 1e-22);
  assert.equal(params.cs_name, "'PM10', 'PM25'");
  const metrics = workbenchMetrics(prepareWorkbench(valid));
  assert.deepEqual(metrics.chemistry_source_flux, {});
  assert.ok(Math.abs(metrics.chemistry_source_mass_flux.PM10 - 0.6) < 1e-12);
  assert.ok(Math.abs(metrics.chemistry_source_mass_flux.PM25 - 1.2) < 1e-12);
  assert.equal(metrics.chemistry_source_mass_units, "µg s-1");
  assert.match(metricCsv(metrics), /chemistry_source_mass_PM25/);
  const cell = inspectCell(valid, { x: 0.5, y: 0.5, z: 0 }, true);
  assert.deepEqual(cell.exported.chemistry_flux_umol_m2_s, {});
  assert.deepEqual(cell.exported.chemistry_mass_flux_ug_m2_s, { PM10: 0.2, PM25: 0.4 });
});

test("CBM4 remains editable with missing J values but export requires every actual photolysis name", () => {
  const chemistry = normalizeChemistry({ enabled: true, mechanism: "cbm4" });
  assert.equal(chemistry.photolysisScheme, "custom_constant");
  assert.equal(Object.keys(chemistry.photolysisRates).length, 9);
  assert.ok(Object.values(chemistry.photolysisRates).every((rate) => rate === null));
  assert.throws(() => validatePhotolysisRates(chemistry), (error) =>
    error.code === "chemistryPhotolysisIncomplete" && error.message.includes("J_HCHO_A"));
  assert.throws(() => chemistryParameters(chemistry));
  const filled = dark(chemistry);
  assert.equal(Object.keys(validatePhotolysisRates(filled)).length, 9);
  const parameters = chemistryParameters(filled);
  assert.equal(parameters.photolysis_scheme, "'constant'");
  assert.equal(parameters.chem_mechanism, "'cbm4'");
  assert.ok(!Object.keys(parameters).some((name) => name.startsWith("J_")), "J values belong to the generated source, not invented namelist fields");
  assert.throws(() => normalizeChemistry({ mechanism: "cbm4", photolysisScheme: "constant" }));
  assert.throws(() => normalizeChemistry({ mechanism: "cbm4", photolysisRates: { J_NOT_REAL: 0 } }));
});

test("ordinary mechanism P3D round-trips variable species and actual photolysis outputs", () => {
  for (const mechanism of MECHANISM_CATALOG.filter((entry) => entry.available)) {
    const scene = configured(mechanism.id);
    if (scene.chemistry.photolysisScheme === "custom_constant") scene.chemistry = dark(scene.chemistry);
    const valid = validateScene(scene), p3d = exportP3d(valid), groups = parseNamelists(p3d);
    assert.equal(groups.chemistry_parameters.chem_mechanism, `'${mechanism.id}'`);
    assert.equal(groups.chemistry_parameters.cs_name.split(",").length, mechanism.nvar);
    for (const name of mechanism.photolysisNames) assert.ok(groups.runtime_parameters.data_output.includes(`'kc_${name}'`));
    assert.deepEqual(importP3d(valid, p3d).chemistry, valid.chemistry);
  }
});

test("custom photolysis cannot be reconstructed from P3D without the matching project rates", () => {
  for (const id of ["cbm4", "phstatp"]) {
    const scene = configured(id, { photolysisScheme: "custom_constant" });
    scene.chemistry = dark(scene.chemistry);
    const text = exportP3d(scene);
    assert.match(text, /Block4Palm-custom-photolysis/);
    assert.throws(() => importP3d(blankScene(), text), { code: "chemistryPhotolysisSourceRequired" });
    assert.deepEqual(importP3d(scene, text).chemistry.photolysisRates, scene.chemistry.photolysisRates);
  }
});

test("mechanism switching preserves shared typed concentrations and supplies new species as zero", () => {
  const original = normalizeChemistry({ enabled: true, mechanism: "smog", initialPpb: { CO: 120, NO: 7, O3: 41 }, selectedSpecies: ["CO"] });
  const cbm4 = switchChemistryMechanism(original, "cbm4");
  assert.equal(cbm4.initialPpb.CO, 120);
  assert.equal(cbm4.initialPpb.NO, 7);
  assert.equal(cbm4.initialPpb.O3, 41);
  assert.equal(cbm4.initialPpb.TOL, 0);
  assert.deepEqual(cbm4.selectedSpecies, ["CO"]);
  assert.equal(cbm4.photolysisScheme, "custom_constant");
  assert.throws(() => switchChemistryMechanism(original, "salsagas"));
});
