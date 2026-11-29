// ©Han Jiao — PALM 25.04 native surface classifications and building materials.
import { isSolid, isSurface, footprintContains } from "./grid-tools.mjs";
import { textAttr, numAttr } from "./netcdf.mjs";
export function surfaceVariables(r) {
  if (r.scene.run.surface_mode !== "energy")
    return { dimensions: [], variables: [] };
  const n = r.cells,
    d = r.scene.domain,
    dimensions = [
      { name: "nbuilding_surface_level", size: 3 },
      { name: "nbuilding_surface_type", size: 9 },
      { name: "nwater_pars", size: 7 },
    ],
    variables = [];
  const building_type = new Int8Array(n).fill(-127),
    vegetation_type = new Int8Array(n).fill(-127),
    pavement_type = new Int8Array(n).fill(-127),
    water_type = new Int8Array(n).fill(-127),
    soil_type = new Int8Array(n).fill(-127);
  const roughness = new Float32Array(3 * n).fill(-9999),
    roughness_qh = new Float32Array(3 * n).fill(-9999),
    emissivity = new Float32Array(9 * n).fill(-9999),
    water_pars = new Float32Array(7 * n).fill(-9999);
  const custom = r.scene.objects.some((o) => isSolid(o) && o.envelope);
  const fractions = custom ? new Float32Array(9 * n).fill(-9999) : null,
    transmissivity = custom ? new Float32Array(3 * n).fill(-9999) : null,
    thickness = custom ? new Float32Array(36 * n).fill(-9999) : null,
    conductivity = custom ? new Float32Array(36 * n).fill(-9999) : null,
    capacity = custom ? new Float32Array(36 * n).fill(-9999) : null;
  for (let q = 0; q < n; q++)
    if (r.ids[q] < 0) {
      vegetation_type[q] = 1;
      soil_type[q] = 3;
    }
  for (const o of r.scene.objects) {
    if (!isSolid(o) && !isSurface(o)) continue;
    for (
      let j = Math.max(0, Math.floor(o.y / d.dy));
      j < Math.min(r.ny, Math.ceil((o.y + o.d) / d.dy));
      j++
    )
      for (
        let i = Math.max(0, Math.floor(o.x / d.dx));
        i < Math.min(r.nx, Math.ceil((o.x + o.w) / d.dx));
        i++
      ) {
        if (!footprintContains(o, (i + 0.5) * d.dx, (j + 0.5) * d.dy)) continue;
        const q = j * r.nx + i;
        if (isSolid(o)) {
          if (r.ids[q] < 0) continue;
          building_type[q] = o.building_type;
          for (let l = 0; l < 3; l++) {
            roughness[l * n + q] = l === 2 ? o.z0_roof : o.z0_wall;
            roughness_qh[l * n + q] = l === 2 ? o.z0h_roof : o.z0h_wall;
            emissivity[l * n + q] =
              l === 2 ? o.emissivity_roof : o.emissivity_wall;
            if (o.envelope) {
              const e = o.envelope,
                side = l === 2 ? "roof" : "wall",
                win = e["window_fraction_" + side];
              fractions[l * n + q] = 1 - win;
              fractions[(l + 3) * n + q] = win;
              fractions[(l + 6) * n + q] = 0;
              transmissivity[l * n + q] = e["window_transmissivity_" + side];
              emissivity[(l + 3) * n + q] = e.window_emissivity;
              for (let layer = 0; layer < 4; layer++) {
                const at = (l * 4 + layer) * n + q;
                thickness[at] = e[side + "_thickness"][layer];
                conductivity[at] = e[side + "_conductivity"][layer];
                capacity[at] = e[side + "_heat_capacity"][layer];
              }
            }
          }
        } else {
          vegetation_type[q] = pavement_type[q] = water_type[q] = -127;
          soil_type[q] = -127;
          if (o.type === "water") {
            water_type[q] = o.surface_type;
            water_pars[q] = o.water_temperature;
          } else {
            soil_type[q] = o.soil_type;
            if (o.type === "pavement") pavement_type[q] = o.surface_type;
            else vegetation_type[q] = o.type === "soil" ? 1 : o.surface_type;
          }
          r.counts?.set(o.id, (r.counts.get(o.id) || 0) + 1);
        }
      }
  }
  const add = (name, type, dims, data, units, fill, lod) =>
    variables.push({
      name,
      type,
      dims,
      data,
      attrs: [
        textAttr("units", units),
        numAttr("_FillValue", type, fill),
        ...(lod === undefined ? [] : [numAttr("lod", 4, lod)]),
      ],
    });
  for (const [name, data] of Object.entries({
    building_type,
    vegetation_type,
    pavement_type,
    water_type,
    soil_type,
  }))
    add(
      name,
      1,
      ["y", "x"],
      data,
      "1",
      -127,
      name === "soil_type" ? 1 : undefined,
    );
  add(
    "building_roughness_length",
    5,
    ["nbuilding_surface_level", "y", "x"],
    roughness,
    "m",
    -9999,
  );
  add(
    "building_roughness_length_qh",
    5,
    ["nbuilding_surface_level", "y", "x"],
    roughness_qh,
    "m",
    -9999,
  );
  add(
    "building_emissivity",
    5,
    ["nbuilding_surface_type", "y", "x"],
    emissivity,
    "1",
    -9999,
  );
  add("water_pars", 5, ["nwater_pars", "y", "x"], water_pars, "mixed", -9999);
  if (custom) {
    dimensions.push({ name: "nbuilding_surface_layer", size: 4 });
    add(
      "building_fraction",
      5,
      ["nbuilding_surface_type", "y", "x"],
      fractions,
      "1",
      -9999,
    );
    add(
      "building_transmissivity",
      5,
      ["nbuilding_surface_level", "y", "x"],
      transmissivity,
      "1",
      -9999,
    );
    for (const [name, data, units] of [
      ["building_thickness", thickness, "m"],
      ["building_heat_conductivity", conductivity, "W m-1 K-1"],
      ["building_heat_capacity", capacity, "J m-3 K-1"],
    ])
      add(
        name,
        5,
        ["nbuilding_surface_type", "nbuilding_surface_layer", "y", "x"],
        data,
        units,
        -9999,
      );
  }
  return { dimensions, variables };
}
