// ©Han Jiao — shared grid rules for interaction, previews and exports.
import { envelopeKey } from "./building-physics.mjs";
const gridError = (code) => {
  const e = new Error(code);
  e.code = code;
  throw e;
};
const tidy = (n) => +n.toFixed(10);
export const isSolid = (o) => o.type === "building" || o.type === "cylinder";
export const SURFACE_TYPES = ["pavement", "vegetation", "water", "soil"];
export const isSurface = (o) =>
  SURFACE_TYPES.includes(typeof o === "string" ? o : o.type);
export const isCanopy = (o) => ["hedge", "tree"].includes(o.type);
export const MATERIAL_DEFAULTS = {
  building_type: 1,
  z0_wall: 0.01,
  z0_roof: 0.01,
  z0h_wall: 0.001,
  z0h_roof: 0.001,
  emissivity_wall: 0.9,
  emissivity_roof: 0.9,
};
export function physicsKey(o) {
  if (isSolid(o))
    return JSON.stringify([
      ...Object.keys(MATERIAL_DEFAULTS).map(
        (k) => o[k] ?? MATERIAL_DEFAULTS[k],
      ),
      ...(o.envelope ? [envelopeKey(o)] : []),
    ]);
  if (isSurface(o))
    return JSON.stringify([
      o.type,
      o.surface_type,
      o.type === "water" ? o.water_temperature : o.soil_type,
    ]);
  if (o.type === "source") return JSON.stringify([o.flux]);
  // An identical LAD profile moved vertically keeps its material colour.
  return JSON.stringify(
    o.profile
      ? o.profile.map(([z, v]) => [tidy(z - o.base), v])
      : [o.lad ?? 0.8],
  );
}
export function cellBounds(o, d) {
  return [
    Math.ceil(o.x / d.dx - 0.5 - 1e-9),
    Math.ceil((o.x + o.w) / d.dx - 0.5 - 1e-9),
    Math.ceil(o.y / d.dy - 0.5 - 1e-9),
    Math.ceil((o.y + o.d) / d.dy - 0.5 - 1e-9),
    o.base === 0 ? 0 : Math.ceil(o.base / d.dz + 0.5 - 1e-9),
    Math.ceil(o.h / d.dz + 0.5 - 1e-9),
  ];
}
export function collisionPairs(scene) {
  const d = scene.domain,
    objects = scene.objects,
    pairs = [];
  const bounds = new Map(
    objects
      .filter((o) => o.type !== "source")
      .map((o) => [o.id, cellBounds(o, d)]),
  );
  const sources = new Map(
    objects
      .filter((o) => o.type === "source")
      .map((o) => [
        o.id,
        new Set(sourceCells(o, d).map((c) => `${c.i},${c.j}`)),
      ]),
  );
  for (let u = 0; u < objects.length; u++)
    for (let v = u + 1; v < objects.length; v++) {
      let a = objects[u],
        b = objects[v];
      if (a.type === "source" || b.type === "source") {
        // Emissions are a boundary condition on a surface, not another terrain material.
        if (a.type !== "source") [a, b] = [b, a];
        const cells = sources.get(a.id);
        if (b.type === "source") {
          if ([...cells].some((k) => sources.get(b.id).has(k)))
            pairs.push([a, b]);
        } else if (isSolid(b)) {
          const q = bounds.get(b.id);
          if (
            [...cells].some((k) => {
              const [i, j] = k.split(",").map(Number);
              return (
                i >= q[0] &&
                i < q[1] &&
                j >= q[2] &&
                j < q[3] &&
                footprintContains(b, (i + 0.5) * d.dx, (j + 0.5) * d.dy)
              );
            })
          )
            pairs.push([a, b]);
        }
        continue;
      }
      const A = bounds.get(a.id),
        B = bounds.get(b.id),
        i0 = Math.max(A[0], B[0]),
        i1 = Math.min(A[1], B[1]),
        j0 = Math.max(A[2], B[2]),
        j1 = Math.min(A[3], B[3]);
      if (i0 >= i1 || j0 >= j1) continue;
      const sa = isSurface(a),
        sb = isSurface(b);
      // Surface types describe the ground boundary; canopy volumes may stand over them.
      if (sa !== sb && !(isSolid(a) || isSolid(b))) continue;
      if (!sa && !sb && Math.max(A[4], B[4]) >= Math.min(A[5], B[5])) continue;
      let found = false;
      for (let j = j0; j < j1 && !found; j++)
        for (let i = i0; i < i1 && !found; i++)
          if (
            footprintContains(a, (i + 0.5) * d.dx, (j + 0.5) * d.dy) &&
            footprintContains(b, (i + 0.5) * d.dx, (j + 0.5) * d.dy)
          )
            found = true;
      if (found) pairs.push([a, b]);
    }
  return pairs;
}
export function resizedHeight(o, delta, d) {
  const h = tidy(
    Math.max(o.base + d.dz, Math.round((o.h + delta) / d.dz) * d.dz),
  );
  const next = { ...o, h };
  if (o.profile)
    next.profile = o.profile.map(([z, v]) => [
      tidy(o.base + ((z - o.base) * (h - o.base)) / (o.h - o.base)),
      v,
    ]);
  return next;
}
// Move one face while anchoring its opposite face. A cell is the minimum size.
export function resizedAxis(o, axis, side, delta, d) {
  if (axis === "z") return resizedHeight(o, delta, d);
  if (
    !["x", "y"].includes(axis) ||
    ![-1, 1].includes(side) ||
    !Number.isFinite(delta)
  )
    gridError("invalidNumber");
  const size = axis === "x" ? "w" : "d",
    step = axis === "x" ? d.dx : d.dy;
  const start = o[axis],
    end = start + o[size],
    edge = side > 0 ? end : start;
  const moved = Math.round((edge + delta) / step) * step;
  return side > 0
    ? { ...o, [size]: tidy(Math.max(start + step, moved) - start) }
    : {
        ...o,
        [axis]: tidy(Math.min(end - step, moved)),
        [size]: tidy(end - Math.min(end - step, moved)),
      };
}
export function cellAt(p, d) {
  return {
    i: Math.max(
      0,
      Math.min(Math.round(d.lx / d.dx) - 1, Math.floor(p.x / d.dx + 1e-9)),
    ),
    j: Math.max(
      0,
      Math.min(Math.round(d.ly / d.dy) - 1, Math.floor(p.y / d.dy + 1e-9)),
    ),
  };
}
export function axisSource(start, end, d, widthCells = 1, axis = "auto") {
  const a = cellAt(start, d),
    b = cellAt(end, d);
  const along =
    axis === "auto"
      ? Math.abs(b.i - a.i) >= Math.abs(b.j - a.j)
        ? "x"
        : "y"
      : axis;
  if (!["x", "y"].includes(along)) gridError("invalidSource");
  if (along === "x") b.j = a.j;
  else b.i = a.i;
  const width =
    Math.max(1, Math.round(widthCells)) * (along === "x" ? d.dy : d.dx);
  return {
    axis: along,
    x: tidy((a.i + 0.5) * d.dx),
    y: tidy((a.j + 0.5) * d.dy),
    x2: tidy((b.i + 0.5) * d.dx),
    y2: tidy((b.j + 0.5) * d.dy),
    width: tidy(width),
  };
}
export function sourceAxis(o) {
  if (Math.abs(o.x2 - o.x) < 1e-8 && Math.abs(o.y2 - o.y) < 1e-8)
    return o.axis === "y" ? "y" : "x";
  return Math.abs(o.y2 - o.y) < 1e-8
    ? "x"
    : Math.abs(o.x2 - o.x) < 1e-8
      ? "y"
      : "legacy";
}
export function sourceCells(o, d) {
  const nx = Math.round(d.lx / d.dx),
    ny = Math.round(d.ly / d.dy),
    axis = sourceAxis(o),
    cells = [];
  if (axis === "legacy") {
    // Older diagonal lines retain their occupied cells, displayed as complete cells.
    const vx = o.x2 - o.x,
      vy = o.y2 - o.y,
      den = vx * vx + vy * vy,
      r = o.width / 2;
    const i0 = Math.max(0, Math.floor((Math.min(o.x, o.x2) - r) / d.dx)),
      i1 = Math.min(nx, Math.ceil((Math.max(o.x, o.x2) + r) / d.dx));
    const j0 = Math.max(0, Math.floor((Math.min(o.y, o.y2) - r) / d.dy)),
      j1 = Math.min(ny, Math.ceil((Math.max(o.y, o.y2) + r) / d.dy));
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        const x = (i + 0.5) * d.dx,
          y = (j + 0.5) * d.dy,
          t = den
            ? Math.max(0, Math.min(1, ((x - o.x) * vx + (y - o.y) * vy) / den))
            : 0;
        if (Math.hypot(x - o.x - t * vx, y - o.y - t * vy) <= r + 1e-9)
          cells.push({ i, j });
      }
    return cells;
  }
  const a = cellAt({ x: o.x, y: o.y }, d),
    b = cellAt({ x: o.x2, y: o.y2 }, d);
  const n = Math.max(1, Math.round(o.width / (axis === "x" ? d.dy : d.dx))),
    half = Math.floor((n - 1) / 2);
  const i0 = axis === "x" ? Math.min(a.i, b.i) : a.i - half,
    i1 = axis === "x" ? Math.max(a.i, b.i) + 1 : i0 + n;
  const j0 = axis === "y" ? Math.min(a.j, b.j) : a.j - half,
    j1 = axis === "y" ? Math.max(a.j, b.j) + 1 : j0 + n;
  for (let j = Math.max(0, j0); j < Math.min(ny, j1); j++)
    for (let i = Math.max(0, i0); i < Math.min(nx, i1); i++)
      cells.push({ i, j });
  return cells;
}
export function dragCuboid(start, end, d, base, thickness) {
  const a = cellAt(start, d),
    b = cellAt(end, d),
    z = Math.round(base / d.dz) * d.dz,
    h = Math.max(d.dz, Math.round(thickness / d.dz) * d.dz);
  return {
    x: tidy(Math.min(a.i, b.i) * d.dx),
    y: tidy(Math.min(a.j, b.j) * d.dy),
    w: tidy((Math.abs(a.i - b.i) + 1) * d.dx),
    d: tidy((Math.abs(a.j - b.j) + 1) * d.dy),
    base: tidy(z),
    h: tidy(z + h),
  };
}
export function footprintContains(o, x, y) {
  if (o.type === "cylinder" || o.type === "tree")
    return (
      ((x - o.x - o.w / 2) / (o.w / 2)) ** 2 +
        ((y - o.y - o.d / 2) / (o.d / 2)) ** 2 <=
      1
    );
  return x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.d;
}
export function solidColumns(scene) {
  const d = scene.domain,
    nx = Math.round(d.lx / d.dx),
    ny = Math.round(d.ly / d.dy),
    mask = new Uint8Array(nx * ny);
  for (const o of scene.objects.filter(isSolid)) {
    const [, , , , k0, k1] = cellBounds(o, d);
    if (Math.max(0, k0) >= Math.min(d.nz + 1, k1)) continue;
    for (
      let j = Math.max(0, Math.floor(o.y / d.dy));
      j < Math.min(ny, Math.ceil((o.y + o.d) / d.dy));
      j++
    )
      for (
        let i = Math.max(0, Math.floor(o.x / d.dx));
        i < Math.min(nx, Math.ceil((o.x + o.w) / d.dx));
        i++
      )
        if (footprintContains(o, (i + 0.5) * d.dx, (j + 0.5) * d.dy))
          mask[j * nx + i] = 1;
  }
  return mask;
}
export function mergeCellRows(cells) {
  const rows = new Map();
  for (const { i, j } of cells) {
    if (!rows.has(j)) rows.set(j, []);
    rows.get(j).push(i);
  }
  const runs = [];
  for (const [j, indices] of rows) {
    indices.sort((a, b) => a - b);
    let i0 = indices[0],
      last = i0;
    for (let n = 1; n <= indices.length; n++) {
      if (indices[n] === last + 1) {
        last = indices[n];
        continue;
      }
      runs.push({ j, i0, i1: last + 1 });
      i0 = indices[n];
      last = i0;
    }
  }
  return runs;
}
export function cylinderFaces(o, d) {
  const cells = [];
  for (
    let j = Math.max(0, Math.floor(o.y / d.dy));
    j < Math.ceil((o.y + o.d) / d.dy);
    j++
  )
    for (
      let i = Math.max(0, Math.floor(o.x / d.dx));
      i < Math.ceil((o.x + o.w) / d.dx);
      i++
    )
      if (footprintContains(o, (i + 0.5) * d.dx, (j + 0.5) * d.dy))
        cells.push({ i, j });
  const keys = new Set(cells.map(({ i, j }) => `${i},${j}`)),
    faces = [];
  for (const { j, i0, i1 } of mergeCellRows(cells)) {
    const x = i0 * d.dx,
      X = i1 * d.dx,
      y = j * d.dy,
      Y = y + d.dy;
    faces.push({
      axis: "z",
      normal: 1,
      value: o.h,
      shade: 1.15,
      points: [
        [x, y, o.h],
        [X, y, o.h],
        [X, Y, o.h],
        [x, Y, o.h],
      ],
    });
  }
  for (const { i, j } of cells) {
    const x = i * d.dx,
      X = x + d.dx,
      y = j * d.dy,
      Y = y + d.dy,
      b = o.base,
      h = o.h;
    if (!keys.has(`${i - 1},${j}`))
      faces.push({
        axis: "x",
        normal: -1,
        value: x,
        shade: 0.75,
        points: [
          [x, y, b],
          [x, Y, b],
          [x, Y, h],
          [x, y, h],
        ],
      });
    if (!keys.has(`${i + 1},${j}`))
      faces.push({
        axis: "x",
        normal: 1,
        value: X,
        shade: 0.9,
        points: [
          [X, y, b],
          [X, Y, b],
          [X, Y, h],
          [X, y, h],
        ],
      });
    if (!keys.has(`${i},${j - 1}`))
      faces.push({
        axis: "y",
        normal: -1,
        value: y,
        shade: 0.85,
        points: [
          [x, y, b],
          [X, y, b],
          [X, y, h],
          [x, y, h],
        ],
      });
    if (!keys.has(`${i},${j + 1}`))
      faces.push({
        axis: "y",
        normal: 1,
        value: Y,
        shade: 0.7,
        points: [
          [x, Y, b],
          [X, Y, b],
          [X, Y, h],
          [x, Y, h],
        ],
      });
  }
  return faces;
}
export function moveGeometry(o, dx, dy, dz = 0) {
  const moved = { ...o, x: tidy(o.x + dx), y: tidy(o.y + dy) };
  if (o.type === "source") {
    moved.x2 = tidy(o.x2 + dx);
    moved.y2 = tidy(o.y2 + dy);
  } else {
    moved.base = tidy(o.base + dz);
    moved.h = tidy(o.h + dz);
    if (o.profile) moved.profile = o.profile.map(([z, v]) => [tidy(z + dz), v]);
  }
  return moved;
}
export function validateProfile(points) {
  if (
    !Array.isArray(points) ||
    points.length < 2 ||
    points.length > 10000 ||
    points.some(
      (p, i) =>
        !Array.isArray(p) ||
        p.length !== 2 ||
        p.some((v) => !Number.isFinite(v)) ||
        p[0] < 0 ||
        p[1] < 0 ||
        p[1] > 100 ||
        (i && p[0] <= points[i - 1][0]),
    )
  )
    gridError("invalidLad");
  return points.map((p) => [...p]);
}
export function parseLadText(text, o, d) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    const lines = text
      .trim()
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    data = lines.map((s) =>
      s
        .split(/[\s,;]+/)
        .filter(Boolean)
        .map(Number),
    );
    if (data.every((row) => row.length === 1)) data = data.map((row) => row[0]);
  }
  if (!Array.isArray(data)) gridError("invalidLad");
  if (data.every((x) => typeof x === "number")) {
    const levels = [];
    if (o.base === 0) levels.push(0);
    for (
      let k = Math.max(1, Math.ceil(o.base / d.dz + 0.5));
      levels.length < data.length;
      k++
    )
      levels.push(tidy((k - 0.5) * d.dz));
    data = data.map((v, k) => [levels[k], v]);
  }
  return validateProfile(data);
}
export function materialColor(o, shade = 1, alpha = 1) {
  if (typeof o === "string") o = { type: o };
  if (o.type === "source") return `rgba(251,156,79,${alpha})`;
  const key = physicsKey(o);
  let hash = 2166136261;
  for (const c of key) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619) >>> 0;
  if (o.type === "pavement") {
    // Recognisable material families; parameter changes still determine base colour.
    const palette = {
      1: [208, 12, 47],
      2: [208, 14, 36],
      3: [205, 9, 61],
      4: [33, 17, 58],
      5: [29, 21, 58],
      6: [35, 12, 56],
      7: [207, 16, 62],
      8: [31, 35, 47],
      9: [37, 19, 56],
      10: [36, 21, 60],
      11: [34, 14, 58],
      12: [30, 32, 48],
      13: [9, 39, 51],
      14: [109, 30, 43],
      15: [19, 45, 49],
    };
    const [h, s, l] = palette[o.surface_type] || palette[1];
    return `hsla(${h + (hash % 9) - 4},${s + (hash % 5)}%,${Math.min(88, Math.max(15, (l + (hash % 7) - 3) * shade))}%,${alpha})`;
  }
  const solid = isSolid(o),
    hue =
      (solid
        ? 195
        : o.type === "water"
          ? 195
          : o.type === "pavement"
            ? 25
            : o.type === "soil"
              ? 20
              : 85) +
      (hash % (solid ? 90 : isSurface(o) ? 24 : 76)),
    sat = solid ? 32 + (hash % 22) : 32 + (hash % 27),
    light = (solid ? 58 : 42) + (hash % 13);
  return `hsla(${hue},${sat}%,${Math.min(88, Math.max(15, light * shade))}%,${alpha})`;
}
