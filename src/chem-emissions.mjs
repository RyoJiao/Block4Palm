import { validateScene, fail } from "./core.mjs";
import { mechanismSpecies, hasChemistryEmissions, chemistryOriginTime } from "./chemistry.mjs";
import { sourceCells } from "./grid-tools.mjs";
import { encodeNetCDF, textAttr, numAttr } from "./netcdf.mjs";
import { APP_VERSION } from "./version.mjs";

// Constant ground flux distributed through the first fluid cell in each source column.
export function exportChemistryEmissions(raw) {
  const scene = validateScene(raw);
  if (!scene.chemistry.enabled || !hasChemistryEmissions(scene)) return null;
  const speciesInfo = mechanismSpecies(scene.chemistry.mechanism);
  const names = speciesInfo.map((species) => species.name);
  const cells = new Map();
  for (const object of scene.objects) {
    if (object.type !== "source") continue;
    for (const { i, j } of sourceCells(object, scene.domain)) {
      const key = `${j}:${i}`;
      if (!cells.has(key)) cells.set(key, { i, j, flux: Object.fromEntries(names.map((name) => [name, 0])) });
      for (const species of speciesInfo)
        cells.get(key).flux[species.name] += (species.kind === "particle"
          ? object.chemistryMassFlux?.[species.name] : object.chemistryFlux?.[species.name]) || 0;
    }
  }
  const locations = [...cells.values()].filter((cell) =>
    names.some((name) => cell.flux[name] > 0));
  if (!locations.length) throw Error("Chemistry emissions have no occupied grid cells");
  const localTime = chemistryOriginTime(scene.domain.origin_time);
  const utcTime = new Date(Date.parse(localTime.slice(0, 19).replace(" ", "T") + "Z") -
    Number(localTime.slice(20)) * 3600000).toISOString().slice(0, 19).replace("T", " ") + " +00";
  const strings = (values, length = 64) => {
    const result = new Uint8Array(values.length * length).fill(32);
    values.forEach((value, index) => {
      const bytes = new TextEncoder().encode(value);
      if (bytes.length > length) throw Error("Emission string exceeds its field length");
      result.set(bytes, index * length);
    });
    return result;
  };
  const dimensions = [
    { name: "ntime", size: 1 }, { name: "field_length", size: 64 }, { name: "time_field_length", size: 23 },
    { name: "nspecies", size: names.length }, { name: "nvsrc", size: locations.length },
  ];
  const variables = [
    { name: "timestamp", type: 2, dims: ["ntime", "time_field_length"], data: strings([utcTime], 23) },
    { name: "species", type: 2, dims: ["nspecies", "field_length"], data: strings(names) },
    { name: "vsrc_i", type: 4, dims: ["nvsrc"], data: Int32Array.from(locations, (cell) => cell.i) },
    { name: "vsrc_j", type: 4, dims: ["nvsrc"], data: Int32Array.from(locations, (cell) => cell.j) },
    { name: "vsrc_k", type: 4, dims: ["nvsrc"], data: Int32Array.from(locations, () => 1) },
    ...speciesInfo.map((species) => ({
      name: `vsrc_${species.name}`, type: 5, dims: ["ntime", "nvsrc"],
      data: Float32Array.from(locations, (cell) => cell.flux[species.name] *
        (species.kind === "particle" ? 1e-9 : 1e-6) / scene.domain.dz),
      attrs: [textAttr("units", species.kind === "particle" ? "kg m-3 s-1" : "mol m-3 s-1")],
    })),
  ];
  if (variables.some((variable) => variable.type === 5 &&
      Array.from(variable.data).some((value) => !Number.isFinite(value))))
    fail("chemistryFluxInvalid", "Emission is outside NetCDF float range");
  const bytes = encodeNetCDF(dimensions, [
    numAttr("lod", 4, 2),
    textAttr("title", "PALM generic chemical emissions LOD 2"),
    textAttr("source", `Block4Palm ${APP_VERSION}`),
    textAttr("emission_input_units", "Gas: micromol m-2 s-1; particles: microgram m-2 s-1; distributed through dz"),
    textAttr("temporal_profile", "Constant from origin_date_time; one unlimited record"),
  ], variables, { unlimitedDimension: "ntime" });
  return { bytes, variables, dimensions, sourceCells: locations.length, speciesInfo };
}

export function chemistryEmissionPython(raw) {
  const scene = validateScene(raw);
  const generated = exportChemistryEmissions(scene);
  if (!generated) return null;
  const rows = Object.fromEntries(generated.variables.map((variable) => [variable.name,
    variable.type === 2 ? new TextDecoder().decode(variable.data) : Array.from(variable.data)]));
  return `#!/usr/bin/env python3
# Block4Palm ${APP_VERSION}; PALM 25.04 generic chemical emissions, LOD 2.
# Gas input: micromol m-2 s-1; particle input: microgram m-2 s-1; converted through dz.
import json
from pathlib import Path
import numpy as np
from scipy.io import netcdf_file
DATA = json.loads(${JSON.stringify(JSON.stringify(rows))})
TARGET = Path(__file__).with_name(${JSON.stringify(scene.caseName + "_emis_generic")})
with netcdf_file(TARGET, 'w', version=1) as nc:
    nc.createDimension('ntime', None)
    nc.createDimension('field_length', 64)
    nc.createDimension('time_field_length', 23)
    nc.createDimension('nspecies', ${generated.speciesInfo.length})
    nc.createDimension('nvsrc', ${generated.sourceCells})
    nc.lod = np.int32(2)
    for name, dims, width in [('species', ('nspecies','field_length'), 64), ('timestamp', ('ntime','time_field_length'), 23)]:
        value = nc.createVariable(name, 'c', dims)
        value[:] = np.frombuffer(DATA[name].encode('ascii'), dtype='S1').reshape((-1,width))
    for name in ['vsrc_i','vsrc_j','vsrc_k']:
        nc.createVariable(name, 'i', ('nvsrc',))[:] = np.array(DATA[name], dtype='i4')
    for name, units in json.loads(${JSON.stringify(JSON.stringify(generated.speciesInfo.map((species) =>
      [species.name, species.kind === "particle" ? "kg m-3 s-1" : "mol m-3 s-1"])))}):
        value = nc.createVariable('vsrc_'+name, 'f', ('ntime','nvsrc'))
        value.units = units.encode('ascii')
        value[:] = np.array(DATA['vsrc_'+name],dtype='f4').reshape((1,-1))
print(TARGET)
`;
}
