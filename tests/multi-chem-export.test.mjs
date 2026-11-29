import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { blankScene, validateScene } from "../src/core.mjs";
import { MECHANISM_CATALOG, normalizeChemistry, mechanismSpecies, gasSpecies, massSpecies } from "../src/chemistry.mjs";
import { axisSource } from "../src/grid-tools.mjs";
import { exportP3d, parseNamelists } from "../src/p3d.mjs";
import { exportChemistryEmissions, chemistryEmissionPython } from "../src/chem-emissions.mjs";
import { customPhotolysisSource } from "../src/chem-photolysis.mjs";
import { PHOTOLYSIS_TEMPLATE } from "../src/chemistry-assets.mjs";
import { createCaseExport } from "../src/case-export.mjs";
const require = createRequire(import.meta.url);
const { validateCaseExport } = require("../case-files.cjs");

function fixture(id) {
  const scene = blankScene();
  scene.caseName = "mechanism_test";
  Object.assign(scene.domain, { lx: 4, ly: 4, dx: 0.5, dy: 0.5, dz: 0.25, nz: 16 });
  scene.run.neutral = false;
  scene.run.inflow = false;
  scene.chemistry = normalizeChemistry({ enabled: true, mechanism: id });
  if (scene.chemistry.photolysisScheme === "custom_constant")
    scene.chemistry.photolysisRates = Object.fromEntries(MECHANISM_CATALOG.find((m) => m.id === id)
      .photolysisNames.map((name, i) => [name, (i + 1) * 0.001]));
  scene.objects = [{ id: 1, type: "source", name: "Source", flux: 999,
    ...axisSource({ x: 0, y: 0.25 }, { x: 2, y: 0.25 }, scene.domain, 1, "x"),
    chemistryFlux: Object.fromEntries(gasSpecies(id).map((name, i) => [name, i === 0 ? 2 : 0])),
    chemistryMassFlux: Object.fromEntries(massSpecies(id).map((name, i) => [name, i === 0 ? 3 : 0])),
  }];
  return validateScene(scene);
}

test("All eight available mechanisms export their own verified module and matching P3D", () => {
  const available = MECHANISM_CATALOG.filter((m) => m.available);
  assert.equal(MECHANISM_CATALOG.length, 12);
  assert.equal(available.length, 8);
  for (const mechanism of available) {
    const scene = fixture(mechanism.id);
    const bundle = createCaseExport(scene);
    const validated = validateCaseExport(bundle);
    const groups = parseNamelists(exportP3d(scene));
    assert.equal(groups.chemistry_parameters.chem_mechanism, `'${mechanism.id}'`);
    for (const upstream of mechanism.files) {
      const file = validated.files.find((f) => f.name === upstream.name);
      assert.ok(file, `${mechanism.id}/${upstream.name}`);
      const expected = fs.readFileSync(new URL("../" + upstream.path, import.meta.url));
      assert.equal(createHash("sha256").update(file.bytes).digest("hex"),
        createHash("sha256").update(expected).digest("hex"));
    }
    const driver = exportChemistryEmissions(scene);
    assert.equal(driver.speciesInfo.length, mechanism.nvar);
    const variableNames = driver.variables.map((v) => v.name);
    for (const species of mechanism.species.filter((s) => !s.prognostic))
      assert.equal(variableNames.includes("vsrc_" + species.name), false, species.name);
    assert.equal(validated.files.some((f) => f.name === "chem_photolysis_mod.f90"),
      scene.chemistry.photolysisScheme === "custom_constant");
  }
});

test("Mixed gas and PM inputs preserve separate molar and mass dimensions", () => {
  const scene = fixture("simplep");
  scene.chemistry.initialMassUgM3.PM10 = 12;
  const groups = parseNamelists(exportP3d(scene));
  const names = groups.chemistry_parameters.cs_name.split(",").map((s) => s.trim().slice(1, -1));
  const concentrations = groups.chemistry_parameters.cs_surface.split(",").map(Number);
  assert.ok(Math.abs(concentrations[names.indexOf("PM10")] - 12e-9) < 1e-22);
  const driver = exportChemistryEmissions(scene);
  const pm = driver.variables.find((v) => v.name === "vsrc_PM10");
  const gas = driver.variables.find((v) => v.name === "vsrc_" + gasSpecies("simplep")[0]);
  assert.equal(pm.attrs[0].value, "kg m-3 s-1");
  assert.equal(gas.attrs[0].value, "mol m-3 s-1");
  assert.ok(Math.abs(pm.data[0] - 3e-9 / 0.25) < 1e-15);
  assert.ok(Math.abs(gas.data[0] - 2e-6 / 0.25) < 1e-12);
  assert.match(chemistryEmissionPython(scene), /kg m-3 s-1/);
});

test("Custom CBM4 J values replace only the constant subroutine and require explicit completion", () => {
  const scene = fixture("cbm4");
  const output = customPhotolysisSource(scene.chemistry);
  assert.ok(output);
  const boundary = /^\s*SUBROUTINE photolysis_constant\s*$[\s\S]*?^\s*END SUBROUTINE photolysis_constant\s*$/m;
  assert.equal(PHOTOLYSIS_TEMPLATE.replace(boundary, ""), output.replace(boundary, ""));
  const subroutine = output.match(boundary)[0];
  assert.equal(subroutine.includes("* cosz"), false);
  assert.equal((subroutine.match(/CASE \( '/g) || []).length, 9);
  for (const name of MECHANISM_CATALOG.find((m) => m.id === "cbm4").photolysisNames)
    assert.ok(subroutine.includes(`CASE ( '${name}' )`));
  scene.chemistry.photolysisRates.J_NO3O = null;
  assert.throws(() => createCaseExport(scene), { code: "chemistryPhotolysisIncomplete" });
});

test("Specialized mechanisms are listed with limits instead of exported as incomplete cases", () => {
  for (const mechanism of MECHANISM_CATALOG.filter((m) => !m.available))
    assert.throws(() => normalizeChemistry({ enabled: true, mechanism: mechanism.id }));
  const passive = fixture("passive");
  assert.deepEqual(mechanismSpecies("passive").map((s) => s.kind), ["particle", "particle"]);
  assert.equal(MECHANISM_CATALOG.find((m) => m.id === "passive").activeReactionCount, 0);
  assert.equal(exportChemistryEmissions(passive).variables.some((v) => v.name === "vsrc_PM25"), true);
});
