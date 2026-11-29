// ©Han Jiao — procedural markings in object coordinates, never additional terrain.
export const SURFACE_CATALOG = [
  {
    id: "track",
    type: "pavement",
    surface_type: 13,
    key: "pavement_13",
    pattern: "auto",
    base: "#bb6255",
  },
  {
    id: "pitch",
    type: "pavement",
    surface_type: 14,
    key: "pavement_14",
    pattern: "auto",
    base: "#5b9467",
  },
  {
    id: "tennis",
    type: "pavement",
    surface_type: 15,
    key: "pavement_15",
    pattern: "auto",
    base: "#c98059",
  },
  {
    id: "road",
    type: "pavement",
    surface_type: 2,
    key: "pavement_2",
    pattern: "auto",
    base: "#485966",
  },
  {
    id: "stone",
    type: "pavement",
    surface_type: 5,
    key: "pavement_5",
    pattern: "auto",
    base: "#b6a589",
  },
  {
    id: "wood",
    type: "pavement",
    surface_type: 8,
    key: "pavement_8",
    pattern: "auto",
    base: "#a58460",
  },
  {
    id: "grass",
    type: "vegetation",
    surface_type: 3,
    key: "vegetation_3",
    pattern: "auto",
    base: "#86b46e",
  },
  {
    id: "water",
    type: "water",
    surface_type: 1,
    key: "water_1",
    pattern: "auto",
    base: "#67a6c2",
  },
  {
    id: "soil",
    type: "soil",
    surface_type: 1,
    key: "soil_1",
    pattern: "auto",
    base: "#bc976b",
  },
  {
    id: "mix",
    type: "pavement",
    surface_type: 1,
    key: "pavement_1",
    pattern: "auto",
    base: "#889797",
  },
  {
    id: "concrete",
    type: "pavement",
    surface_type: 3,
    key: "pavement_3",
    pattern: "auto",
    base: "#9faeb0",
  },
  {
    id: "sett",
    type: "pavement",
    surface_type: 4,
    key: "pavement_4",
    pattern: "auto",
    base: "#aa9d86",
  },
  {
    id: "cobble",
    type: "pavement",
    surface_type: 6,
    key: "pavement_6",
    pattern: "auto",
    base: "#a49e8d",
  },
  {
    id: "metal",
    type: "pavement",
    surface_type: 7,
    key: "pavement_7",
    pattern: "auto",
    base: "#a0b8c6",
  },
  {
    id: "gravel",
    type: "pavement",
    surface_type: 9,
    key: "pavement_9",
    pattern: "auto",
    base: "#b3a891",
  },
  {
    id: "fine-gravel",
    type: "pavement",
    surface_type: 10,
    key: "pavement_10",
    pattern: "auto",
    base: "#c3b696",
  },
  {
    id: "pebble",
    type: "pavement",
    surface_type: 11,
    key: "pavement_11",
    pattern: "auto",
    base: "#b9b09f",
  },
  {
    id: "woodchips",
    type: "pavement",
    surface_type: 12,
    key: "pavement_12",
    pattern: "auto",
    base: "#a98863",
  },
];
export function effectivePattern(o) {
  if (o.pattern && o.pattern !== "auto") return o.pattern;
  return o.type === "pavement"
    ? { 1: "road", 2: "road", 13: "track", 14: "pitch", 15: "tennis" }[
        o.surface_type
      ] || "plain"
    : "plain";
}
export function surfaceTileIcon(preset) {
  const id = preset.id,
    base = preset.base;
  const art =
    id === "track"
      ? '<rect x="9" y="9" width="72" height="44" rx="22"/><rect x="14" y="14" width="62" height="34" rx="17"/><rect x="19" y="19" width="52" height="24" rx="12"/><path d="M44 10v13"/>'
      : id === "pitch"
        ? '<path d="M8 8h74v46H8zM45 8v46M8 19h13v24H8m74-24H69v24h13"/><circle cx="45" cy="31" r="10"/>'
        : id === "tennis"
          ? '<path d="M13 7h64v48H13zM20 7v48M70 7v48M20 18h50M20 44h50M45 18v26M13 31h64"/>'
          : ["road", "mix"].includes(id)
            ? '<path d="M4 12h82M4 50h82"/><path d="M4 31h82" stroke="#f6d68d" stroke-dasharray="10 7"/>'
            : ["stone", "sett", "cobble", "concrete"].includes(id)
              ? '<path d="M0 15h90M0 30h90M0 45h90M22 0v15m22 0v15m22-30v15M22 30v15m22 0v15m22-30v15"/>'
              : ["wood", "woodchips"].includes(id)
                ? '<path d="M0 12h90M0 24h90M0 36h90M0 48h90m-70 0v12M65 0v12M35 24v12"/>'
                : id === "water"
                  ? '<path d="M8 19q8-7 16 0t16 0m14 12q8-7 16 0t16 0M8 46q8-7 16 0t16 0"/>'
                  : id === "grass"
                    ? '<path d="m14 28 3-10 4 8m20 21 3-10 4 8m14-16 3-10 4 8"/>'
                    : '<path d="m15 17 4 2m29 12 3-2m18 19 4 2m-52-4 2 1"/>';
  return `<svg viewBox="0 0 90 62" aria-hidden="true"><rect x="1" y="1" width="88" height="60" rx="7" fill="${base}"/><path d="M1 21h88M1 41h88M23 1v60M45 1v60M67 1v60" stroke="#132e3428"/><g fill="none" stroke="#fcf3df" stroke-opacity=".87" stroke-width="1.4">${art}</g></svg>`;
}
export function paintSurfaceMarkings(ctx, o, project) {
  const pattern = effectivePattern(o);
  if (pattern === "plain") return;
  const wide = o.w >= o.d,
    L = wide ? o.w : o.d,
    W = wide ? o.d : o.w;
  const p = (u, v) =>
    wide ? project(o.x + u, o.y + v) : project(o.x + v, o.y + u);
  const trace = (pts, stroke = "#fff4dfbd", line = 1.1, fill = null) => {
    ctx.beginPath();
    pts.forEach((v, i) =>
      i ? ctx.lineTo(...p(...v)) : ctx.moveTo(...p(...v)),
    );
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = line;
      ctx.stroke();
    }
  };
  const rect = (x, y, w, h, c = "#fff4dfbd", line = 1.1, fill = null) =>
    trace(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
        [x, y],
      ],
      c,
      line,
      fill,
    );
  const ellipse = (cx, cy, rx, ry) =>
    Array.from({ length: 65 }, (_, i) => [
      cx + rx * Math.cos((i * Math.PI) / 32),
      cy + ry * Math.sin((i * Math.PI) / 32),
    ]);
  const ink = Math.max(
    0.8,
    Math.min(1.7, Math.hypot(...p(L, 0).map((v, i) => v - p(0, 0)[i])) / 450),
  );
  if (pattern === "track") {
    const radius = W * 0.46,
      left = radius + L * 0.025,
      right = L - left;
    const lanes = 5,
      space = radius * 0.085;
    for (let k = 0; k <= lanes; k++) {
      const r = radius - k * space,
        pts = [];
      for (let i = 0; i <= 32; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 32;
        pts.push([right + r * Math.cos(a), W / 2 + r * Math.sin(a)]);
      }
      for (let i = 0; i <= 32; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 32;
        pts.push([left + r * Math.cos(a), W / 2 + r * Math.sin(a)]);
      }
      pts.push(pts[0]);
      trace(pts, "#fff2dfc9", ink);
    }
    trace(
      [
        [L * 0.53, W / 2 - radius],
        [L * 0.53, W / 2 - radius + space * lanes],
      ],
      "#fff8e7",
      ink * 2,
    );
    // Lane numbers align with the face, even when the model is rotated.
    const a = p(L * 0.48, W / 2 - radius),
      u = p(L * 0.48 + 1, W / 2 - radius),
      v = p(L * 0.48, W / 2 - radius + 1);
    ctx.save();
    ctx.transform(
      u[0] - a[0],
      u[1] - a[1],
      a[0] - v[0],
      a[1] - v[1],
      a[0],
      a[1],
    );
    ctx.fillStyle = "#fff5d8";
    ctx.font = `bold ${space * 0.63}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let k = 0; k < lanes; k++)
      ctx.fillText(String(k + 1), 0, -space * (k + 0.5));
    ctx.restore();
  } else if (pattern === "pitch") {
    for (let k = 0; k < 8; k++)
      if (k % 2 === 0) rect((L * k) / 8, 0, L / 8, W, null, 0, "#ffffff0d");
    rect(L * 0.05, W * 0.08, L * 0.9, W * 0.84, "#f3fae2ce", ink);
    trace(
      [
        [L / 2, W * 0.08],
        [L / 2, W * 0.92],
      ],
      "#f3fae2ce",
      ink,
    );
    trace(
      ellipse(L / 2, W / 2, Math.min(L * 0.1, W * 0.18), W * 0.18),
      "#f3fae2ce",
      ink,
    );
    rect(L * 0.05, W * 0.25, L * 0.15, W * 0.5, "#f3fae2ce", ink);
    rect(L * 0.8, W * 0.25, L * 0.15, W * 0.5, "#f3fae2ce", ink);
    rect(L * 0.05, W * 0.38, L * 0.05, W * 0.24, "#f3fae2ce", ink);
    rect(L * 0.9, W * 0.38, L * 0.05, W * 0.24, "#f3fae2ce", ink);
  } else if (pattern === "tennis") {
    rect(L * 0.06, W * 0.08, L * 0.88, W * 0.84, "#fff4dfda", ink);
    trace(
      [
        [L * 0.06, W * 0.2],
        [L * 0.94, W * 0.2],
      ],
      "#fff4dfda",
      ink,
    );
    trace(
      [
        [L * 0.06, W * 0.8],
        [L * 0.94, W * 0.8],
      ],
      "#fff4dfda",
      ink,
    );
    trace(
      [
        [L * 0.28, W * 0.2],
        [L * 0.28, W * 0.8],
      ],
      "#fff4dfda",
      ink,
    );
    trace(
      [
        [L * 0.72, W * 0.2],
        [L * 0.72, W * 0.8],
      ],
      "#fff4dfda",
      ink,
    );
    trace(
      [
        [L * 0.28, W / 2],
        [L * 0.72, W / 2],
      ],
      "#fff4dfda",
      ink,
    );
    trace(
      [
        [L / 2, W * 0.06],
        [L / 2, W * 0.94],
      ],
      "#172f36bb",
      ink * 2,
    );
  } else if (pattern === "road") {
    trace(
      [
        [L * 0.01, W * 0.12],
        [L * 0.99, W * 0.12],
      ],
      "#dfebe6a6",
      ink,
    );
    trace(
      [
        [L * 0.01, W * 0.88],
        [L * 0.99, W * 0.88],
      ],
      "#dfebe6a6",
      ink,
    );
    const dash = Math.max(L / 16, Math.min(W * 0.5, L / 4));
    for (let x = dash * 0.35; x < L - dash * 0.3; x += dash * 1.8)
      trace(
        [
          [x, W * 0.5],
          [Math.min(L - dash * 0.3, x + dash), W * 0.5],
        ],
        "#ffe0a6d4",
        ink * 1.4,
      );
  }
}
