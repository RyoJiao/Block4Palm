import { validateScene } from "./core.mjs";
import { pythonTemplate } from "./python-template.mjs";
import { APP_VERSION } from "./version.mjs";
import { getMechanism, gasSpecies, massSpecies } from "./chemistry.mjs";
export function exportPython(raw) {
  const scene = validateScene(raw);
  const mechanism = getMechanism(scene.chemistry.mechanism);
  const specification = { id: mechanism.id, gasSpecies: gasSpecies(mechanism.id),
    massSpecies: massSpecies(mechanism.id), photolysisNames: mechanism.photolysisNames };
  return pythonTemplate.replace("__APP_VERSION__", APP_VERSION)
    .replace("__CHEMISTRY_SPEC_JSON__", JSON.stringify(JSON.stringify(specification))).replace(
    "__SCENE_JSON__",
    JSON.stringify(JSON.stringify(scene)),
  );
}
