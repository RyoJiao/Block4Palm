// No bundler dependency: all local modules are combined in a fixed dependency order.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const metadata = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const src = path.join(root, "src"),
  out = path.join(root, "ui");
fs.mkdirSync(out, { recursive: true });
const chemistryRoot = path.join(root, "third_party", "palm25.04");
const mechanismCatalog = JSON.parse(fs.readFileSync(path.join(chemistryRoot, "mechanism-catalog.json"), "utf8"));
fs.writeFileSync(path.join(src, "mechanism-catalog.mjs"),
  "// Generated from the verified PALM 25.04 mechanism catalog.\nexport const MECHANISM_CATALOG = " +
  JSON.stringify(mechanismCatalog) + ";\n");
const readAsset = ({ name, file, type }) => ({ name, type, data: fs.readFileSync(file, "utf8") });
const commonAssets = [
  { name: "PALM_CHEMISTRY_LICENSE.txt", file: path.join(chemistryRoot, "LICENSE.txt"), type: "text/plain" },
  { name: "PALM_CHEMISTRY_PROVENANCE.txt", file: path.join(chemistryRoot, "PROVENANCE.md"), type: "text/plain" },
].map(readAsset);
const mechanismAssets = Object.fromEntries(mechanismCatalog.filter((mechanism) => mechanism.available)
  .map((mechanism) => [mechanism.id, mechanism.files.map((file) => readAsset({
    name: file.name, file: path.join(root, file.path),
    type: file.name.endsWith(".f90") ? "text/x-fortran" : "text/plain",
  }))]));
fs.writeFileSync(path.join(src, "chemistry-assets.mjs"),
  "// Unmodified PALM/KPP third-party texts. See bundled licenses and provenance.\n" +
  "export const CHEMISTRY_COMMON_ASSETS = " + JSON.stringify(commonAssets) + ";\n" +
  "export const MECHANISM_ASSETS = " + JSON.stringify(mechanismAssets) + ";\n" +
  "export const CHEMISTRY_ASSETS = [...MECHANISM_ASSETS.phstatp, ...CHEMISTRY_COMMON_ASSETS];\n" +
  "export const PHOTOLYSIS_TEMPLATE = " + JSON.stringify(fs.readFileSync(path.join(chemistryRoot,
    "reference/chem_photolysis_mod.f90"), "utf8")) + ";\n");
fs.writeFileSync(
  path.join(src, "version.mjs"),
  `// Generated from package.json by scripts/build.mjs.\nexport const APP_VERSION = ${JSON.stringify(metadata.version)};\n`,
);
fs.writeFileSync(
  path.join(src, "python-template.mjs"),
  "export const pythonTemplate = " +
    JSON.stringify(
      fs.readFileSync(path.join(src, "create_static.py"), "utf8"),
    ) +
    ";\n",
);
const modules = [
  "version.mjs",
  "mechanism-catalog.mjs",
  "chemistry-assets.mjs",
  "chemistry.mjs",
  "chem-photolysis.mjs",
  "netcdf.mjs",
  "building-physics.mjs",
  "grid-tools.mjs",
  "surfaces.mjs",
  "core.mjs",
  "p3d.mjs",
  "chem-emissions.mjs",
  "geometry.mjs",
  "surface-art.mjs",
  "appearance.mjs",
  "i18n.mjs",
  "python-template.mjs",
  "python-export.mjs",
  "intro.mjs",
  "inspection.mjs",
  "showcases.mjs",
  "workbench.mjs",
  "case-export.mjs",
  "app.js",
];
const code = modules
  .map(
    (name) =>
      "// " +
      name +
      "\n" +
      fs
        .readFileSync(path.join(src, name), "utf8")
        .replace(/^import\s*\{[^}]*\}\s*from\s*['"][^'"]+['"];?\s*/gm, "")
        .replace(/^export\s+(?=(?:const|function|class)\b)/gm, "")
        .replace(/^export\s*\{[^}]*\}\s*;?\s*$/gm, ""),
  )
  .join("\n");
const bundle = `// Generated from src/. Edit source, then run Rebuild.cmd.\n(() => {\n'use strict';\n${code}\n})();\n`;
new vm.Script(bundle, { filename: "bundle.js" });
fs.writeFileSync(path.join(out, "bundle.js"), bundle);
for (const name of ["index.html", "style.css"]) {
  const content = fs.readFileSync(path.join(src, name), "utf8");
  fs.writeFileSync(
    path.join(out, name),
    name === "index.html"
      ? content.replace(/<title>([^<]*)<\/title>/, (_, title) => `<title>${title.replace(/ V\d+(?:\.\d+)*$/, "")} V${metadata.version}</title>`)
      : content,
  );
}
console.log(`Built ${metadata.productName} ${metadata.version}`);
fs.writeFileSync(
  path.join(out, "build-info.json"),
  JSON.stringify({ version: metadata.version, electronVersion: metadata.devDependencies.electron }, null, 2) + "\n",
);

if (fs.existsSync(path.join(root, "assets/showcase")))
  fs.cpSync(path.join(root, "assets/showcase"), path.join(out, "showcase"), {
    recursive: true,
  });
