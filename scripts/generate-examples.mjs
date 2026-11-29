import fs from "node:fs";
import { validateScene, exportStatic, blankScene } from "../src/core.mjs";
import { exportP3d } from "../src/p3d.mjs";
import { exportPython } from "../src/python-export.mjs";
import { SHOWCASES, showcaseScene } from "../src/showcases.mjs";
const dir = new URL("../examples/", import.meta.url);
for (const item of SHOWCASES)
  fs.writeFileSync(
    new URL("showcase_" + item.id + ".json", dir),
    JSON.stringify(showcaseScene(item.id), null, 2) + "\n",
  );
fs.writeFileSync(
  new URL("empty.json", dir),
  JSON.stringify(blankScene(), null, 2) + "\n",
);
for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".json"))) {
  const scene = validateScene(
      JSON.parse(fs.readFileSync(new URL(name, dir), "utf8")),
    ),
    base = name.slice(0, -5);
  for (const [file, data] of [
    [base + ".json", JSON.stringify(scene, null, 2) + "\n"],
    [base + "_static", exportStatic(scene).bytes],
    [base + "_p3d", exportP3d(scene)],
    ["create_" + base + ".py", exportPython(scene)],
  ])
    fs.writeFileSync(new URL(file, dir), data);
  console.log(base + ": " + scene.objects.length + " objects");
}
