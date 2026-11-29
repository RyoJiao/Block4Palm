const path = require("node:path");
const specifications = {
  csv: { label: "Scene metrics", type: "text/csv" },
  json: { label: "Scene / report", type: "application/json" },
  nc: { label: "NetCDF static driver", type: "application/x-netcdf" },
  py: { label: "Python create script", type: "text/x-python" },
  p3d: { label: "PALM namelist", type: "text/x-fortran" },
  f90: { label: "PALM chemistry source", type: "text/x-fortran" },
  kpp: { label: "KPP mechanism", type: "text/plain" },
  eqn: { label: "KPP reactions", type: "text/plain" },
  spc: { label: "KPP species", type: "text/plain" },
  txt: { label: "Text", type: "text/plain" },
  png: { label: "Scene image", type: "image/png" },
};

function validateSaveRequest(request) {
  if (!request || typeof request !== "object")
    throw new Error("Invalid save request");
  const { name, type, data } = request;
  if (
    typeof name !== "string" ||
    name.length > 120 ||
    !/^[a-zA-Z0-9_.-]+$/.test(name) ||
    path.basename(name) !== name ||
    name.startsWith(".")
  )
    throw new Error("Invalid filename");
  const extension = name.endsWith("_p3d")
    ? "p3d"
    : name.endsWith("_static") || name.endsWith("_emis_generic")
      ? "nc"
      : name.split(".").pop();
  const spec = specifications[extension];
  if (!spec || spec.type !== type) throw new Error("Unsupported file type");
  let bytes;
  if (typeof data === "string") {
    if (data.length > 12 * 1024 * 1024 || ["nc", "png"].includes(extension))
      throw new Error("Invalid text payload");
    bytes = Buffer.from(data, "utf8");
  } else if (data instanceof Uint8Array) {
    if (
      data.byteLength > 100 * 1024 * 1024 ||
      !["nc", "png"].includes(extension)
    )
      throw new Error("Invalid binary payload");
    bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  } else {
    throw new Error("Invalid file data");
  }
  if (
    extension === "nc" &&
    (bytes.length < 8 ||
      bytes.toString("ascii", 0, 3) !== "CDF" ||
      bytes[3] !== 1)
  ) {
    throw new Error("Invalid NetCDF header");
  }
  if (extension === "json") JSON.parse(bytes.toString("utf8"));
  if (
    extension === "png" &&
    (bytes.length < 33 ||
      !bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      bytes.toString("ascii", 12, 16) !== "IHDR" ||
      bytes.readUInt32BE(16) < 1 ||
      bytes.readUInt32BE(20) < 1 ||
      bytes.readUInt32BE(16) > 8192 ||
      bytes.readUInt32BE(20) > 8192)
  )
    throw new Error("Invalid PNG header or dimensions");
  return {
    name,
    extension,
    dialogExtension: name.includes(".") ? extension : "*",
    bytes,
    label: spec.label,
  };
}

function isAllowedExternalUrl(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "docs.palm-model.com" &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

module.exports = { validateSaveRequest, isAllowedExternalUrl };
