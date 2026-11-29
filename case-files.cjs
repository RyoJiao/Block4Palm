const fs = require("node:fs/promises");
const path = require("node:path");
const { randomBytes, createHash } = require("node:crypto");
const { validateSaveRequest } = require("./file-policy.cjs");
const mechanismCatalog = require("./third_party/palm25.04/mechanism-catalog.json");

// Replace the destination only after the complete new file is on disk.
async function atomicWriteFile(file, bytes, io = fs) {
  const temporary = path.join(
    path.dirname(file),
    `.block4palm-${path.basename(file)}-${randomBytes(8).toString("hex")}.tmp`,
  );
  let handle, created = false;
  try {
    handle = await io.open(temporary, "wx", 0o600);
    created = true;
    await handle.writeFile(bytes);
    await handle.sync();
    await handle.close();
    handle = null;
    await io.rename(temporary, file);
  } finally {
    if (handle) await handle.close().catch(() => {});
    if (created) await io.unlink(temporary).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}

function validateCaseExport(request) {
  if (!request || typeof request.caseName !== "string" ||
      !/^[a-zA-Z0-9_-]{1,60}$/.test(request.caseName))
    throw Error("Invalid case name");
  const name = request.caseName;
  const expected = [
    `${name}.json`, `${name}_static`, `${name}_p3d`,
    `create_${name}.py`, `${name}_report.json`, "README.txt",
  ];
  if (!Array.isArray(request.files) || request.files.length < 6 || request.files.length > 30)
    throw Error("Incomplete case export");
  const files = request.files.map(validateSaveRequest);
  const project = files.find((file) => file.name === `${name}.json`);
  if (project) {
    const scene = JSON.parse(project.bytes.toString("utf8"));
    if (scene.chemistry?.enabled) {
      const mechanism = mechanismCatalog.find((item) => item.id === (scene.chemistry.mechanism || "phstatp"));
      if (!mechanism?.available) throw Error("Unsupported chemistry mechanism");
      expected.push(...mechanism.files.map((file) => file.name),
        "PALM_CHEMISTRY_LICENSE.txt", "PALM_CHEMISTRY_PROVENANCE.txt");
      if (scene.chemistry.photolysisScheme === "custom_constant") expected.push("chem_photolysis_mod.f90");
      if (scene.objects?.some((object) => object.type === "source" &&
          [...Object.values(object.chemistryFlux || {}), ...Object.values(object.chemistryMassFlux || {})]
            .some((value) => typeof value === "number" && value > 0)))
        expected.push(`${name}_emis_generic`, `create_${name}_emissions.py`);
    }
  }
  if (!Array.isArray(request.files) || request.files.length !== expected.length)
    throw Error("Incomplete case export");
  if (new Set(files.map((file) => file.name)).size !== expected.length ||
      expected.some((filename) => !files.some((file) => file.name === filename)))
    throw Error("Unexpected case file");
  if (files.reduce((sum, file) => sum + file.bytes.length, 0) > 130 * 1024 * 1024)
    throw Error("Case export is too large");
  return { caseName: name, files };
}

// Every export receives a new directory. Existing cases are never overwritten.
async function writeCaseDirectory(parent, payload, io = fs) {
  const staging = await io.mkdtemp(path.join(parent, ".block4palm-"));
  const suffix = path.basename(staging).slice(".block4palm-".length);
  const folder = `${payload.caseName}-${suffix}`;
  const destination = path.join(parent, folder);
  try {
    const files = [];
    for (const file of payload.files) {
      await io.writeFile(path.join(staging, file.name), file.bytes, { flag: "wx" });
      files.push({
        name: file.name,
        bytes: file.bytes.length,
        sha256: createHash("sha256").update(file.bytes).digest("hex"),
      });
    }
    await io.writeFile(path.join(staging, "manifest.json"),
      JSON.stringify({ format: 1, case: payload.caseName, files }, null, 2) + "\n",
      { flag: "wx" });
    await io.rename(staging, destination);
    return { saved: true, folder };
  } catch (error) {
    await io.rm(staging, { recursive: true, force: true }).catch(() => {});
    throw error;
  }
}

module.exports = { atomicWriteFile, validateCaseExport, writeCaseDirectory };
