// ©Han Jiao — fictional, city-inspired demonstrations; no surveyed site or solved flow.
import { blankScene, validateScene, clone } from "./core.mjs";
import { BASIC_ENVELOPE } from "./building-physics.mjs";
import { solidColumns, mergeCellRows, isSurface } from "./grid-tools.mjs";

export const SHOWCASES = [
  {
    id: "riverside",
    key: "riversideTitle",
    description: "riversideDescription",
    size: "128 × 88 × 96 m",
    accent: "#8cc9d7",
  },
  {
    id: "campus",
    key: "campusTitle",
    description: "campusDescription",
    size: "128 × 96 × 96 m",
    accent: "#bfca98",
  },
  {
    id: "terraces",
    key: "terracesTitle",
    description: "terracesDescription",
    size: "120 × 96 × 96 m",
    accent: "#d8af8a",
  },
];
export function showcaseScene(id) {
  if (!SHOWCASES.some((s) => s.id === id)) throw Error("Unknown showcase");
  const raw = blankScene();
  raw.name = {
    riverside: "Riverside research quarter",
    campus: "Garden campus & skywalk",
    terraces: "Terraced urban boulevard",
  }[id];
  raw.caseName = "showcase_" + id;
  raw.domain = {
    ...raw.domain,
    lx: id === "terraces" ? 120 : 128,
    ly: id === "riverside" ? 88 : 96,
    dx: 1,
    dy: 1,
    dz: 1,
    nz: 96,
  };
  raw.run = {
    ...raw.run,
    surface_mode: "energy",
    neutral: false,
    recycling_width: raw.domain.lx - 1,
    inflow_damping_height: 70,
  };
  let next = 0;
  function add(type, name, x, y, w, d, h = 1, extra = {}) {
    const o = { id: ++next, type, name, x, y, w, d, base: 0, h, ...extra };
    raw.objects.push(o);
    return o;
  }
  const envelope = (windows, insulated = false) => ({
    ...clone(BASIC_ENVELOPE),
    window_fraction_wall: windows,
    ...(insulated ? { wall_conductivity: [1.4, 0.04, 1.4, 1.4] } : {}),
  });
  function building(name, x, y, w, d, h, style = 0) {
    const e = envelope([0.22, 0.48, 0.12][style % 3], style === 1);
    return add("building", name, x, y, w, d, h, {
      group: next + 1,
      building_type: (style % 3) + 1,
      envelope: e,
    });
  }
  function tier(parent, x, y, w, d, h) {
    return add("building", parent.name + " upper level", x, y, w, d, h, {
      base: parent.h,
      group: parent.group,
      building_type: parent.building_type,
      envelope: clone(parent.envelope),
    });
  }
  function canopy(name, x, y, w, d, h = 5, lad = 0.7) {
    return add("hedge", name, x, y, w, d, h, {
      lad,
      profile: [
        [0, 0],
        [h * 0.25, lad * 0.45],
        [h * 0.65, lad],
        [h, 0],
      ],
    });
  }
  function source(name, x, y, x2, y2, flux = 11.456) {
    raw.objects.push({
      id: ++next,
      type: "source",
      name,
      x,
      y,
      x2,
      y2,
      width: 1,
      axis: x === x2 ? "y" : "x",
      flux,
    });
  }
  if (id === "riverside") {
    for (const [n, x, y, w, d, h, s] of [
      ["River lab", 8, 38, 18, 15, 18, 1],
      ["Library", 34, 38, 18, 15, 14, 2],
      ["Innovation hall", 60, 38, 16, 17, 22, 0],
      ["West residences", 8, 63, 15, 17, 24, 0],
      ["Research tower", 31, 64, 17, 16, 38, 1],
      ["East residences", 57, 65, 19, 15, 28, 2],
    ]) {
      const o = building(n, x, y, w, d, h, s);
      if (n === "Research tower") tier(o, x + 3, y + 3, w - 6, d - 6, h + 12);
    }
    for (let x = 6; x < 122; x += 14)
      canopy("Promenade canopy", x, 19, 5, 3, 4, 0.45);
    for (let x = 82; x < 122; x += 12)
      canopy("Park grove", x, 76, 5, 6, 7, 0.85);
    for (let y = 38; y < 77; y += 12)
      canopy("Courtyard hedge", 26, y, 3, 7, 3, 0.7);
    source("Quayside CO", 3.5, 26.5, 124.5, 26.5);
    source("Campus service lane CO", 80.5, 34.5, 80.5, 73.5, 7.5);
  } else if (id === "campus") {
    const west = building("West engineering wing", 8, 58, 22, 23, 18, 1);
    tier(west, 11, 62, 16, 15, 25);
    const east = building("East laboratory wing", 83, 58, 24, 23, 18, 1);
    tier(east, 87, 62, 16, 15, 25);
    building("Auditorium", 36, 76, 35, 14, 11, 2);
    building("Research pavilion", 39, 53, 14, 12, 10, 0);
    building("Studio pavilion", 61, 53, 14, 12, 10, 0);
    // Air passage above bare ground; no unsupported layered road below a building column.
    building("Skywalk west pier", 31, 66, 2, 4, 8, 2);
    const bridge = add("building", "Pedestrian skywalk", 31, 66, 50, 4, 10, {
      base: 8,
      group: next,
      building_type: 3,
      envelope: envelope(0.12),
    });
    add("building", "Skywalk east pier", 79, 66, 2, 4, 8, {
      group: bridge.group,
      building_type: 3,
      envelope: envelope(0.12),
    });
    for (let x = 8; x < 119; x += 12)
      canopy("Street planting", x, 46, 5, 3, 4, 0.6);
    for (const [x, y] of [
      [3, 60],
      [3, 72],
      [110, 60],
      [110, 72],
      [46, 70],
      [63, 70],
    ])
      canopy("Campus grove", x, y, 5, 5, 6, 0.9);
    source("Campus avenue CO", 2.5, 39.5, 124.5, 39.5, 9);
  } else {
    for (const [x, y, w, d, h, s] of [
      [8, 56, 23, 15, 12, 0],
      [41, 57, 19, 17, 18, 1],
      [82, 57, 22, 16, 15, 2],
      [8, 80, 18, 12, 19, 2],
      [40, 81, 21, 11, 25, 0],
      [83, 80, 24, 12, 21, 1],
    ]) {
      const o = building("Stepped urban block", x, y, w, d, h, s);
      tier(o, x + 4, y + 3, w - 8, d - 5, h + 10);
    }
    const a = building("Mixed use frontage", 9, 31, 22, 13, 13, 1);
    tier(a, 13, 34, 14, 8, 23);
    building("Community hall", 42, 33, 16, 10, 9, 2);
    building("Market arcade", 85, 31, 24, 13, 12, 0);
    for (let x = 5; x < 115; x += 13)
      canopy("Boulevard hedge", x, 47, 6, 2, 3, 0.65);
    for (const [x, y] of [
      [35, 58],
      [66, 60],
      [73, 77],
      [33, 81],
      [64, 34],
      [76, 34],
      [9, 18],
      [45, 19],
      [81, 18],
    ])
      canopy("Plant canyon canopy", x, y, 4, 7, 6, 1.1);
    source("Urban canyon CO", 1.5, 51.5, 117.5, 51.5, 11.456);
    source("Local street south CO", 69.5, 29.5, 69.5, 49.5, 6);
    source("Local street north CO", 69.5, 56.5, 69.5, 91.5, 6);
  }
  // Ground areas are clipped against solid columns and previously placed tiles.
  const blocked = solidColumns(raw),
    occupied = new Set(),
    nx = raw.domain.lx;
  function ground(type, name, x, y, w, d, surface_type, extra = {}) {
    const cells = [];
    for (let j = y; j < y + d; j++)
      for (let i = x; i < x + w; i++) {
        const key = j * nx + i;
        if (!blocked[key] && !occupied.has(key)) {
          cells.push({ i, j });
          occupied.add(key);
        }
      }
    const merged = [],
      active = new Map();
    for (const run of mergeCellRows(cells)) {
      const key = run.i0 + ":" + run.i1,
        prev = active.get(key);
      if (prev && prev.j + prev.d === run.j) prev.d++;
      else {
        const rect = { i: run.i0, j: run.j, w: run.i1 - run.i0, d: 1 };
        merged.push(rect);
        active.set(key, rect);
      }
    }
    for (const rect of merged)
      add(type, name, rect.i, rect.j, rect.w, rect.d, 1, {
        surface_type: type === "soil" ? 1 : surface_type,
        ...(type === "soil" ? { soil_type: surface_type } : {}),
        ...extra,
      });
  }
  const pave = (name, x, y, w, d, s = 5, extra = {}) =>
    ground("pavement", name, x, y, w, d, s, extra);
  const grass = (name, x, y, w, d) => ground("vegetation", name, x, y, w, d, 3);
  if (id === "riverside") {
    ground("water", "River channel", 0, 0, 128, 14, 2, {
      water_temperature: 290,
    });
    pave("Riverside promenade", 0, 14, 128, 8, 5);
    pave("Quayside avenue", 0, 23, 128, 8, 2);
    pave("Service lane", 78, 31, 5, 53, 2);
    pave("Pocket running track", 86, 36, 36, 17, 13);
    pave("Park tennis court", 98, 57, 24, 17, 15);
    pave("Timber deck", 85, 57, 10, 15, 6);
    for (let y = 34; y <= 84; y += 25) pave("Campus footpath", 3, y, 74, 3, 5);
    ground("soil", "Rain garden", 84, 76, 40, 8, 3);
  } else if (id === "campus") {
    pave("Running stadium", 5, 6, 45, 26, 13);
    pave("Sports field", 56, 6, 36, 26, 14);
    pave("Tennis courts", 98, 6, 25, 26, 15);
    pave("Campus avenue", 0, 36, 128, 8, 2);
    pave("Pedestrian plaza", 34, 50, 45, 23, 5);
    ground("water", "Reflection pool", 111, 56, 10, 26, 1, {
      water_temperature: 291,
    });
    ground("soil", "Ecology garden", 5, 85, 26, 7, 4);
    pave("West pathway", 3, 52, 29, 3, 5);
    pave("East pathway", 82, 52, 40, 3, 5);
    pave("North pathway", 3, 92, 119, 2, 5);
  } else {
    pave("Urban boulevard", 0, 50, 120, 6, 2);
    pave("Cross street", 67, 26, 6, 70, 2);
    ground("water", "Linear water garden", 4, 4, 110, 7, 2, {
      water_temperature: 289,
    });
    pave("Waterfront walk", 3, 12, 114, 3, 5);
    pave("Community sports pitch", 5, 19, 28, 9, 14);
    pave("Timber plaza", 39, 18, 23, 12, 6);
    pave("Market square", 77, 18, 35, 10, 5);
    ground("soil", "Community garden beds", 75, 76, 5, 17, 4);
    pave("North sidewalk", 3, 75, 112, 3, 5);
    pave("South sidewalk", 3, 45, 114, 2, 5);
  }
  grass("Urban lawns", 0, 0, raw.domain.lx, raw.domain.ly);
  // The metadata are explicit modelling defaults, not geographic coordinates of a real site.
  return validateScene(raw);
}
