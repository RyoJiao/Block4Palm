import test from "node:test";
import assert from "node:assert/strict";
import { blankScene, clone, validateScene, exportStatic } from "../src/core.mjs";
import { exportP3d, importP3d, parseNamelists } from "../src/p3d.mjs";
import { CHEMISTRY_SPECIES, normalizeChemistry, normalizeChemistryFlux, hasChemistryEmissions } from "../src/chemistry.mjs";
import { inspectCell, objectMetrics } from "../src/inspection.mjs";
import { prepareWorkbench, workbenchMetrics, metricCsv } from "../src/workbench.mjs";
import { exportChemistryEmissions } from "../src/chem-emissions.mjs";

function chemistryScene(emissions = false) {
  const scene = blankScene();
  Object.assign(scene.domain, { lx: 4, ly: 4, dx: 1, dy: 1, dz: 1, nz: 8 });
  Object.assign(scene.run, { neutral: false, inflow: false });
  scene.chemistry = normalizeChemistry({ enabled: true, selectedSpecies: ["NO2", "O3"] });
  scene.objects = [{ id: 1, type: "source", name: "Road", x: 0, y: 0, x2: 2, y2: 0,
    axis: "x", width: 1, flux: 11.456,
    chemistryFlux: { NO: emissions ? 2 : 0, NO2: emissions ? 0.5 : 0, O3: 0 } }];
  return validateScene(scene);
}

test("chemistry settings preserve a complete mechanism and reject unsupported chemistry values", () => {
  const defaults = normalizeChemistry();
  assert.equal(defaults.enabled, false);
  assert.deepEqual(defaults.selectedSpecies, CHEMISTRY_SPECIES);
  const saved = normalizeChemistry({ ...defaults, enabled: true, selectedSpecies: ["O3"],
    initialPpb: { NO: 0, NO2: 12, O3: 45 } });
  assert.deepEqual(normalizeChemistry({ ...saved, enabled: false }).initialPpb, saved.initialPpb);
  for (const invalid of [
    { enabled: "true" }, { mechanism: "unknown" }, { photolysisScheme: "simple" },
    { selectedSpecies: [] }, { selectedSpecies: ["CO"] }, { selectedSpecies: ["NO", "NO"] },
    { initialPpb: { NO: 1, NO2: 1, O3: -1 } }, { initialMassUgM3: { PM25: 1 } },
    { initialPpb: { NO: 1, NO2: NaN, O3: 1 } }, { surfaceFlux: {} },
  ]) assert.throws(() => normalizeChemistry(invalid));
  for (const invalid of [{ CO: 1 }, { NO: null }, { NO: -1 }, { NO: Infinity }, []])
    assert.throws(() => normalizeChemistryFlux(invalid));
  assert.deepEqual(normalizeChemistryFlux({ NO: 0.25 }), { NO: 0.25, NO2: 0, O3: 0 });
});

test("chemical P3D maps ppb to ppm, retains all mechanism species and disables passive output", () => {
  const scene = chemistryScene(), before = clone(scene);
  const groups = parseNamelists(exportP3d(scene));
  const parameters = groups.chemistry_parameters;
  assert.equal(parameters.chem_mechanism, "'phstatp'");
  assert.equal(parameters.cs_name, "'NO', 'NO2', 'O3', 'PM10'");
  assert.equal(parameters.cs_surface, "0.04, 0.01, 0.05, 0.0");
  assert.equal(parameters.photolysis_scheme, "'constant'");
  assert.equal(parameters.chem_gasphase_on, ".T.");
  assert.equal(parameters.emis_generic, ".F.");
  assert.equal(parameters.emissions_anthropogenic, ".F.");
  assert.equal(groups.initialization_parameters.passive_scalar, ".F.");
  assert.equal(groups.initialization_parameters.latitude, String(scene.domain.origin_lat));
  assert.match(groups.runtime_parameters.data_output, /'kc_NO2'/);
  assert.match(groups.runtime_parameters.data_output, /'kc_O3'/);
  assert.match(groups.runtime_parameters.data_output, /'kc_J_NO2'/);
  assert.doesNotMatch(groups.runtime_parameters.data_output, /'s'|'ws_product'|'kc_NO'/);
  assert.equal(groups.initialization_parameters.surface_scalarflux, undefined);
  assert.deepEqual(scene, before);
});

test("chemistry source values stay separate from passive flux and activate the generic driver", () => {
  const scene = chemistryScene(true), before = clone(scene), nc = exportStatic(scene);
  assert.equal(hasChemistryEmissions(scene), true);
  assert.ok(nc.ssws.every((value) => value === 0));
  assert.equal(scene.objects[0].flux, 11.456);
  assert.deepEqual(scene.objects[0].chemistryFlux, { NO: 2, NO2: 0.5, O3: 0 });
  const params = parseNamelists(exportP3d(scene)).chemistry_parameters;
  assert.equal(params.emis_generic, ".T.");
  assert.equal(params.emis_generic_lod, undefined, "PALM 25.04 has no emis_generic_lod namelist parameter");
  assert.deepEqual(scene, before);
  const ozoneOutput = validateScene({ ...scene, chemistry: { ...scene.chemistry, selectedSpecies: ["O3"] } });
  const driver = exportChemistryEmissions(ozoneOutput);
  assert.ok(driver.variables.find((variable) => variable.name === "vsrc_NO").data.some((value) => value > 0));
  assert.equal(driver.variables.filter((variable) => /^vsrc_(NO|NO2|O3)$/.test(variable.name)).length, 3);
  assert.equal(parseNamelists(exportP3d(ozoneOutput)).chemistry_parameters.cs_name, "'NO', 'NO2', 'O3', 'PM10'");
  const passive = validateScene({ ...scene, chemistry: { ...scene.chemistry, enabled: false } });
  assert.ok(exportStatic(passive).ssws.some((value) => value > 0));
  assert.equal(parseNamelists(exportP3d(passive)).chemistry_parameters, undefined);
  assert.deepEqual(passive.objects[0].chemistryFlux, scene.objects[0].chemistryFlux);
});

test("supported chemistry P3D round-trips and passive imports turn chemistry off without losing its settings", () => {
  for (const emission of [false, true]) {
    const original = chemistryScene(emission);
    const imported = importP3d(original, exportP3d(original));
    assert.deepEqual(imported.chemistry, original.chemistry);
    assert.deepEqual(imported.objects, original.objects);
    assert.equal(exportP3d(imported), exportP3d(original));
  }
  const initial = chemistryScene();
  const passive = blankScene();
  const imported = importP3d(initial, exportP3d(passive));
  assert.equal(imported.chemistry.enabled, false);
  assert.deepEqual(imported.chemistry.initialPpb, initial.chemistry.initialPpb);
  assert.equal(imported.run.neutral, true);
});

test("chemical P3D import rejects unsupported mechanisms, active deposition and missing emission arrays", () => {
  const scene = chemistryScene(), p3d = exportP3d(scene);
  for (const invalid of [
    p3d.replace("chem_mechanism = 'phstatp'", "chem_mechanism = 'cbm4'"),
    p3d.replace("photolysis_scheme = 'constant'", "photolysis_scheme = 'simple'"),
    p3d.replace("deposition_dry = .F.", "deposition_dry = .T."),
    p3d.replace("cs_surface = 0.04, 0.01, 0.05, 0.0", "cs_surface = 0.04, 0.01, 0.05, -1.0"),
    p3d.replace("passive_scalar = .F.", "passive_scalar = .T."),
    p3d.replace("rcntrl(3) = 0.1", "rcntrl(3) = 2.0"),
    p3d.replace("photolysis_scheme = 'constant',", ""),
    p3d.replace("bc_cs_b = 'neumann',", ""),
    p3d.replace("chem_mechanism = 'phstatp',", "chem_mechanism = 'phstatp',\n    cs_profile(1,:) = 0.0,"),
  ]) assert.throws(() => importP3d(scene, invalid));
  assert.throws(() => importP3d(scene, exportP3d(chemistryScene(true))), { code: "chemistryDriverRequired" });
  assert.throws(() => exportP3d({ ...scene, p3dExtra: "&chemistry_parameters deposition_dry=.T. /" }));
  assert.throws(() => validateScene({ ...scene, run: { ...scene.run, neutral: true } }), { code: "chemistryNeutral" });
});

test("chemical source inspection and metrics integrate each species with explicit chemistry units", () => {
  const scene = chemistryScene(true);
  const metrics = workbenchMetrics(prepareWorkbench(scene));
  assert.equal(metrics.source_area_m2, 3);
  assert.equal(metrics.integrated_source_flux, 0);
  assert.match(metrics.integrated_source_units, /passive scalar disabled/);
  assert.deepEqual(metrics.chemistry_source_flux, { NO: 6, NO2: 1.5, O3: 0 });
  assert.equal(metrics.chemistry_source_units, "µmol s-1");
  assert.match(metricCsv(metrics), /"chemistry_source_NO","6","µmol s-1"/);
  const cell = inspectCell(scene, { x: 0.5, y: 0.5, z: 0 }, true);
  assert.equal(cell.exported.ssws, 0);
  assert.deepEqual(cell.exported.chemistry_flux_umol_m2_s, { NO: 2, NO2: 0.5, O3: 0 });
  assert.equal(cell.exported.chemistry_emission_level_k, 1);
  const object = objectMetrics(scene.objects[0], scene);
  assert.equal(object.find((value) => value.unit === "µmol NO s⁻¹").value, 6);
  assert.equal(object.find((value) => value.unit === "µmol NO2 s⁻¹").value, 1.5);
  assert.ok(object.every((value) => value.unit !== "ppm m³ s⁻¹"));
});

test("chemical date strings normalize whole-hour offsets and reject unsupported or invalid dates", () => {
  const scene = chemistryScene();
  for (const value of ["2026-06-18 06:30:00 +08:00", "2026-06-18 06:30:00 +0800"])
    assert.equal(parseNamelists(exportP3d({ ...scene, domain: { ...scene.domain, origin_time: value } }))
      .initialization_parameters.origin_date_time, "'2026-06-18 06:30:00 +08'");
  for (const value of ["2026-06-18 06:30:00 +05:30", "2026-02-30 06:30:00 +00"])
    assert.throws(() => exportP3d({ ...scene, domain: { ...scene.domain, origin_time: value } }),
      { code: "chemistryTimestampUnsupported" });
});
