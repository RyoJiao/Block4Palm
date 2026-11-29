import { normalizeEnvelope } from "./building-physics.mjs";
import { normalizeChemistry, normalizeChemistryFlux, normalizeMassFlux, gasSpecies, massSpecies } from "./chemistry.mjs";
import { APP_VERSION } from "./version.mjs";
// ©Han Jiao
import {
  isSolid,
  sourceCells,
  sourceAxis,
  footprintContains,
  isSurface,
  SURFACE_TYPES,
  MATERIAL_DEFAULTS,
  physicsKey,
  cellBounds,
  collisionPairs,
} from "./grid-tools.mjs";
import { encodeNetCDF, textAttr, numAttr } from "./netcdf.mjs";
import { surfaceVariables } from "./surfaces.mjs";
export const TYPES = [
  "building",
  "cylinder",
  "tree",
  "hedge",
  "source",
  ...SURFACE_TYPES,
];
export const SPECIES = ["CO", "CO2", "NO", "NO2", "O3", "PM2.5", "tracer"];
export const clone = (x) => JSON.parse(JSON.stringify(x));
export function fail(code, detail = "") {
  const e = new Error(detail || code);
  e.code = code;
  throw e;
}
export const DEFAULT_DOMAIN = {
  lx: 60,
  ly: 20,
  dx: 0.25,
  dy: 0.25,
  dz: 0.25,
  nz: 160,
  origin_lat: 52.50965,
  origin_lon: 13.3139,
  origin_x: 3455249,
  origin_y: 5424815,
  origin_z: 0,
  rotation_angle: 0,
  origin_time: "2019-03-06 10:00:00 +00",
};
export const DEFAULT_RUN = {
  end_time: 4800,
  dt_data_output: 6,
  dt_run_control: 6,
  dt_dots: 6,
  roughness_length: 0.1,
  omega: 0,
  neutral: true,
  psolver: "multigrid",
  mg_cycles: 2,
  bc_lr: "dirichlet/radiation",
  bc_ns: "cyclic",
  bc_uv_t: "neumann",
  bc_uv_b: "dirichlet",
  inflow: true,
  recycling_width: 59.5,
  inflow_damping_height: 30,
  canopy_drag_coeff: 0.15,
  cthf: 0.005,
  surface_mode: "default",
  surface_heatflux: 0,
  wall_heatflux_0: 0,
  wall_heatflux_1: 0,
  wall_heatflux_2: 0,
  wall_heatflux_3: 0,
  wall_heatflux_4: 0,
  wall_heatflux_5: 0,
  pt_surface: 300,
  q_surface: 0.008,
  soil_temperature: 300,
  soil_moisture: 0.2,
};
export const LAD_PROFILE = [
  0.0417, 0.0422125, 0.042725, 0.0432375, 0.04375, 0.046375, 0.049, 0.051625,
  0.05425, 0.058675, 0.0631, 0.067525, 0.07195, 0.0807, 0.08945, 0.0982,
  0.10695, 0.11345, 0.11995, 0.12645, 0.13295, 0.1367, 0.14045, 0.1442, 0.14795,
  0.1472, 0.14645, 0.1457, 0.14495, 0.14195, 0.13895, 0.13595, 0.13295, 0.12445,
  0.11595, 0.10745, 0.09895, 0.0742125, 0.049475, 0.0247375, 0,
];
export function blankScene() {
  return {
    version: 6,
    name: "Untitled",
    caseName: "block4palm",
    domain: clone(DEFAULT_DOMAIN),
    species: "CO",
    run: clone(DEFAULT_RUN),
    objects: [],
  };
}
export function exampleScene() {
  return {
    version: 6,
    name: "Street canyon",
    caseName: "street_3",
    domain: clone(DEFAULT_DOMAIN),
    species: "CO",
    run: clone(DEFAULT_RUN),
    objects: [
      ...[
        [0, 15],
        [25, 10],
        [45, 15],
      ].map(([x, w], i) => ({
        id: i + 1,
        group: 1,
        type: "building",
        name: `Building ${i + 1}`,
        x,
        y: 0,
        w,
        d: 20,
        base: 0,
        h: 10,
        lad: 0.8,
      })),
      ...[17.25, 22.25].map((x, i) => ({
        id: i + 4,
        type: "hedge",
        name: `Canopy ${i + 1}`,
        x,
        y: 0,
        w: 0.75,
        d: 20,
        base: 0,
        h: 10,
        lad: 0.1,
        profile: LAD_PROFILE.map((value, k) => [
          k === 0 ? 0 : (k - 0.5) * 0.25,
          value,
        ]),
      })),
      {
        id: 6,
        type: "source",
        name: "CO line 1",
        x: 20.125,
        y: 0,
        x2: 20.125,
        y2: 20,
        width: 0.25,
        flux: 11.456,
      },
    ],
  };
}
export function gridInfo(scene) {
  const d = scene.domain,
    nx = Math.round(d.lx / d.dx),
    ny = Math.round(d.ly / d.dy),
    cells = nx * ny;
  const h = Math.max(
    0,
    ...scene.objects
      .filter((o) => o.type === "tree" || o.type === "hedge")
      .map((o) => o.h),
  );
  const nzlad = h ? Math.min(d.nz + 1, Math.ceil(h / d.dz + 0.5 - 1e-9)) : 0;
  return {
    nx,
    ny,
    cells,
    nz: d.nz + 1,
    nzlad,
    voxelCells: cells * (d.nz + 1),
    ladCells: cells * nzlad,
  };
}
export function validateScene(raw, options = {}) {
  if (!raw || !Array.isArray(raw.objects)) fail("invalidScene");
  const chemistry = normalizeChemistry(raw.chemistry);
  if (
    raw.version !== undefined &&
    (!Number.isInteger(raw.version) || raw.version > 6)
  )
    fail("newerScene");
  const domain = { ...DEFAULT_DOMAIN, ...raw.domain };
  // Import legacy scenes whose vertical extent was implicit.
  if (raw.domain?.nz === undefined)
    domain.nz = Math.max(
      160,
      Math.ceil(Math.max(0, ...raw.objects.map((o) => o.h || 0)) / domain.dz) +
        8,
    );
  for (const k of Object.keys(DEFAULT_DOMAIN).filter(
    (k) => k !== "origin_time",
  ))
    if (typeof domain[k] !== "number" || !Number.isFinite(domain[k]))
      fail("invalidNumber", k);
  for (const k of ["lx", "ly", "dx", "dy", "dz", "nz"])
    if (domain[k] <= 0) fail("positive", k);
  if (!Number.isInteger(domain.nz) || domain.nz < 4) fail("invalidGrid");
  for (const [l, d] of [
    ["lx", "dx"],
    ["ly", "dy"],
  ])
    if (
      domain[l] / domain[d] < 2 ||
      Math.abs(domain[l] / domain[d] - Math.round(domain[l] / domain[d])) > 1e-6
    )
      fail("invalidGrid");
  if (Math.abs(domain.origin_lat) > 90 || Math.abs(domain.origin_lon) > 180)
    fail("invalidGeo");
  if (
    typeof domain.origin_time !== "string" ||
    !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} [+-]\d{2}(?::?\d{2})?$/.test(
      domain.origin_time,
    )
  )
    fail("invalidTime");
  if (raw.objects.length > 3000) fail("tooMany");
  const ids = new Set();
  const objects = raw.objects.map((o, i) => {
    if (!o || !TYPES.includes(o.type)) fail("invalidType");
    const id = o.id ?? i + 1;
    if (!Number.isInteger(id) || id < 1 || id > 2147483647 || ids.has(id))
      fail("invalidId");
    ids.add(id);
    const p = {
      id,
      type: o.type,
      name: String(o.name || `${o.type} ${id}`).slice(0, 80),
      x: o.x,
      y: o.y,
    };
    if (o.type === "source")
      Object.assign(p, {
        axis: sourceAxis(o),
        x2: o.x2,
        y2: o.y2,
        width: o.width ?? domain.dx,
        flux: o.flux ?? 11.456,
      });
    else
      Object.assign(p, {
        w: o.w,
        d: o.d,
        h: o.h,
        base: o.base ?? 0,
        lad: o.lad ?? 0.8,
        group: o.group ?? id,
      });
    if (isSolid(p))
      for (const [k, v] of Object.entries(MATERIAL_DEFAULTS)) p[k] = o[k] ?? v;
    if (isSurface(p))
      Object.assign(p, {
        base: 0,
        h: domain.dz,
        surface_type: o.surface_type ?? (p.type === "vegetation" ? 3 : 1),
        soil_type: o.soil_type ?? 3,
        water_temperature: o.water_temperature ?? 283,
      });
    for (const [k, v] of Object.entries(p))
      if (
        !["type", "name", "axis"].includes(k) &&
        (typeof v !== "number" || !Number.isFinite(v))
      )
        fail("invalidNumber", `${p.name}: ${k}`);
    if (p.x < 0 || p.y < 0 || p.x > domain.lx || p.y > domain.ly)
      fail("bounds", p.name);
    if (p.type === "source") {
      if (
        p.x2 < 0 ||
        p.y2 < 0 ||
        p.x2 > domain.lx ||
        p.y2 > domain.ly ||
        p.width <= 0 ||
        p.width > Math.max(domain.lx, domain.ly) ||
        p.flux < 0
      )
        fail("invalidSource", p.name);
    } else {
      if (
        p.w <= 0 ||
        p.d <= 0 ||
        p.base < 0 ||
        p.h <= p.base ||
        p.h > (domain.nz - 0.5) * domain.dz ||
        p.x + p.w > domain.lx + 1e-6 ||
        p.y + p.d > domain.ly + 1e-6
      )
        fail("bounds", p.name);
      if (p.type === "cylinder" && Math.abs(p.w - p.d) > 1e-8)
        fail("invalidCylinder");
      if (isSolid(p)) {
        if (
          !Number.isInteger(p.building_type) ||
          p.building_type < 1 ||
          p.building_type > 6
        )
          fail("invalidMaterial");
        for (const k of ["z0_wall", "z0_roof", "z0h_wall", "z0h_roof"])
          if (p[k] <= 0) fail("invalidMaterial");
        for (const k of ["emissivity_wall", "emissivity_roof"])
          if (p[k] < 0 || p[k] > 1) fail("invalidMaterial");
      }
      if (isSurface(p)) {
        const max =
          p.type === "pavement"
            ? 15
            : p.type === "water"
              ? 2
              : p.type === "soil"
                ? 1
                : 18;
        if (
          !Number.isInteger(p.surface_type) ||
          p.surface_type < 1 ||
          p.surface_type > max ||
          (p.type === "vegetation" && p.surface_type === 13) ||
          !Number.isInteger(p.soil_type) ||
          p.soil_type < 1 ||
          p.soil_type > 6 ||
          p.water_temperature < 200 ||
          p.water_temperature > 350
        )
          fail("invalidMaterial");
      }
      if (p.lad < 0 || p.lad > 100) fail("invalidLad");
      if (!Number.isInteger(p.group) || p.group < 1 || p.group > 2147483647)
        fail("invalidId");
      if (o.profile) {
        if (
          !Array.isArray(o.profile) ||
          o.profile.length < 2 ||
          o.profile.length > 10000 ||
          o.profile.some(
            (v, k) =>
              !Array.isArray(v) ||
              v.length !== 2 ||
              v.some((x) => !Number.isFinite(x)) ||
              v[0] < 0 ||
              v[1] < 0 ||
              v[1] > 100 ||
              (k && v[0] <= o.profile[k - 1][0]),
          )
        )
          fail("invalidLad");
        p.profile = clone(o.profile);
      }
    }
    if (isSolid(p) && o.envelope != null)
      p.envelope = normalizeEnvelope(o.envelope);
    if (isSurface(p)) {
      p.pattern = o.pattern ?? "auto";
      if (
        !["auto", "plain", "road", "track", "pitch", "tennis"].includes(
          p.pattern,
        )
      )
        fail("invalidMaterial");
    }
    if (p.type === "source" && (o.chemistryFlux !== undefined || o.chemistryMassFlux !== undefined || chemistry.enabled)) {
      p.chemistryFlux = normalizeChemistryFlux(o.chemistryFlux, chemistry.mechanism);
      p.chemistryMassFlux = normalizeMassFlux(o.chemistryMassFlux, chemistry.mechanism);
    }
    return p;
  });
  const species = raw.species || "CO";
  if (!SPECIES.includes(species)) fail("invalidSpecies");
  const run = { ...DEFAULT_RUN, ...raw.run };
  for (const k of Object.keys(DEFAULT_RUN)) {
    const v = run[k],
      def = DEFAULT_RUN[k];
    if (
      typeof v !== typeof def ||
      (typeof v === "number" && !Number.isFinite(v))
    )
      fail("invalidNumber", k);
  }
  for (const k of [
    "end_time",
    "dt_data_output",
    "dt_run_control",
    "dt_dots",
    "roughness_length",
    "recycling_width",
    "inflow_damping_height",
  ])
    if (run[k] <= 0) fail("positive", k);
  if (
    run.canopy_drag_coeff < 0 ||
    run.cthf < 0 ||
    !Number.isInteger(run.mg_cycles) ||
    run.mg_cycles < 1
  )
    fail("invalidRun");
  if (
    !["multigrid", "poisfft"].includes(run.psolver) ||
    !["cyclic", "dirichlet/radiation", "radiation/dirichlet"].includes(
      run.bc_lr,
    ) ||
    !["cyclic", "dirichlet/radiation", "radiation/dirichlet"].includes(
      run.bc_ns,
    ) ||
    !["neumann", "dirichlet"].includes(run.bc_uv_t) ||
    !["neumann", "dirichlet"].includes(run.bc_uv_b)
  )
    fail("invalidRun");
  const s = {
    version: 6,
    name: String(raw.name || "Untitled").slice(0, 100),
    caseName:
      String(raw.caseName || "aeroblock")
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 60) || "aeroblock",
    domain,
    species,
    run,
    objects,
    chemistry,
    p3dExtra: String(raw.p3dExtra || "").slice(0, 100000),
  };
  const g = gridInfo(s);
  if (g.cells > 2000000 || g.voxelCells > 40000000 || g.ladCells > 12000000)
    fail("gridTooLarge");
  if (
    !["default", "energy"].includes(run.surface_mode) ||
    run.pt_surface < 200 ||
    run.pt_surface > 350 ||
    run.q_surface < 0 ||
    run.q_surface > 0.1 ||
    run.soil_temperature < 200 ||
    run.soil_temperature > 350 ||
    run.soil_moisture < 0 ||
    run.soil_moisture > 0.4
  )
    fail("invalidRun");
  // The first chemistry preset follows the verified non-neutral thermal setup.
  // This is the supported export subset, rather than a general PALM restriction.
  if (s.chemistry.enabled && run.neutral) fail("chemistryNeutral");
  if (
    objects.some((o) => o.envelope) &&
    g.cells * 480 + g.voxelCells * 3 + g.ladCells * 8 > 700000000
  )
    fail("gridTooLarge");
  const heated = [
    "surface_heatflux",
    ...Array.from({ length: 6 }, (_, i) => `wall_heatflux_${i}`),
  ].some((k) => run[k] !== 0);
  if (heated && (run.neutral || run.surface_mode === "energy"))
    fail("heatModeConflict");
  if (run.surface_mode === "energy" && run.neutral) fail("energyNeutral");
  if (objects.some(isSurface) && run.surface_mode !== "energy")
    fail("energyRequired");
  if (
    run.surface_mode !== "energy" &&
    objects.some(
      (o) =>
        isSolid(o) &&
        (o.envelope ||
          Object.keys(MATERIAL_DEFAULTS).some(
            (k) => o[k] !== MATERIAL_DEFAULTS[k],
          )),
    )
  )
    fail("energyRequired");
  if (!options.allowOverlap) {
    const collisions = collisionPairs(s);
    if (collisions.length)
      fail(
        "overlap",
        collisions
          .slice(0, 6)
          .map(([a, b]) => `${a.name} ↔ ${b.name}`)
          .join("; "),
      );
  }
  if (run.surface_mode === "energy") {
    const buildings = objects.filter(isSolid);
    for (const o of buildings) {
      if (
        o.z0_wall > Math.min(domain.dx, domain.dy) / 4 ||
        o.z0h_wall > Math.min(domain.dx, domain.dy) / 4 ||
        o.z0_roof > domain.dz / 4 ||
        o.z0h_roof > domain.dz / 4
      )
        fail("roughnessGrid", o.name);
    }
    for (let i = 0; i < buildings.length; i++)
      for (let j = i + 1; j < buildings.length; j++) {
        const a = buildings[i],
          b = buildings[j],
          A = cellBounds(a, domain),
          B = cellBounds(b, domain);
        if (
          Math.max(A[0], B[0]) < Math.min(A[1], B[1]) &&
          Math.max(A[2], B[2]) < Math.min(A[3], B[3]) &&
          (physicsKey(a) !== physicsKey(b) || a.group !== b.group)
        )
          fail("materialColumn", `${a.name} ↔ ${b.name}`);
      }
  }
  return s;
}
export function contains(o, x, y) {
  return footprintContains(o, x, y);
}
export function segmentDistance(x, y, o) {
  const vx = o.x2 - o.x,
    vy = o.y2 - o.y,
    den = vx * vx + vy * vy;
  const t = den
    ? Math.max(0, Math.min(1, ((x - o.x) * vx + (y - o.y) * vy) / den))
    : 0;
  return Math.hypot(x - o.x - t * vx, y - o.y - t * vy);
}
export function profileValue(o, z) {
  if (!o.profile) return o.lad;
  const a = o.profile;
  if (z < a[0][0] || z > a.at(-1)[0]) return 0;
  for (let i = 1; i < a.length; i++)
    if (z <= a[i][0]) {
      const t = (z - a[i - 1][0]) / (a[i][0] - a[i - 1][0]);
      return a[i - 1][1] * (1 - t) + a[i][1] * t;
    }
  return a.at(-1)[1];
}
export function rasterize(raw) {
  const scene = validateScene(raw),
    d = scene.domain,
    g = gridInfo(scene);
  const buildings = new Float32Array(g.cells).fill(-9999),
    ids = new Int32Array(g.cells).fill(-9999),
    solid = new Int8Array(g.voxelCells),
    ssws = new Float32Array(g.cells);
  const z = Float32Array.from({ length: g.nz }, (_, k) =>
      k === 0 ? 0 : (k - 0.5) * d.dz,
    ),
    zlad = z.slice(0, g.nzlad),
    lad = g.nzlad ? new Float32Array(g.ladCells).fill(-9999) : null;
  const warnings = [],
    counts = new Map(scene.objects.map((o) => [o.id, 0]));
  let removed = 0,
    blocked = 0,
    conflicts = 0;
  const ranges = (o) => [
    Math.max(0, Math.floor(o.x / d.dx)),
    Math.min(g.nx, Math.ceil((o.x + o.w) / d.dx)),
    Math.max(0, Math.floor(o.y / d.dy)),
    Math.min(g.ny, Math.ceil((o.y + o.d) / d.dy)),
  ];
  for (const o of scene.objects.filter(isSolid)) {
    const [i0, i1, j0, j1] = ranges(o);
    const [, , , , k0, k1] = cellBounds(o, d);
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        if (!contains(o, (i + 0.5) * d.dx, (j + 0.5) * d.dy)) continue;
        const q = j * g.nx + i;
        let occupied = false;
        for (
          let k = Math.max(0, k0);
          k < Math.min(g.nz, k1);
          k++
        ) {
          // Decide occupancy in grid-index space. Float32 coordinate storage can
          // move a decimal cell centre to the other side of an object boundary.
          solid[k * g.cells + q] = 1;
          occupied = true;
        }
        if (!occupied) continue;
        counts.set(o.id, counts.get(o.id) + 1);
        if (ids[q] > 0 && ids[q] !== o.group) conflicts++;
        if (o.h > buildings[q]) {
          buildings[q] = o.h;
          ids[q] = o.group;
        }
      }
  }
  for (const o of scene.objects.filter(
    (o) => o.type === "tree" || o.type === "hedge",
  )) {
    const [i0, i1, j0, j1] = ranges(o);
    const [, , , , k0, k1] = cellBounds(o, d);
    for (let k = Math.max(0, k0); k < Math.min(g.nzlad, k1); k++) {
      const zz = k === 0 ? 0 : (k - 0.5) * d.dz;
      if (!o.profile && k === 0) continue;
      const value = profileValue(o, zz);
      if (value <= 0 && !o.profile) continue;
      for (let j = j0; j < j1; j++)
        for (let i = i0; i < i1; i++) {
          const x = (i + 0.5) * d.dx,
            y = (j + 0.5) * d.dy;
          if (!contains(o, x, y)) continue;
          if (
            o.type === "tree" &&
            ((x - o.x - o.w / 2) / (o.w / 2)) ** 2 +
              ((y - o.y - o.d / 2) / (o.d / 2)) ** 2 +
              ((zz - (o.h + o.base) / 2) / ((o.h - o.base) / 2)) ** 2 >
              1
          )
            continue;
          const q = k * g.cells + j * g.nx + i;
          if (solid[q]) {
            removed++;
            continue;
          }
          lad[q] = Math.max(lad[q], value);
          counts.set(o.id, counts.get(o.id) + 1);
        }
    }
  }
  for (const o of scene.objects.filter((o) => o.type === "source")) {
    if (sourceAxis(o) === "legacy")
      warnings.push({ code: "legacySource", detail: o.name });
    for (const { i, j } of sourceCells(o, d)) {
      const q = j * g.nx + i;
      if (ids[q] > 0) {
        blocked++;
        continue;
      }
      if (!scene.chemistry.enabled) ssws[q] += o.flux;
      counts.set(o.id, counts.get(o.id) + 1);
    }
  }
  for (const o of scene.objects)
    if (!counts.get(o.id) && !isSurface(o))
      warnings.push({ code: "emptyRaster", detail: o.name });
  if (conflicts)
    warnings.push({ code: "idConflict", detail: String(conflicts) });
  if (removed)
    warnings.push({ code: "canopyRemoved", detail: String(removed) });
  if (blocked)
    warnings.push({ code: "sourceBlocked", detail: String(blocked) });
  return {
    scene,
    ...g,
    buildings,
    ids,
    solid,
    z,
    zlad,
    lad,
    ssws,
    warnings,
    counts,
  };
}
export function exportStatic(raw) {
  const r = rasterize(raw),
    d = r.scene.domain;
  const dims = [
    { name: "x", size: r.nx },
    { name: "y", size: r.ny },
    { name: "z", size: r.nz },
  ];
  const attributes = [
    textAttr("title", r.scene.name),
    textAttr("Conventions", "CF-1.7"),
    numAttr("version", 4, 1),
    textAttr("source", `Block4Palm ${APP_VERSION}`),
    textAttr("author", "Han Jiao"),
    textAttr("copyright", "©Han Jiao"),
    textAttr("origin_time", d.origin_time),
    textAttr("scalar_species", r.scene.chemistry.enabled ? "none" : r.scene.species),
    textAttr("scalar_mode", r.scene.chemistry.enabled
      ? `PALM chemistry ${r.scene.chemistry.mechanism}; passive scalar disabled`
      : "single passive scalar; no chemical reactions"),
    textAttr("history", new Date().toISOString()),
  ];
  for (const k of [
    "origin_lat",
    "origin_lon",
    "origin_x",
    "origin_y",
    "origin_z",
    "rotation_angle",
  ])
    attributes.push(numAttr(k, 6, d[k]));
  const variable = (name, type, dims, data, units, fill, lod) => ({
    name,
    type,
    dims,
    data,
    attrs: [
      textAttr("units", units),
      ...(fill === undefined ? [] : [numAttr("_FillValue", type, fill)]),
      ...(lod === undefined ? [] : [numAttr("lod", 4, lod)]),
    ],
  });
  const vars = [
    variable(
      "x",
      5,
      ["x"],
      Float32Array.from({ length: r.nx }, (_, i) => (i + 0.5) * d.dx),
      "m",
    ),
    variable(
      "y",
      5,
      ["y"],
      Float32Array.from({ length: r.ny }, (_, i) => (i + 0.5) * d.dy),
      "m",
    ),
    variable("z", 5, ["z"], r.z, "m"),
    variable("zt", 5, ["y", "x"], new Float32Array(r.cells), "m", -9999),
    variable("buildings_2d", 5, ["y", "x"], r.buildings, "m", -9999, 1),
    variable("building_id", 4, ["y", "x"], r.ids, "1", -9999),
    variable("buildings_3d", 1, ["z", "y", "x"], r.solid, "1", -127, 2),
    variable(
      "ssws",
      5,
      ["y", "x"],
      r.ssws,
      r.scene.species === "PM2.5" ? "kg m-2 s-1" : "ppm m s-1",
      -9999,
      1,
    ),
  ];
  if (r.nzlad) {
    dims.push({ name: "zlad", size: r.nzlad });
    vars.push(
      variable("zlad", 5, ["zlad"], r.zlad, "m"),
      variable("lad", 5, ["zlad", "y", "x"], r.lad, "m2 m-3", -9999),
    );
  }
  const extra = surfaceVariables(r);
  dims.push(...extra.dimensions);
  vars.push(...extra.variables);
  return {
    ...r,
    dimensions: dims,
    variables: vars,
    attributes,
    bytes: encodeNetCDF(dims, attributes, vars),
  };
}
export function aiPrompt(scene) {
  const sourceMode = scene.chemistry?.enabled
    ? `Chemistry is enabled with the complete ${scene.chemistry.mechanism} mechanism. Preserve scene.chemistry, its gas initialPpb, particle initialMassUgM3 and all required reaction species; selectedSpecies controls saved outputs only. Gases: ${gasSpecies(scene.chemistry.mechanism).join(", ")}; particles: ${massSpecies(scene.chemistry.mechanism).join(", ") || "none"}. Source objects use chemistryFlux for gases in micromol m-2 s-1 and chemistryMassFlux for particles in microgram m-2 s-1. Do not convert the old passive flux or write chemical emissions into ssws. Do not change the mechanism or invent missing concentrations, fluxes or photolysis rates.`
    : "Each source uses flux for one passive scalar; the species name does not enable chemistry. Never invent rates.";
  return `Extract an editable PALM scene from my attached overhead image. Confirm scale and orientation first; image covers ${scene.domain.lx} by ${scene.domain.ly} m. Origin is lower left, x right, y up. Do not infer hidden dimensions, heights or LAD without asking. Use non-overlapping axis-aligned cuboids (building, hedge). A voxel has only one volume material. Do not create trees or cylinders. Ground tiles pavement, vegetation, soil, water require run.surface_mode=energy and neutral=false. Complex buildings may use cuboids with the same group ID and unique object IDs. All geometry aligns with dx,dy,dz. base is bottom elevation, h is TOP elevation, not thickness. Source objects follow X or Y, occupy whole cells, and never overlap other sources or building columns. Ground segments use x,y,x2,y2,width. ${sourceMode} Return JSON preserving domain and run settings:\n${JSON.stringify(scene, null, 2)}`;
}
