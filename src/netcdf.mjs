const utf8 = new TextEncoder();
const padded = (n) => Math.ceil(n / 4) * 4;
const sizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 4, 6: 8 };
class Writer {
  constructor(size = 0) {
    this.offset = 0;
    this.bytes = size ? new Uint8Array(size) : null;
    this.view = this.bytes ? new DataView(this.bytes.buffer) : null;
  }
  int(n) {
    if (this.view) this.view.setInt32(this.offset, n, false);
    this.offset += 4;
  }
  name(s) {
    const b = utf8.encode(s);
    this.int(b.length);
    if (this.bytes) this.bytes.set(b, this.offset);
    this.offset += padded(b.length);
  }
  values(type, values) {
    if (type === 2) {
      const b = typeof values === "string" ? utf8.encode(values) : Uint8Array.from(values);
      if (this.bytes) this.bytes.set(b, this.offset);
      this.offset += padded(b.length);
      return;
    }
    const n = sizes[type];
    for (const v of values) {
      if (this.view) {
        if (type === 1) this.view.setInt8(this.offset, v);
        if (type === 3) this.view.setInt16(this.offset, v, false);
        if (type === 4) this.view.setInt32(this.offset, v, false);
        if (type === 5) this.view.setFloat32(this.offset, v, false);
        if (type === 6) this.view.setFloat64(this.offset, v, false);
      }
      this.offset += n;
    }
    this.offset = padded(this.offset);
  }
}
function attrs(w, as) {
  w.int(as.length ? 12 : 0);
  w.int(as.length);
  for (const a of as) {
    w.name(a.name);
    w.int(a.type);
    w.int(a.type === 2 ? utf8.encode(a.value).length : a.value.length);
    w.values(a.type, a.value);
  }
}
export const textAttr = (name, value) => ({ name, type: 2, value });
export const numAttr = (name, type, value) => ({ name, type, value: [value] });
export function encodeNetCDF(dimensions, attributes, variables, options = {}) {
  const recordName = options.unlimitedDimension;
  if (recordName) {
    // Emission inputs use one constant record, with the standard classic record layout.
    const record = dimensions.find((d) => d.name === recordName);
    if (!record || record.size !== 1 || variables.some((v) =>
      v.dims.includes(recordName) && v.dims[0] !== recordName))
      throw Error("Only one record with a leading unlimited dimension is supported");
    variables = [
      ...variables.filter((v) => v.dims[0] !== recordName),
      ...variables.filter((v) => v.dims[0] === recordName),
    ];
  }
  function header(w, starts) {
    w.int(0x43444601);
    w.int(recordName ? 1 : 0);
    w.int(10);
    w.int(dimensions.length);
    for (const d of dimensions) {
      w.name(d.name);
      w.int(d.name === recordName ? 0 : d.size);
    }
    attrs(w, attributes);
    w.int(11);
    w.int(variables.length);
    for (let i = 0; i < variables.length; i++) {
      const v = variables[i];
      w.name(v.name);
      w.int(v.dims.length);
      for (const d of v.dims) w.int(dimensions.findIndex((x) => x.name === d));
      attrs(w, v.attrs || []);
      w.int(v.type);
      w.int(padded(v.data.length * sizes[v.type]));
      w.int(starts?.[i] || 0);
    }
  }
  const measure = new Writer();
  header(measure);
  let offset = measure.offset;
  const starts = variables.map((v) => {
    const start = offset;
    offset += padded(v.data.length * sizes[v.type]);
    return start;
  });
  const w = new Writer(offset);
  header(w, starts);
  for (const v of variables) w.values(v.type, v.data);
  return w.bytes;
}
