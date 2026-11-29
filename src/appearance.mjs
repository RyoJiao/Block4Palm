import { paintSurfaceMarkings } from "./surface-art.mjs";
// ©Han Jiao — display-only voxel materials, occlusion and emission symbols.
import {
  isSolid,
  isSurface,
  materialColor,
  sourceCells,
} from "./grid-tools.mjs";
import { pointInPoly } from "./geometry.mjs";

const noiseAt = (a, b, c = 0) => {
  let n =
    Math.imul(a | 0, 73856093) ^
    Math.imul(b | 0, 19349663) ^
    Math.imul(c | 0, 83492791);
  n = Math.imul(n ^ (n >>> 16), 2246822519);
  return (n >>> 0) / 4294967296;
};
const polygon2 = (ctx, p, fill, stroke, width = 1) => {
  ctx.beginPath();
  p.forEach((v, i) => (i ? ctx.lineTo(...v) : ctx.moveTo(...v)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
};
export function faceBounds(f) {
  return {
    left: Math.min(...f.p.map((v) => v[0])),
    right: Math.max(...f.p.map((v) => v[0])),
    top: Math.min(...f.p.map((v) => v[1])),
    bottom: Math.max(...f.p.map((v) => v[1])),
  };
}
const cross2 = (a, b, c) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function convexIntersection(a, b) {
  let result = a;
  const area = b.reduce(
      (v, p, i) =>
        v + p[0] * b[(i + 1) % b.length][1] - p[1] * b[(i + 1) % b.length][0],
      0,
    ),
    sign = Math.sign(area) || 1;
  for (let n = 0; n < b.length && result.length; n++) {
    const c = b[n],
      d = b[(n + 1) % b.length],
      input = result;
    result = [];
    for (let i = 0; i < input.length; i++) {
      const p = input[i],
        q = input[(i + 1) % input.length],
        dp = sign * cross2(c, d, p),
        dq = sign * cross2(c, d, q);
      if (dp >= -1e-8) result.push(p);
      if (dp > 0 !== dq > 0 && Math.abs(dp - dq) > 1e-10) {
        const t = dp / (dp - dq);
        result.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
  }
  return result;
}
export function prepareDisplayFaces(faces) {
  return faces.map((f) => ({ ...f, bounds: faceBounds(f) }));
}
export function depthAt(f, x, y, projection) {
  if (f.axis === "tree") return f.depth;
  const p = projection.onFace(x, y, f);
  return p ? projection.depth(p.x, p.y, p.z) : f.depth;
}
// Sort overlapping projected faces by depth at their actual shared screen area.
// Average-depth sorting alone can put a large distant wall over a nearer object.
export function orderDisplayFaces(input, projection, view) {
  const faces = prepareDisplayFaces(input);
  if (view === "2d")
    return faces.sort((a, b) => (a.value || 0) - (b.value || 0));
  faces.sort((a, b) => a.depth - b.depth);
  const next = faces.map(() => []),
    incoming = new Uint32Array(faces.length);
  for (let i = 0; i < faces.length; i++)
    for (let j = i + 1; j < faces.length; j++) {
      const a = faces[i],
        b = faces[j],
        A = a.bounds,
        B = b.bounds;
      if (
        A.right <= B.left + 0.1 ||
        B.right <= A.left + 0.1 ||
        A.bottom <= B.top + 0.1 ||
        B.bottom <= A.top + 0.1
      )
        continue;
      if (a.axis === "tree" || b.axis === "tree") continue;
      const p = convexIntersection(a.p, b.p);
      if (p.length < 3) continue;
      const area = Math.abs(
        p.reduce(
          (v, q, k) =>
            v +
            q[0] * p[(k + 1) % p.length][1] -
            q[1] * p[(k + 1) % p.length][0],
          0,
        ),
      );
      if (area < 0.3) continue;
      const x = p.reduce((v, q) => v + q[0], 0) / p.length,
        y = p.reduce((v, q) => v + q[1], 0) / p.length;
      const difference =
        depthAt(a, x, y, projection) - depthAt(b, x, y, projection);
      if (Math.abs(difference) < 1e-7) continue;
      const back = difference < 0 ? i : j,
        front = difference < 0 ? j : i;
      next[back].push(front);
      incoming[front]++;
    }
  const result = [],
    done = new Set();
  while (result.length < faces.length) {
    let index = faces.findIndex((_, i) => !done.has(i) && incoming[i] === 0);
    // Degenerate/cyclic projections retain a stable depth order for those faces.
    if (index < 0) index = faces.findIndex((_, i) => !done.has(i));
    done.add(index);
    result.push(faces[index]);
    for (const n of next[index]) incoming[n]--;
  }
  return result;
}
export function pointOccluded(x, y, depth, faces, projection, view = "3d") {
  for (const f of faces) {
    const b = f.bounds || faceBounds(f);
    if (
      x < b.left ||
      x > b.right ||
      y < b.top ||
      y > b.bottom ||
      !pointInPoly(x, y, f.p)
    )
      continue;
    if ((view === "2d" ? f.value : depthAt(f, x, y, projection)) > depth + 1e-6)
      return true;
  }
  return false;
}
// Working-plane guides avoid every object silhouette, even when a guide is in
// front. The object carries its own voxel seams; extra wires would obscure them.
export function visibleLineSegments(a, b, faces, projection) {
  const A = projection.project(...a),
    B = projection.project(...b),
    dx = B[0] - A[0],
    dy = B[1] - A[1],
    cuts = [0, 1];
  for (const f of faces) {
    const box = f.bounds || faceBounds(f);
    if (
      Math.max(A[0], B[0]) < box.left ||
      Math.min(A[0], B[0]) > box.right ||
      Math.max(A[1], B[1]) < box.top ||
      Math.min(A[1], B[1]) > box.bottom
    )
      continue;
    for (let i = 0; i < f.p.length; i++) {
      const p = f.p[i],
        q = f.p[(i + 1) % f.p.length],
        ex = q[0] - p[0],
        ey = q[1] - p[1],
        det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-10) continue;
      const t = ((p[0] - A[0]) * ey - (p[1] - A[1]) * ex) / det,
        u = ((p[0] - A[0]) * dy - (p[1] - A[1]) * dx) / det;
      if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t);
    }
  }
  cuts.sort((a, b) => a - b);
  const result = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const l = cuts[i],
      r = cuts[i + 1];
    if (r - l < 1e-8) continue;
    const t = (l + r) / 2;
    if (faces.some((f) => pointInPoly(A[0] + dx * t, A[1] + dy * t, f.p)))
      continue;
    result.push([
      [A[0] + dx * l, A[1] + dy * l],
      [A[0] + dx * r, A[1] + dy * r],
    ]);
  }
  return result;
}
export function materialPreviewIcon(type) {
  const c =
    type === "building"
      ? ["#c3dcf4", "#83a7c6", "#557c9a"]
      : type === "hedge"
        ? ["#bbdc95", "#7aad78", "#517f5b"]
        : type === "water"
          ? ["#95d8ee", "#68b7d9", "#387b9b"]
          : type === "soil"
            ? ["#ceb28d", "#ad8969", "#7b624f"]
            : type === "vegetation"
              ? ["#b4d797", "#83b474", "#567d51"]
              : ["#a9b7b9", "#748991", "#526770"];
  return `<svg viewBox="0 0 52 48" aria-hidden="true"><path d="M4 14 26 3 48 14 26 25Z" fill="${c[0]}"/><path d="M4 14 26 25 26 45 4 34Z" fill="${c[1]}"/><path d="M26 25 48 14 48 34 26 45Z" fill="${c[2]}"/><path d="M15 8.5 37 19.5M15 19.5 37 8.5M15 19.5V39.5M37 19.5V39.5M4 24 26 35 48 24" fill="none" stroke="#183440" stroke-opacity=".28" stroke-width="1.2"/>${type === "hedge" || type === "vegetation" ? '<path d="m18 14 4-3 4 2-4 3zm10-3 4-2 4 2-4 3z" fill="#e4f2c3"/>' : type === "building" ? '<path d="m9 22 6 3v6l-6-3zm22 9 6-3v6l-6 3z" fill="#d6edf4"/>' : ""}</svg>`;
}
export function paintVoxelFace(ctx, f, projection, domain, options = {}) {
  const o = f.object,
    solid = isSolid(o),
    surface = isSurface(o),
    plant = o.type === "hedge" || o.type === "tree" || o.type === "vegetation",
    source = o.type === "source";
  polygon2(ctx, f.p, f.fill, null);
  if (!options.materials || f.axis === "tree") {
    polygon2(ctx, f.p, null, f.stroke, f.line);
    return;
  }
  const uv = f.points.map((p) =>
    f.axis === "z"
      ? [p[0], p[1]]
      : f.axis === "x"
        ? [p[1], p[2]]
        : [p[0], p[2]],
  );
  const u0 = Math.min(...uv.map((p) => p[0])),
    u1 = Math.max(...uv.map((p) => p[0])),
    v0 = Math.min(...uv.map((p) => p[1])),
    v1 = Math.max(...uv.map((p) => p[1]));
  const world = (u, v) =>
    f.axis === "z"
      ? [u, v, f.value]
      : f.axis === "x"
        ? [f.value, u, v]
        : [u, f.value, v];
  const project = (u, v) => projection.project(...world(u, v));
  const du = f.axis === "x" ? domain.dy : domain.dx,
    dv = f.axis === "z" ? domain.dy : domain.dz;
  const A = project(0, 0),
    U = project(du, 0),
    V = project(0, dv),
    pu = Math.hypot(U[0] - A[0], U[1] - A[1]),
    pv = Math.hypot(V[0] - A[0], V[1] - A[1]);
  if (pu < 0.05 || pv < 0.05) {
    polygon2(ctx, f.p, null, f.stroke, f.line);
    return;
  }
  ctx.save();
  ctx.beginPath();
  f.p.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
  ctx.closePath();
  ctx.clip();
  const rect = (u, v, w, h, fill, stroke = null, width = 0.6) =>
    polygon2(
      ctx,
      [
        project(u, v),
        project(u + w, v),
        project(u + w, v + h),
        project(u, v + h),
      ],
      fill,
      stroke,
      width,
    );
  const strokeLine = (u, v, x, y, c, width = 0.6) => {
    ctx.beginPath();
    ctx.moveTo(...project(u, v));
    ctx.lineTo(...project(x, y));
    ctx.strokeStyle = c;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  let su = du * Math.max(1, Math.ceil(15 / pu)),
    sv = dv * Math.max(1, Math.ceil(15 / pv));
  const count = ((u1 - u0) / su) * ((v1 - v0) / sv);
  if (count > 2400) {
    const m = Math.ceil(Math.sqrt(count / 2400));
    su *= m;
    sv *= m;
  }
  for (let j = Math.floor(v0 / sv); j < Math.ceil(v1 / sv); j++)
    for (let i = Math.floor(u0 / su); i < Math.ceil(u1 / su); i++) {
      const u = i * su,
        v = j * sv,
        center = project(u + su * 0.5, v + sv * 0.5),
        n = noiseAt(i, j, Math.round(f.value / Math.min(du, dv)));
      const width = options.width ?? Infinity,
        height = options.height ?? Infinity;
      if (
        center[0] < (-pu * su) / du ||
        center[0] > width + (pu * su) / du ||
        center[1] < (-pv * sv) / dv ||
        center[1] > height + (pv * sv) / dv
      )
        continue;
      if (source) {
        rect(u + su * 0.08, v + sv * 0.12, su * 0.84, sv * 0.76, "#ffd79566");
        rect(u + su * 0.3, v + sv * 0.26, su * 0.4, sv * 0.48, "#fff0bf9a");
      } else if (solid) {
        if (f.axis === "z") {
          rect(
            u + su * 0.08,
            v + sv * 0.08,
            su * 0.84,
            sv * 0.84,
            "#ffffff08",
            "#17384a24",
            0.6,
          );
          strokeLine(
            u + su * 0.14,
            v + sv * 0.84,
            u + su * 0.86,
            v + sv * 0.84,
            "#e5f3fa50",
            0.85,
          );
          if (
            o.envelope &&
            f.normal !== -1 &&
            o.envelope.window_fraction_roof > 0
          ) {
            const side = Math.sqrt(o.envelope.window_fraction_roof),
              x = u + (su * (1 - side)) / 2,
              y = v + (sv * (1 - side)) / 2;
            rect(x, y, su * side, sv * side, "#345f7899", "#d7e9e88c", 0.7);
          }
        } else if (o.envelope) {
          const fraction = o.envelope.window_fraction_wall,
            side = Math.sqrt(fraction);
          if (fraction > 0) {
            const x = u + (su * (1 - side)) / 2,
              y = v + (sv * (1 - side)) / 2;
            rect(x, y, su * side, sv * side, "#203f528f");
            rect(
              x,
              y + sv * side * 0.62,
              su * side,
              sv * side * 0.25,
              "#d1e8ea80",
            );
          }
          strokeLine(
            u + su * 0.12,
            v + sv * 0.12,
            u + su * 0.88,
            v + sv * 0.12,
            "#e6f2f537",
            0.7,
          );
        } else {
          rect(
            u + su * 0.19,
            v + sv * 0.22,
            su * 0.62,
            sv * 0.6,
            n > 0.88 ? "#ffe1a980" : "#18394b60",
          );
          rect(
            u + su * 0.23,
            v + sv * 0.55,
            su * 0.54,
            sv * 0.22,
            n > 0.88 ? "#fff0ceaa" : "#c7e3ed7a",
          );
          strokeLine(
            u + su * 0.18,
            v + sv * 0.18,
            u + su * 0.83,
            v + sv * 0.18,
            "#e6f2f563",
            0.8,
          );
        }
      } else if (plant) {
        rect(
          u + su * 0.08,
          v + sv * 0.1,
          su * 0.82,
          sv * 0.8,
          n > 0.5 ? "#163d281a" : "#ecf4ad19",
        );
        rect(
          u + su * (0.2 + n * 0.15),
          v + sv * 0.35,
          su * 0.2,
          sv * 0.18,
          "#c7e6a45a",
        );
        rect(
          u + su * 0.52,
          v + sv * (0.18 + n * 0.25),
          su * 0.24,
          sv * 0.23,
          "#264d332d",
        );
        if (surface) {
          strokeLine(
            u + su * 0.3,
            v + sv * 0.6,
            u + su * 0.3,
            v + sv * 0.8,
            "#31573966",
            1,
          );
          strokeLine(
            u + su * 0.3,
            v + sv * 0.7,
            u + su * 0.18,
            v + sv * 0.8,
            "#31573966",
            1,
          );
        }
      } else if (o.type === "water") {
        rect(
          u + su * 0.07,
          v + sv * 0.07,
          su * 0.86,
          sv * 0.86,
          n > 0.45 ? "#a8f1ed12" : "#164f811b",
        );
        strokeLine(
          u + su * 0.15,
          v + sv * (0.3 + n * 0.2),
          u + su * 0.55,
          v + sv * (0.3 + n * 0.2),
          "#dcfffb88",
          1.2,
        );
        strokeLine(
          u + su * 0.52,
          v + sv * 0.72,
          u + su * 0.82,
          v + sv * 0.72,
          "#bcebf359",
          0.8,
        );
      } else if (o.type === "soil") {
        rect(
          u + su * 0.07,
          v + sv * 0.07,
          su * 0.86,
          sv * 0.86,
          n > 0.5 ? "#f3d6a215" : "#5e42251c",
        );
        rect(
          u + su * (0.16 + n * 0.26),
          v + sv * 0.3,
          su * 0.1,
          sv * 0.09,
          "#e0c09577",
        );
        rect(u + su * 0.66, v + sv * 0.7, su * 0.08, sv * 0.08, "#4b382655");
      } else if (o.type === "pavement") {
        const wood = o.surface_type === 8,
          stone = [4, 5, 6].includes(o.surface_type);
        rect(
          u + su * 0.05,
          v + sv * 0.05,
          su * 0.9,
          sv * 0.9,
          n > 0.5 ? "#e7ecf20b" : "#14283112",
        );
        if (o.surface_type === 7) {
          for (let k = 0; k < 3; k++)
            strokeLine(
              u + su * (0.12 + k * 0.24),
              v + sv * 0.2,
              u + su * (0.25 + k * 0.24),
              v + sv * 0.4,
              "#deebed91",
              1.1,
            );
          rect(u + su * 0.12, v + sv * 0.76, su * 0.07, sv * 0.07, "#24455275");
          rect(u + su * 0.8, v + sv * 0.12, su * 0.07, sv * 0.07, "#24455275");
        } else if ([9, 10, 11, 12].includes(o.surface_type)) {
          for (let k = 0; k < 4; k++) {
            const x = u + su * (0.12 + noiseAt(i, j, k) * 0.64),
              y = v + sv * (0.12 + noiseAt(j, i, k + 5) * 0.64);
            if (o.surface_type === 12)
              strokeLine(x, y, x + su * 0.17, y + sv * 0.08, "#ecd3aa75", 1.1);
            else
              rect(
                x,
                y,
                su * (o.surface_type === 10 ? 0.05 : 0.12),
                sv * 0.09,
                k % 2 ? "#e0d8bb65" : "#37494744",
              );
          }
        } else if (wood)
          for (let k = 1; k < 4; k++)
            strokeLine(
              u + su * 0.07,
              v + (sv * k) / 4,
              u + su * 0.92,
              v + (sv * k) / 4,
              "#22373d30",
              0.7,
            );
        else if (stone)
          rect(
            u + su * 0.13,
            v + sv * 0.16,
            su * 0.75,
            sv * 0.67,
            "#c8d4d317",
            "#112b3c36",
          );
        else {
          rect(
            u + su * (0.12 + n * 0.3),
            v + sv * 0.3,
            su * 0.055,
            sv * 0.055,
            "#d8e7e666",
          );
          rect(u + su * 0.68, v + sv * 0.71, su * 0.04, sv * 0.04, "#233c4166");
        }
      }
    }
  if (surface && f.axis === "z") paintSurfaceMarkings(ctx, o, project);
  // Actual cell seams, shown at integer multiples only when they are sub-pixel.
  const gu = du * Math.max(1, Math.ceil(3.5 / pu)),
    gv = dv * Math.max(1, Math.ceil(3.5 / pv));
  for (let u = Math.ceil((u0 + 1e-8) / gu) * gu; u < u1 - 1e-8; u += gu)
    strokeLine(u, v0, u, v1, source ? "#94532866" : "#102c393b", 0.55);
  for (let v = Math.ceil((v0 + 1e-8) / gv) * gv; v < v1 - 1e-8; v += gv)
    strokeLine(u0, v, u1, v, source ? "#94532866" : "#102c393b", 0.55);
  ctx.restore();
  polygon2(ctx, f.p, null, f.stroke, f.line);
  if (!source) {
    ctx.beginPath();
    ctx.moveTo(...f.p[0]);
    ctx.lineTo(...f.p[1]);
    ctx.strokeStyle = "#effff644";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

export function emissionSeeds(scene, limit = 140) {
  const sources = scene.objects.filter(
      (o) => o.type === "source" && o.flux > 0,
    ),
    groups = sources
      .map((o) => ({ o, cells: sourceCells(o, scene.domain) }))
      .filter((g) => g.cells.length);
  const seeds = [];
  // Round-robin limits are independent of flux: this is not a numerical plume.
  for (let n = 0; seeds.length < limit; n++) {
    let added = false;
    for (const { o, cells } of groups) {
      const take = Math.min(
        cells.length,
        Math.max(1, Math.floor(limit / Math.max(1, groups.length))),
      );
      if (n >= take || seeds.length >= limit) continue;
      const c = cells[Math.floor(((n + 0.5) * cells.length) / take)],
        hash = noiseAt(c.i, c.j, o.id);
      seeds.push({
        sourceId: o.id,
        x: (c.i + 0.5) * scene.domain.dx,
        y: (c.j + 0.5) * scene.domain.dy,
        phase: hash,
        lifetime: 2.5 + hash * 1.6,
      });
      added = true;
    }
    if (!added) break;
  }
  return seeds;
}
export function emissionFrame(seeds, time, domain, options = {}) {
  if (options.reducedMotion || options.enabled === false) return [];
  const rise = Math.min(3, Math.max(1, domain.dz * 4));
  return seeds.map((s) => {
    const age = (((time / s.lifetime + s.phase) % 1) + 1) % 1;
    return {
      sourceId: s.sourceId,
      x: s.x,
      y: s.y,
      z: 0.05 + age * rise,
      alpha: Math.sin(Math.PI * age) * 0.7,
      radius: 1.7 + age * 2.4,
      age,
    };
  });
}
