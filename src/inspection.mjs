// ©Han Jiao — inspect inputs and derived geometry; never infer solver results.
import { gridInfo, profileValue, clone } from "./core.mjs";
import { gasSpecies, massSpecies, normalizeChemistry, normalizeChemistryFlux, normalizeMassFlux } from "./chemistry.mjs";
import { APP_VERSION } from "./version.mjs";
import {
  isSolid,
  isCanopy,
  isSurface,
  footprintContains,
  sourceCells,
} from "./grid-tools.mjs";

export function integratedLAD(o) {
  if (!isCanopy(o)) return null;
  if (!o.profile) return o.lad * (o.h - o.base);
  const cuts = [
    ...new Set([
      o.base,
      o.h,
      ...o.profile.map((p) => p[0]).filter((z) => z > o.base && z < o.h),
    ]),
  ].sort((a, b) => a - b);
  let value = 0;
  for (let n = 1; n < cuts.length; n++) {
    const a = cuts[n - 1],
      b = cuts[n],
      mid = (a + b) / 2;
    if (mid < o.profile[0][0] || mid > o.profile.at(-1)[0]) continue;
    value += ((profileValue(o, a) + profileValue(o, b)) * (b - a)) / 2;
  }
  return value;
}
export function objectMetrics(o, scene) {
  if (!o) return [];
  const d = scene.domain,
    metrics = [];
  const add = (key, value, unit, formula) =>
    metrics.push({ key, value, unit, formula });
  if (o.type === "source") {
    const n = sourceCells(o, d).length,
      area = n * d.dx * d.dy;
    add("sourceCellCount", n, "", "N = occupied ground cells");
    add("emittingArea", area, "m²", "A = N · Δx · Δy");
    if (scene.chemistry?.enabled) {
      const mechanism = scene.chemistry.mechanism;
      const fluxes = normalizeChemistryFlux(o.chemistryFlux, mechanism);
      const masses = normalizeMassFlux(o.chemistryMassFlux, mechanism);
      for (const species of gasSpecies(mechanism))
        add("integratedSource", fluxes[species] * area, `µmol ${species} s⁻¹`, `Q_${species} = F_${species} · A`);
      for (const species of massSpecies(mechanism))
        add("integratedSource", masses[species] * area, `µg ${species} s⁻¹`, `Q_${species} = F_${species} · A`);
    } else {
      add(
        "integratedSource",
        o.flux * area,
        scene.species === "PM2.5" ? "kg s⁻¹" : "ppm m³ s⁻¹",
        "Q = F · A",
      );
    }
  } else {
    const area = o.w * o.d * (o.type === "cylinder" ? Math.PI / 4 : 1);
    add(
      "footprintArea",
      area,
      "m²",
      o.type === "cylinder" ? "A = π · w · d / 4" : "A = w · d",
    );
    if (!isSurface(o))
      add("blockVolume", area * (o.h - o.base), "m³", "V = A · (h − base)");
    if (isCanopy(o))
      add("integratedLai", integratedLAD(o), "m² m⁻²", "LAI = ∫ LAD(z) dz");
    if (isSolid(o) && o.envelope) {
      for (const side of ["wall", "roof"]) {
        const e = o.envelope;
        add(
          side + "Resistance",
          e[side + "_thickness"].reduce(
            (sum, v, i) => sum + v / e[side + "_conductivity"][i],
            0,
          ),
          "m² K W⁻¹",
          "R = Σ (dᵢ / λᵢ)",
        );
        add(
          side + "Capacity",
          e[side + "_thickness"].reduce(
            (sum, v, i) => sum + v * e[side + "_heat_capacity"][i],
            0,
          ),
          "J m⁻² K⁻¹",
          "Cₐ = Σ (Cᵥ,ᵢ · dᵢ)",
        );
      }
    }
  }
  return metrics;
}
export function inspectCell(scene, point, boundary = false) {
  const d = scene.domain,
    g = gridInfo(scene);
  if (!point || ![point.x, point.y, point.z].every(Number.isFinite))
    return null;
  const i = Math.floor(point.x / d.dx),
    j = Math.floor(point.y / d.dy),
    k = boundary ? 0 : Math.floor(point.z / d.dz) + 1;
  if (i < 0 || i >= g.nx || j < 0 || j >= g.ny || k < 0 || k > d.nz)
    return null;
  const x = (i + 0.5) * d.dx,
    y = (j + 0.5) * d.dy,
    z = k === 0 ? 0 : (k - 0.5) * d.dz;
  const inColumn = scene.objects.filter(
    (o) => o.type !== "source" && footprintContains(o, x, y),
  );
  const solid = inColumn.find(
    (o) => isSolid(o) && z >= o.base && z < o.h && (k > 0 || o.base === 0),
  );
  const canopy = inColumn.find(
    (o) =>
      isCanopy(o) &&
      z >= o.base &&
      z < o.h &&
      (k > 0 || o.profile) &&
      (o.type !== "tree" ||
        ((x - o.x - o.w / 2) / (o.w / 2)) ** 2 +
          ((y - o.y - o.d / 2) / (o.d / 2)) ** 2 +
          ((z - (o.h + o.base) / 2) / ((o.h - o.base) / 2)) ** 2 <=
          1),
  );
  const ground = k === 0 ? inColumn.find(isSurface) : null;
  const sources =
    k === 0
      ? scene.objects.filter(
          (o) =>
            o.type === "source" &&
            sourceCells(o, d).some((c) => c.i === i && c.j === j),
        )
      : [];
  const canopyValue = canopy ? profileValue(canopy, z) : null;
  return {
    i,
    j,
    k,
    x,
    y,
    z,
    boundary: k === 0,
    bounds: {
      x: [i * d.dx, (i + 1) * d.dx],
      y: [j * d.dy, (j + 1) * d.dy],
      z: k === 0 ? [0, 0] : [(k - 1) * d.dz, k * d.dz],
    },
    volumeId: solid?.id ?? canopy?.id ?? null,
    groundId: ground?.id ?? null,
    sourceIds: sources.map((o) => o.id),
    exported: {
      buildings_3d: solid ? 1 : 0,
      lad: canopy && (canopy.profile || canopyValue > 0) ? canopyValue : null,
      ...(k === 0
        ? {
            ssws: scene.chemistry?.enabled ? 0 : sources.reduce((sum, o) => sum + o.flux, 0),
            ...(scene.chemistry?.enabled ? {
              chemistry_flux_umol_m2_s: Object.fromEntries(gasSpecies(scene.chemistry.mechanism).map((species) => [species,
                sources.reduce((sum, object) => sum + normalizeChemistryFlux(object.chemistryFlux, scene.chemistry.mechanism)[species], 0)])),
              chemistry_mass_flux_ug_m2_s: Object.fromEntries(massSpecies(scene.chemistry.mechanism).map((species) => [species,
                sources.reduce((sum, object) => sum + normalizeMassFlux(object.chemistryMassFlux, scene.chemistry.mechanism)[species], 0)])),
              chemistry_emission_driver: "_emis_generic",
              chemistry_emission_level_k: 1,
              chemistry_flux_note: "Input area flux; chemical volume emissions are written separately. ssws is disabled.",
            } : {}),
            ground_type:
              ground?.type ??
              (scene.run.surface_mode === "energy" ? "soil" : "default"),
            surface_type: ground?.surface_type ?? null,
          }
        : {}),
    },
  };
}
export function inspectionReport(scene, id, cell = null) {
  const o = scene.objects.find((o) => o.id === id);
  const relatedIds = cell
    ? new Set([cell.volumeId, cell.groundId, ...cell.sourceIds])
    : new Set();
  return {
    application: "Block4Palm",
    version: APP_VERSION,
    copyright: "©Han Jiao",
    caseName: scene.caseName,
    scope:
      "Editor inputs and derived geometry; not PALM output or resolved type defaults.",
    cell: cell ? clone(cell) : null,
    cellObjects: scene.objects.filter((o) => relatedIds.has(o.id)).map(clone),
    object: o ? clone(o) : null,
    metrics: objectMetrics(o, scene),
    species: scene.species,
    mode: scene.chemistry?.enabled ? "chemistry" : "passive_scalar",
    chemistry: normalizeChemistry(scene.chemistry),
    domain: clone(scene.domain),
    run: clone(scene.run),
    p3dExtra: scene.p3dExtra || "",
  };
}
export function sceneOverview(scene) {
  const d = scene.domain,
    g = gridInfo(scene),
    counts = {};
  for (const o of scene.objects) counts[o.type] = (counts[o.type] || 0) + 1;
  const sourceArea = scene.objects
    .filter((o) => o.type === "source")
    .reduce((n, o) => n + sourceCells(o, d).length * d.dx * d.dy, 0);
  return {
    objects: scene.objects.length,
    counts,
    grid: { nx: g.nx, ny: g.ny, nz: g.nz },
    voxelCells: g.voxelCells,
    sourceArea,
    maxHeight: Math.max(
      0,
      ...scene.objects
        .filter((o) => !isSurface(o) && o.type !== "source")
        .map((o) => o.h),
    ),
    minBuildingWidth: Math.min(
      ...scene.objects
        .filter(isSolid)
        .map((o) => Math.min(o.w / d.dx, o.d / d.dy)),
    ),
  };
}
