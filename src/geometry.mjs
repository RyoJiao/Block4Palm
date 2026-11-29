// ©Han Jiao — orthographic 3D camera, invertible at any working elevation.
export function makeProjection(
  domain,
  width,
  height,
  angle,
  zoom,
  view,
  maxH = 12,
  camera = {},
) {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    lx = domain.lx,
    ly = domain.ly;
  const pitch = camera.pitch ?? 0.5,
    a = Math.sin(pitch),
    b = Math.cos(pitch);
  const scale =
    Math.max(
      0.05,
      Math.min(
        (width - Math.min(80, width * 0.2)) /
          (view === "2d" ? lx : Math.abs(c) * lx + Math.abs(s) * ly),
        (height - Math.min(80, height * 0.2)) /
          (view === "2d"
            ? ly
            : Math.abs(a) * (Math.abs(s) * lx + Math.abs(c) * ly) +
              maxH * Math.abs(b)),
      ),
    ) * zoom;
  const ox = width / 2 + (camera.panX || 0),
    oy =
      height / 2 +
      (view === "3d" ? (maxH * b * scale) / 2 : 0) +
      (camera.panY || 0);
  const project = (x, y, z = 0) =>
    view === "2d"
      ? [ox + (x - lx / 2) * scale, oy - (y - ly / 2) * scale]
      : [
          ox + ((x - lx / 2) * c - (y - ly / 2) * s) * scale,
          oy -
            ((x - lx / 2) * s + (y - ly / 2) * c) * a * scale -
            z * b * scale,
        ];
  const ground = (px, py, z = 0) => {
    if (view !== "2d" && Math.abs(a) < 1e-5) return null;
    const u = (px - ox) / scale,
      v = -(py - oy + z * b * scale) / (a * scale);
    return view === "2d"
      ? { x: lx / 2 + u, y: ly / 2 + (oy - py) / scale, z }
      : { x: lx / 2 + c * u + s * v, y: ly / 2 - s * u + c * v, z };
  };
  const onFace = (px, py, face) => {
    if (face.axis === "z" || view === "2d") return ground(px, py, face.value);
    if (Math.abs(b) < 1e-5) return null;
    const u = (px - ox) / scale;
    let x, y;
    if (face.axis === "x") {
      if (Math.abs(s) < 1e-8) return null;
      x = face.value;
      y = ly / 2 + ((x - lx / 2) * c - u) / s;
    } else {
      if (Math.abs(c) < 1e-8) return null;
      y = face.value;
      x = lx / 2 + (u + (y - ly / 2) * s) / c;
    }
    const z =
      ((oy - py) / scale - ((x - lx / 2) * s + (y - ly / 2) * c) * a) / b;
    return { x, y, z };
  };
  return {
    project,
    ground,
    onFace,
    scale,
    c,
    s,
    a,
    b,
    pitch,
    depth: (x, y, z) => -x * s * b - y * c * b + z * a,
  };
}
export function pointInPoly(x, y, p) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (
      p[i][1] > y !== p[j][1] > y &&
      x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
    )
      inside = !inside;
  return inside;
}
export function cuboidFaces(o) {
  const x = o.x,
    y = o.y,
    X = x + o.w,
    Y = y + o.d,
    b = o.base,
    h = o.h;
  return [
    {
      axis: "z",
      value: h,
      normal: 1,
      points: [
        [x, y, h],
        [X, y, h],
        [X, Y, h],
        [x, Y, h],
      ],
      shade: 1.15,
    },
    {
      axis: "z",
      value: b,
      normal: -1,
      points: [
        [x, y, b],
        [x, Y, b],
        [X, Y, b],
        [X, y, b],
      ],
      shade: 0.58,
    },
    {
      axis: "x",
      value: x,
      normal: -1,
      points: [
        [x, y, b],
        [x, y, h],
        [x, Y, h],
        [x, Y, b],
      ],
      shade: 0.75,
    },
    {
      axis: "x",
      value: X,
      normal: 1,
      points: [
        [X, y, b],
        [X, Y, b],
        [X, Y, h],
        [X, y, h],
      ],
      shade: 0.9,
    },
    {
      axis: "y",
      value: y,
      normal: -1,
      points: [
        [x, y, b],
        [X, y, b],
        [X, y, h],
        [x, y, h],
      ],
      shade: 0.85,
    },
    {
      axis: "y",
      value: Y,
      normal: 1,
      points: [
        [x, Y, b],
        [x, Y, h],
        [X, Y, h],
        [X, Y, b],
      ],
      shade: 0.7,
    },
  ];
}
export function adjacentBlock(point, face, brush, domain) {
  const snap = (v, step) => Math.floor((v + 1e-8) / step) * step;
  const size = {
    w: Math.max(domain.dx, Math.round(brush.w / domain.dx) * domain.dx),
    d: Math.max(domain.dy, Math.round(brush.d / domain.dy) * domain.dy),
    height: Math.max(
      domain.dz,
      Math.round(brush.height / domain.dz) * domain.dz,
    ),
  };
  let x = snap(point.x, domain.dx),
    y = snap(point.y, domain.dy),
    base = snap(point.z, domain.dz);
  if (face) {
    if (face.axis === "x") x = face.value - (face.normal < 0 ? size.w : 0);
    if (face.axis === "y") y = face.value - (face.normal < 0 ? size.d : 0);
    if (face.axis === "z")
      base = face.value - (face.normal < 0 ? size.height : 0);
  }
  // Keep the brush within the clicked surface's other two extents at face edges.
  if (face?.object) {
    const o = face.object;
    if (face.axis !== "x") x = Math.max(o.x, Math.min(x, o.x + o.w - size.w));
    if (face.axis !== "y") y = Math.max(o.y, Math.min(y, o.y + o.d - size.d));
    if (face.axis !== "z")
      base = Math.max(o.base, Math.min(base, o.h - size.height));
  }
  return {
    x: +x.toFixed(8),
    y: +y.toFixed(8),
    base: +base.toFixed(8),
    w: size.w,
    d: size.d,
    h: +(base + size.height).toFixed(8),
  };
}
