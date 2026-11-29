// Independent reader and generated-Python parity for every available mechanism.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { blankScene, validateScene } from "../src/core.mjs";
import { MECHANISM_CATALOG, normalizeChemistry, gasSpecies, massSpecies } from "../src/chemistry.mjs";
import { axisSource } from "../src/grid-tools.mjs";
import { exportChemistryEmissions, chemistryEmissionPython } from "../src/chem-emissions.mjs";
const directory = fs.mkdtempSync(path.join(os.tmpdir(), "block4palm-chemistry-"));
const cases = [];
try {
  for (const mechanism of MECHANISM_CATALOG.filter((m) => m.available)) {
    const scene = blankScene();
    scene.caseName = "chemical_" + mechanism.id;
    Object.assign(scene.domain, { lx: 4, ly: 4, dx: 0.5, dy: 0.5, dz: 0.25, nz: 16,
      origin_time: "2026-11-26 07:15:00 +08" });
    scene.run.neutral = false;
    scene.chemistry = normalizeChemistry({ enabled: true, mechanism: mechanism.id });
    if (scene.chemistry.photolysisScheme === "custom_constant")
      scene.chemistry.photolysisRates = Object.fromEntries(mechanism.photolysisNames.map((name) => [name, 0]));
    scene.objects = [{ id: 1, type: "source", name: "Emission test", flux: 999,
      ...axisSource({ x: 0, y: 0.25 }, { x: 2, y: 0.25 }, scene.domain, 1, "x"),
      chemistryFlux: Object.fromEntries(gasSpecies(mechanism.id).map((name, i) => [name, i === 0 ? 2 : 0])),
      chemistryMassFlux: Object.fromEntries(massSpecies(mechanism.id).map((name, i) => [name, i === 0 ? 3 : 0])),
    }];
    const valid = validateScene(scene);
    const driver = exportChemistryEmissions(valid);
    fs.writeFileSync(path.join(directory, scene.caseName + ".nc"), driver.bytes);
    fs.writeFileSync(path.join(directory, "create_" + scene.caseName + "_emissions.py"), chemistryEmissionPython(valid));
    cases.push({ prefix: scene.caseName, species: driver.speciesInfo });
  }
  fs.writeFileSync(path.join(directory, "cases.json"), JSON.stringify(cases));
  fs.writeFileSync(path.join(directory, "check.py"), `
import json, os, runpy, sys
import numpy as np
from scipy.io import netcdf_file
root = sys.argv[1]
cases = json.load(open(os.path.join(root,'cases.json')))
for case in cases:
    prefix = case['prefix']
    runpy.run_path(os.path.join(root,'create_'+prefix+'_emissions.py'))
    with netcdf_file(os.path.join(root,prefix+'.nc'),'r',mmap=False) as a, netcdf_file(os.path.join(root,prefix+'_emis_generic'),'r',mmap=False) as b:
        assert a.dimensions == b.dimensions, prefix
        assert a.dimensions['ntime'] is None
        assert a.dimensions['field_length'] == 64 and a.dimensions['time_field_length'] == 23
        assert int(a.lod) == int(b.lod) == 2
        assert set(a.variables) == set(b.variables)
        assert a.variables['timestamp'][:].tobytes().decode('ascii') == '2026-11-25 23:15:00 +00'
        names = [row.tobytes().decode('ascii').strip() for row in a.variables['species'][:]]
        assert names == [s['name'] for s in case['species']]
        assert np.all(a.variables['vsrc_k'][:] == 1)
        for name in a.variables:
            actual, expected = a.variables[name], b.variables[name]
            assert actual.typecode() == expected.typecode(), (prefix,name)
            assert actual.dimensions == expected.dimensions, (prefix,name)
            assert np.array_equal(actual[:],expected[:]), (prefix,name)
        for kind, units, total_expected in [('gas',b'mol m-3 s-1',2.5e-6),('particle',b'kg m-3 s-1',3.75e-9)]:
            group = [s for s in case['species'] if s['kind'] == kind]
            for i,species in enumerate(group):
                variable = a.variables['vsrc_'+species['name']]
                assert variable.units == units
                total = float(variable[:].astype('f8').sum()) * 0.5 * 0.5 * 0.25
                assert abs(total-(total_expected if i==0 else 0)) < max(total_expected*1e-7,1e-18)
print('All',len(cases),'mechanisms: Python/NetCDF schema, UTC time, species, units and gas/particle conservation verified.')
`);
  const result = spawnSync(process.argv[2] || process.env.BLOCK4PALM_PYTHON || "python",
    [path.join(directory, "check.py"), directory], { encoding: "utf8" });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error("Multi-mechanism Python/NetCDF verification failed");
} finally {
  if (path.dirname(directory) !== path.resolve(os.tmpdir()) || !path.basename(directory).startsWith("block4palm-chemistry-"))
    throw Error("Invalid test output directory");
  fs.rmSync(directory, { recursive: true, force: true });
}
