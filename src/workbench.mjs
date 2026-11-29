// ©Han Jiao — grid sections, scene metrics and transactional layout arrays.
import { clone, validateScene, rasterize, gridInfo, fail } from "./core.mjs";
import { gasSpecies, massSpecies, normalizeChemistryFlux, normalizeMassFlux } from "./chemistry.mjs";
import { APP_VERSION } from "./version.mjs";
import {
  isSolid,
  isCanopy,
  isSurface,
  footprintContains,
  moveGeometry,
  sourceCells,
} from "./grid-tools.mjs";

export const SECTION_TYPES = [
  "air",
  "building",
  "hedge",
  "pavement",
  "vegetation",
  "soil",
  "water",
  "source",
];
export const SECTION_COLORS = [
  "#14232d",
  "#a3bcd9",
  "#75b878",
  "#666f80",
  "#bad783",
  "#c2996f",
  "#65c5d6",
  "#ffb365",
];

export function prepareWorkbench(raw) {
  const raster = rasterize(raw),
    d = raster.scene.domain;
  const ground = new Uint8Array(raster.cells),
    sources = new Uint8Array(raster.cells);
  for (const o of raster.scene.objects) {
    if (o.type === "source") {
      for (const { i, j } of sourceCells(o, d)) sources[j * raster.nx + i] = 1;
    } else if (isSurface(o)) {
      const kind = SECTION_TYPES.indexOf(o.type);
      for (
        let j = Math.max(0, Math.floor(o.y / d.dy));
        j < Math.min(raster.ny, Math.ceil((o.y + o.d) / d.dy));
        j++
      )
        for (
          let i = Math.max(0, Math.floor(o.x / d.dx));
          i < Math.min(raster.nx, Math.ceil((o.x + o.w) / d.dx));
          i++
        )
          if (footprintContains(o, (i + 0.5) * d.dx, (j + 0.5) * d.dy))
            ground[j * raster.nx + i] = kind;
    }
  }
  return { raster, ground, sources };
}

export function gridSection(prepared, axis = "xy", index = 0) {
  if (!["xy", "xz", "yz"].includes(axis)) throw Error("Invalid section axis");
  const { raster: r, ground, sources } = prepared,
    d = r.scene.domain;
  const count = axis === "xy" ? r.nz : axis === "xz" ? r.ny : r.nx;
  if (!Number.isInteger(index) || index < 0 || index >= count)
    throw Error("Section index outside grid");
  const width = axis === "yz" ? r.ny : r.nx,
    height = axis === "xy" ? r.ny : r.nz;
  const codes = new Uint8Array(width * height),
    values = new Float32Array(width * height);
  const locate = (u, v) =>
    axis === "xy"
      ? [u, v, index]
      : axis === "xz"
        ? [u, index, v]
        : [index, u, v];
  for (let v = 0; v < height; v++)
    for (let u = 0; u < width; u++) {
      const [i, j, k] = locate(u, v),
        q = j * r.nx + i,
        p = k * r.cells + q,
        n = v * width + u;
      if (r.solid[p]) {
        codes[n] = 1;
        values[n] = 1;
      } else if (r.lad && k < r.nzlad && r.lad[p] !== -9999) {
        codes[n] = 2;
        values[n] = r.lad[p];
      }
      if (k === 0 && !r.solid[p]) {
        if (ground[q]) {
          codes[n] = ground[q];
          values[n] = 0;
        }
        if (sources[q]) {
          codes[n] = 7;
          values[n] = r.ssws[q];
        }
      }
    }
  return {
    axis,
    index,
    count,
    width,
    height,
    codes,
    values,
    locate,
    coordinate:
      axis === "xy"
        ? r.z[index]
        : (index + 0.5) * (axis === "xz" ? d.dy : d.dx),
    axisLabel: axis === "xy" ? "Z" : axis === "xz" ? "Y" : "X",
    horizontalLabel: axis === "yz" ? "Y" : "X",
    verticalLabel: axis === "xy" ? "Y" : "Z",
    dx: axis === "yz" ? d.dy : d.dx,
    dy: axis === "xy" ? d.dy : d.dz,
    boundaryRow: axis !== "xy" || index === 0,
  };
}

export function workbenchMetrics(prepared) {
  const { raster: r, ground, sources } = prepared,
    d = r.scene.domain;
  const groundCounts = Object.fromEntries(
    SECTION_TYPES.slice(3, 7).map((k) => [k, 0]),
  );
  let buildingColumns = 0,
    weightedHeight = 0,
    peakHeight = 0,
    solidCells = 0,
    leafArea = 0,
    sourceArea = 0,
    fluxArea = 0;
  for (let q = 0; q < r.cells; q++) {
    if (r.ids[q] > 0) {
      buildingColumns++;
      weightedHeight += r.buildings[q];
      peakHeight = Math.max(peakHeight, r.buildings[q]);
    }
    if (ground[q]) groundCounts[SECTION_TYPES[ground[q]]]++;
    if (sources[q]) {
      sourceArea += d.dx * d.dy;
      fluxArea += r.ssws[q] * d.dx * d.dy;
    }
  }
  for (let p = r.cells; p < r.solid.length; p++) solidCells += r.solid[p];
  // k=0 is a boundary sample, not a volume. Integrate only volume samples.
  if (r.lad)
    for (let p = r.cells; p < r.lad.length; p++)
      if (r.lad[p] >= 0) leafArea += r.lad[p] * d.dx * d.dy * d.dz;
  const gases = gasSpecies(r.scene.chemistry.mechanism), particles = massSpecies(r.scene.chemistry.mechanism);
  const chemistryFlux = Object.fromEntries(gases.map((species) => [species, 0]));
  const chemistryMassFlux = Object.fromEntries(particles.map((species) => [species, 0]));
  if (r.scene.chemistry.enabled)
    for (const source of r.scene.objects.filter((object) => object.type === "source")) {
      const area = sourceCells(source, d).length * d.dx * d.dy;
      const values = normalizeChemistryFlux(source.chemistryFlux, r.scene.chemistry.mechanism);
      const masses = normalizeMassFlux(source.chemistryMassFlux, r.scene.chemistry.mechanism);
      for (const species of gases) chemistryFlux[species] += values[species] * area;
      for (const species of particles) chemistryMassFlux[species] += masses[species] * area;
    }
  return {
    app: `Block4Palm ${APP_VERSION}`,
    case: r.scene.caseName,
    domain_area_m2: d.lx * d.ly,
    building_projected_area_m2: buildingColumns * d.dx * d.dy,
    building_plan_fraction: buildingColumns / r.cells,
    mean_column_top_m: buildingColumns ? weightedHeight / buildingColumns : 0,
    max_building_top_m: peakHeight,
    solid_voxel_volume_m3: solidCells * d.dx * d.dy * d.dz,
    sampled_leaf_area_m2: leafArea,
    domain_leaf_area_index: leafArea / (d.lx * d.ly),
    source_area_m2: sourceArea,
    integrated_source_flux: fluxArea,
    integrated_source_units:
      r.scene.chemistry.enabled ? "not applicable; passive scalar disabled" :
        r.scene.species === "PM2.5" ? "kg s-1" : "ppm m3 s-1",
    ...(r.scene.chemistry.enabled ? {
      chemistry_source_flux: chemistryFlux,
      chemistry_source_units: "µmol s-1",
      chemistry_source_mass_flux: chemistryMassFlux,
      chemistry_source_mass_units: "µg s-1",
      chemistry_emission_driver: "_emis_generic",
    } : {}),
    ground_area_m2: Object.fromEntries(
      Object.entries(groundCounts).map(([k, n]) => [k, n * d.dx * d.dy]),
    ),
    grid_samples: r.voxelCells,
    core_array_storage_MiB:
      (r.solid.byteLength +
        r.buildings.byteLength +
        r.ids.byteLength +
        r.ssws.byteLength +
        (r.lad?.byteLength || 0)) /
      1048576,
    notes: [
      "Projected buildings include elevated structures; mean height uses the highest occupied top per column.",
      "k=0 is excluded from volume and leaf-area sums. Leaf area uses sampled LAD, not analytic integration.",
      "Core array storage excludes auxiliary arrays, export buffers, UI, undo history and PALM solver memory.",
      r.scene.chemistry.enabled
        ? "Chemistry area fluxes are integrated by species; passive scalar flux is disabled. This is an input report, not a PALM result."
        : "Source labels do not activate chemistry. This is an input report, not a PALM result.",
    ],
    palm_run_verified: false,
  };
}

export function layoutArray(raw, selectedId, options = {}) {
  const scene = validateScene(raw),
    d = scene.domain;
  const selected = scene.objects.find((o) => o.id === selectedId);
  if (!selected) fail("selectFirst");
  const {
    columns = 2,
    rows = 1,
    stepX = 0,
    stepY = 0,
    wholeGroup = true,
  } = options;
  if (
    !Number.isInteger(columns) ||
    !Number.isInteger(rows) ||
    columns < 1 ||
    rows < 1 ||
    columns * rows < 2 ||
    columns * rows > 100
  )
    fail("arrayCount");
  for (const [v, step] of [
    [stepX, d.dx],
    [stepY, d.dy],
  ])
    if (!Number.isFinite(v) || Math.abs(v / step - Math.round(v / step)) > 1e-6)
      fail("arraySnap");
  if ((columns > 1 && stepX === 0) || (rows > 1 && stepY === 0))
    fail("arraySpacing");
  const originals =
    wholeGroup && isSolid(selected)
      ? scene.objects.filter((o) => isSolid(o) && o.group === selected.group)
      : [selected];
  if (scene.objects.length + originals.length * (columns * rows - 1) > 3000)
    fail("tooMany");
  let id = Math.max(0, ...scene.objects.map((o) => o.id)),
    group = Math.max(0, ...scene.objects.filter(isSolid).map((o) => o.group));
  const additions = [];
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < columns; col++) {
      if (row === 0 && col === 0) continue;
      const groups = new Map();
      for (const o of originals) {
        const copy = moveGeometry(clone(o), col * stepX, row * stepY);
        copy.id = ++id;
        copy.name = (o.name + ` [${col + 1},${row + 1}]`).slice(0, 80);
        if (isSolid(o)) {
          if (!groups.has(o.group)) groups.set(o.group, ++group);
          copy.group = groups.get(o.group);
        }
        additions.push(copy);
      }
    }
  return validateScene({ ...scene, objects: [...scene.objects, ...additions] });
}

export function metricCsv(metrics) {
  const cell = (v) => '"' + String(v).replaceAll('"', '""') + '"';
  const rows = [["parameter", "value", "unit"]];
  for (const [k, v] of Object.entries(metrics))
    if (typeof v === "number") rows.push([k, v, ""]);
  for (const [k, v] of Object.entries(metrics.ground_area_m2))
    rows.push([k + "_area", v, "m2"]);
  for (const [species, value] of Object.entries(metrics.chemistry_source_flux || {}))
    rows.push(["chemistry_source_" + species, value, metrics.chemistry_source_units]);
  for (const [species, value] of Object.entries(metrics.chemistry_source_mass_flux || {}))
    rows.push(["chemistry_source_mass_" + species, value, metrics.chemistry_source_mass_units]);
  rows.push(
    ["integrated_source_units", metrics.integrated_source_units, ""],
    ["scope", metrics.notes.join(" "), ""],
  );
  return (
    "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n"
  );
}
