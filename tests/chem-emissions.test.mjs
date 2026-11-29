import test from "node:test";
import assert from "node:assert/strict";
import { blankScene, validateScene, exportStatic } from "../src/core.mjs";
import { DEFAULT_CHEMISTRY } from "../src/chemistry.mjs";
import { exportChemistryEmissions, chemistryEmissionPython } from "../src/chem-emissions.mjs";
import { axisSource } from "../src/grid-tools.mjs";
import { createCaseExport } from "../src/case-export.mjs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { validateCaseExport } = require("../case-files.cjs");

export function chemicalFixture() {
  const scene = blankScene();
  scene.caseName = "chemical_source";
  Object.assign(scene.domain, { lx: 4, ly: 4, dx: 0.5, dy: 0.5, dz: 0.25, nz: 16 });
  scene.run.neutral = false;
  scene.run.inflow = false;
  scene.chemistry = { ...DEFAULT_CHEMISTRY, enabled: true };
  scene.objects = [{ id: 1, type: "source", name: "NOx source", flux: 999,
    ...axisSource({ x: 0, y: 0.25 }, { x: 2, y: 0.25 }, scene.domain, 1, "x"),
    chemistryFlux: { NO: 2, NO2: 0.5, O3: 0 } }];
  return validateScene(scene);
}

test("Chemical ground flux maps to PALM generic LOD 2 with conserved molar emission", () => {
  const scene = chemicalFixture();
  const driver = exportChemistryEmissions(scene);
  const byName = Object.fromEntries(driver.variables.map((variable) => [variable.name, variable]));
  assert.equal(driver.sourceCells, 5);
  assert.equal(new DataView(driver.bytes.buffer).getInt32(4), 1, "one unlimited record");
  assert.equal(byName.species.data.length, 4 * 64);
  assert.equal(new TextDecoder().decode(byName.timestamp.data), "2019-03-06 10:00:00 +00");
  assert.deepEqual(Array.from(byName.vsrc_i.data), [0, 1, 2, 3, 4]);
  assert.deepEqual(Array.from(byName.vsrc_k.data), [1, 1, 1, 1, 1]);
  const emittedMolPerSecond = Array.from(byName.vsrc_NO.data)
    .reduce((sum, value) => sum + value * scene.domain.dx * scene.domain.dy * scene.domain.dz, 0);
  assert.ok(Math.abs(emittedMolPerSecond - 2.5e-6) < 1e-12);
  assert.equal(Array.from(byName.vsrc_O3.data).every((value) => value === 0), true);
  assert.equal(Array.from(exportStatic(scene).ssws).every((value) => value === 0), true);
  assert.match(chemistryEmissionPython(scene), /nc.lod = np.int32\(2\)/);
});

test("Emission timestamps preserve the physical origin time in UTC and reject fractional zones", () => {
  const scene = chemicalFixture();
  scene.domain.origin_time = "2026-11-26 07:15:00 +08:00";
  const driver = exportChemistryEmissions(scene);
  assert.equal(new TextDecoder().decode(driver.variables[0].data), "2026-11-25 23:15:00 +00");
  scene.domain.origin_time = "2026-11-26 07:15:00 +08:30";
  assert.throws(() => exportChemistryEmissions(scene), { code: "chemistryTimestampUnsupported" });
});

test("Chemical bundles include matched code, licenses and the independent multi-species driver", () => {
  const payload = createCaseExport(chemicalFixture());
  const checked = validateCaseExport(payload);
  assert.equal(checked.files.length, 15);
  const names = checked.files.map((file) => file.name);
  for (const name of ["chem_gasphase_mod.f90", "phstatp.eqn", "PALM_CHEMISTRY_LICENSE.txt",
    "chemical_source_emis_generic", "create_chemical_source_emissions.py"])
    assert.ok(names.includes(name), name);
  const bad = createCaseExport(chemicalFixture());
  bad.files = bad.files.filter((file) => file.name !== "chem_gasphase_mod.f90");
  assert.throws(() => validateCaseExport(bad));
  const noEmission = chemicalFixture();
  noEmission.objects[0].chemistryFlux = { NO: 0, NO2: 0, O3: 0 };
  assert.equal(exportChemistryEmissions(noEmission), null);
  assert.equal(validateCaseExport(createCaseExport(noEmission)).files.length, 13);
});

test("Unrepresentable chemical flux fails before writing a non-finite NetCDF value", () => {
  const scene = chemicalFixture();
  scene.objects[0].chemistryFlux.NO = 1e308;
  assert.throws(() => exportChemistryEmissions(scene), { code: "chemistryFluxInvalid" });
});
