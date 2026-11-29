// Run after the build: node tests/python-parity.mjs [python executable]
// Requires numpy and scipy in that Python environment.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { blankScene, exampleScene, exportStatic } from "../src/core.mjs";
import { exportPython } from "../src/python-export.mjs";
import { normalizeChemistry, MECHANISM_CATALOG, gasSpecies, massSpecies } from "../src/chemistry.mjs";

const decimal = blankScene();
Object.assign(decimal.domain, { lx: 1, ly: 1, dx: 0.1, dy: 0.1, dz: 0.1, nz: 20 });
decimal.objects = [
  { id: 1, type: "building", x: 0, y: 0, w: 0.1, d: 0.1, base: 0.35, h: 0.55 },
  { id: 2, type: "hedge", x: 0, y: 0, w: 0.1, d: 0.1, base: 0.55, h: 0.75,
    lad: 0.4, profile: [[0.55, 0.4], [0.75, 0.4]] },
];
const campus = JSON.parse(fs.readFileSync(new URL("../examples/showcase_campus.json", import.meta.url), "utf8"));
const chemistryCases = MECHANISM_CATALOG.filter((mechanism) => mechanism.available).map((mechanism) => {
  const scene = blankScene();
  Object.assign(scene.domain, { lx: 4, ly: 4, dx: 1, dy: 1, dz: 1, nz: 8 });
  Object.assign(scene.run, { neutral: false, inflow: false });
  scene.chemistry = normalizeChemistry({ enabled: true, mechanism: mechanism.id });
  const gases = gasSpecies(mechanism.id), particles = massSpecies(mechanism.id);
  gases.forEach((name, index) => { scene.chemistry.initialPpb[name] = 0.5 + index; });
  particles.forEach((name, index) => { scene.chemistry.initialMassUgM3[name] = 12 + index; });
  if (scene.chemistry.photolysisScheme === "custom_constant")
    Object.keys(scene.chemistry.photolysisRates).forEach((name) => { scene.chemistry.photolysisRates[name] = 0; });
  scene.objects = [{ id: 1, type: "source", name: mechanism.id + " source", x: 0, y: 0, x2: 2, y2: 0,
    axis: "x", width: 1, flux: 999,
    chemistryFlux: Object.fromEntries(gases.map((name, index) => [name, index === 0 ? 2 : 0])),
    chemistryMassFlux: Object.fromEntries(particles.map((name, index) => [name, index === 0 ? 0.5 : 0])) }];
  return scene;
});
const cases = [blankScene(), exampleScene(), decimal, campus, ...chemistryCases];
const tempRoot = fs.realpathSync(os.tmpdir());
const temp = fs.mkdtempSync(path.join(tempRoot, "block4palm-parity-"));
try {
  for (const [index, scene] of cases.entries()) {
    fs.writeFileSync(path.join(temp, `direct-${index}.nc`), exportStatic(scene).bytes);
    fs.writeFileSync(path.join(temp, `create-${index}.py`), exportPython(scene));
  }
  const check = `
import copy, os, runpy, sys
import numpy as np
from scipy.io import netcdf_file
root = sys.argv[1]
for i in range(${cases.length}):
    program = runpy.run_path(os.path.join(root, f'create-{i}.py'))
    # Use classic NetCDF so both files have the same storage types.
    program['write_static'].__globals__['Dataset'] = None
    program['write_static'].__globals__['netcdf_file'] = netcdf_file
    program['write_static'](program['SCENE'], os.path.join(root, f'python-{i}.nc'))
    if program['SCENE'].get('chemistry',{}).get('enabled'):
        changed = copy.deepcopy(program['SCENE'])
        changed['chemistry']['mechanism'] = 'smog' if changed['chemistry']['mechanism'] == 'phstatp' else 'phstatp'
        try:
            program['write_static'](changed, os.path.join(root, f'wrong-mechanism-{i}.nc'))
        except ValueError as error:
            assert 'Regenerate' in str(error), (i, 'unexpected metadata guard')
        else:
            raise AssertionError((i, 'changing only the mechanism name was accepted'))
        assert not os.path.exists(os.path.join(root, f'wrong-mechanism-{i}.nc'))
    with netcdf_file(os.path.join(root, f'direct-{i}.nc'), 'r', mmap=False) as a, netcdf_file(os.path.join(root, f'python-{i}.nc'), 'r', mmap=False) as b:
        assert a.dimensions == b.dimensions, (i, 'dimensions')
        assert set(a.variables) == set(b.variables), (i, 'variables')
        assert set(a._attributes) == set(b._attributes), (i, 'attributes')
        for key, value in a._attributes.items():
            if key != 'history':
                assert np.array_equal(value, b._attributes[key]), (i, key, 'attribute')
        for name, expected in a.variables.items():
            actual = b.variables[name]
            assert expected.dimensions == actual.dimensions, (i, name, 'dimensions')
            assert expected.typecode() == actual.typecode(), (i, name, 'type')
            assert set(expected._attributes) == set(actual._attributes), (i, name, 'attributes')
            for key, value in expected._attributes.items():
                assert np.array_equal(value, actual._attributes[key]), (i, name, key, 'attribute')
            assert np.array_equal(expected[:], actual[:]), (i, name, 'values')
print('Python and direct NetCDF exports match in all ${cases.length} cases.')
`;
  fs.writeFileSync(path.join(temp, "check.py"), check);
  const result = spawnSync(process.argv[2] || process.env.BLOCK4PALM_PYTHON || "python", [path.join(temp, "check.py"), temp], { encoding: "utf8" });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(`Python parity check failed (${result.status})`);
} finally {
  if (path.dirname(path.resolve(temp)) !== tempRoot || !path.basename(temp).startsWith("block4palm-parity-"))
    throw Error("Unexpected temporary output directory");
  fs.rmSync(temp, { recursive: true, force: true });
}
