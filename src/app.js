import {
  prepareWorkbench,
  gridSection,
  workbenchMetrics,
  layoutArray,
  metricCsv,
  SECTION_TYPES,
  SECTION_COLORS,
} from "./workbench.mjs";
import { inspectCell, inspectionReport, sceneOverview } from "./inspection.mjs";
import { SHOWCASES, showcaseScene } from "./showcases.mjs";
import { BASIC_ENVELOPE, normalizeEnvelope } from "./building-physics.mjs";
import { SURFACE_CATALOG, surfaceTileIcon } from "./surface-art.mjs";
import { studioMark, introMarkup } from "./intro.mjs";
// ©Han Jiao
import {
  isSolid,
  isSurface,
  isCanopy,
  SURFACE_TYPES,
  MATERIAL_DEFAULTS,
  resizedHeight,
  resizedAxis,
  collisionPairs,
  axisSource,
  sourceAxis,
  sourceCells,
  solidColumns,
  mergeCellRows,
  cylinderFaces,
  dragCuboid,
  moveGeometry,
  materialColor,
  parseLadText,
  validateProfile,
} from "./grid-tools.mjs";
import {
  exampleScene,
  blankScene,
  validateScene,
  gridInfo,
  clone,
  TYPES,
  SPECIES,
  exportStatic,
  aiPrompt,
  profileValue,
  fail,
} from "./core.mjs";
import { exportP3d, importP3d, parseNamelists } from "./p3d.mjs";
import { exportPython } from "./python-export.mjs";
import { createCaseExport } from "./case-export.mjs";
import { MECHANISM_CATALOG, normalizeChemistry, getMechanism, mechanismSpecies, gasSpecies, massSpecies, switchChemistryMechanism } from "./chemistry.mjs";
import { APP_VERSION } from "./version.mjs";
import {
  makeProjection,
  pointInPoly,
  cuboidFaces,
  adjacentBlock,
} from "./geometry.mjs";
import { LANGUAGES, translate } from "./i18n.mjs";
import {
  visibleLineSegments,
  orderDisplayFaces,
  pointOccluded,
  materialPreviewIcon,
  paintVoxelFace,
  emissionSeeds,
  emissionFrame,
} from "./appearance.mjs";
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let lang = localStorage.getItem("aeroblock-language") || "zh";
if (!LANGUAGES[lang]) lang = "zh";
const t = (key) => translate(key, lang);
const desktop = window.aeroblockDesktop;
let accountSetup = desktop?.accountState ? null : false;
let scene = validateScene(blankScene()),
  selected = null,
  user = null,
  tab = "scene",
  view = "3d",
  mode = "select",
  angle = -0.62,
  zoom = 1,
  showGrid = true;
let showMaterials = localStorage.getItem("aeroblock-materials") !== "off",
  showEmissions = localStorage.getItem("aeroblock-emissions") !== "off",
  fxCanvas,
  fxCtx,
  fxSeeds = [],
  fxScene = null,
  animationId = null,
  lastAnimationTime = -Infinity;
const motionPreference = window.matchMedia?.(
  "(prefers-reduced-motion: reduce)",
);
let brush = { w: 1, d: 1, height: 1, plane: 0, lad: 0.8 },
  sourceBrush = { widthCells: 1, flux: 11.456, chemistryFlux: { NO: 0, NO2: 0, O3: 0 }, chemistryMassFlux: {} };
let camera = { panX: 0, panY: 0, pitch: 0.5 },
  frameHeight = 12,
  drawStyle = "draw",
  spaceHeld = false,
  showWorkGrid = true,
  profileDraft = null,
  heightHandle = null,
  resizeHandles = [],
  resizeAxis = "z",
  objectQuery = "",
  surfaceBrush = { type: "pavement", surface_type: 1, pattern: "auto" },
  introTimer = null,
  introActive = false,
  pendingImport = null,
  probe = null,
  inspectorPage = "details",
  presentation = false,
  renderTarget = null;

let history = [],
  future = [],
  dirty = false,
  revision = 0,
  canvas,
  ctx,
  projection,
  faces = [],
  pointer = null,
  ghost = null,
  observer,
  toastTimer;
let imageObj = null,
  imageUrl = null,
  imageOpacity = 0.5,
  lastExport = null;
let draftTimer = null,
  draftNotice = "",
  recoveryDraft = null,
  draftScheduled = false;
let analysisCache = null,
  sectionState = { axis: "xy", index: 0 },
  currentSection = null,
  sectionFit = true,
  sectionPlot = null,
  arrayCandidate = null;
let chemistryQuery = "", chemistryGroup = "all", pendingChemistrySwitch = null;
const chemistrySourceQueries = { chemflux: "", chembrush: "" };
const chemistrySourceExpanded = { chemflux: false, chembrush: false };
const symbols = {
  building: "⬡",
  tree: "♧",
  pan: "✥",
  cylinder: "◉",
  heightEdit: "↕",
  pavement: "▰",
  vegetation: "▤",
  soil: "▨",
  water: "≈",
  hedge: "▧",
  source: "╱",
  inspect: "⌖",
  select: "↖",
  orbit: "↻",
  erase: "×",
};
const languageSelect = () =>
  `<select class="language" aria-label="Language" id="language">${Object.entries(
    LANGUAGES,
  )
    .map(
      ([k, v]) =>
        `<option value="${k}" ${lang === k ? "selected" : ""}>${v}</option>`,
    )
    .join("")}</select>`;
const button = (action, key, cls = "") =>
  `<button class="${cls}" data-action="${action}">${esc(t(key))}</button>`;
function toast(message, error = false) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").className = "toast" + (error ? " error" : "");
  toastTimer = setTimeout(
    () => ($("#toast").className = "toast hidden"),
    error ? 6500 : 3200,
  );
}
function errorMessage(e) {
  return e.code
    ? t(e.code) + (e.message && e.message !== e.code ? " · " + e.message : "")
    : t("error") + ": " + e.message;
}
function showError(e) {
  toast(errorMessage(e), true);
}
function field(
  label,
  key,
  value,
  target = "prop",
  type = "number",
  full = false,
) {
  return `<label class="field ${full ? "full" : ""}">${fieldCaption(label)}<input data-${target}="${key}" type="${type}" ${type === "number" ? 'step="any"' : 'maxlength="160"'} value="${esc(value)}"></label>`;
}
function fieldCaption(label) {
  const split = label.indexOf(" / ");
  return `<span class="field-caption"><span class="field-title">${esc(split < 0 ? label : label.slice(0, split))}</span>${split < 0 ? "" : `<span class="field-unit">${esc(label.slice(split + 3))}</span>`}</span>`;
}
function selectField(label, key, value, options, target = "run") {
  return `<label class="field">${fieldCaption(label)}<select data-${target}="${key}">${options.map((v) => `<option ${value === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>`;
}
function numericSelect(label, key, value, entries) {
  return `<label class="field full">${fieldCaption(label)}<select data-prop="${key}" data-numeric="1">${entries.map(([n, k]) => `<option value="${n}" ${Number(value) === n ? "selected" : ""}>${n} · ${esc(t(k))}</option>`).join("")}</select></label>`;
}
function surfaceFields(o) {
  const kind = o.type === "soil" ? "soil" : o.type;
  const values =
    kind === "pavement"
      ? Array.from({ length: 15 }, (_, i) => i + 1)
      : kind === "water"
        ? [1, 2]
        : kind === "soil"
          ? [1]
          : Array.from({ length: 18 }, (_, i) => i + 1).filter((i) => i !== 13);
  return (
    `<div class="field full surface-preview">${surfaceTileIcon(SURFACE_CATALOG.find((p) => p.type === o.type && p.surface_type === o.surface_type) || SURFACE_CATALOG.find((p) => p.type === o.type) || SURFACE_CATALOG[0])}</div>` +
    numericSelect(
      t("surfaceClass"),
      "surface_type",
      o.surface_type,
      values.map((n) => [n, kind + "_" + n]),
    ) +
    (kind === "water"
      ? field(t("waterTemperature"), "water_temperature", o.water_temperature)
      : numericSelect(
          t("soilClass"),
          "soil_type",
          o.soil_type,
          Array.from({ length: 6 }, (_, i) => [i + 1, "soilClass_" + (i + 1)]),
        )) +
    `<label class="field full">${fieldCaption(t("surfacePattern"))}<select data-prop="pattern">${["auto", "plain", "road", "track", "pitch", "tennis"].map((k) => `<option value="${k}" ${o.pattern === k ? "selected" : ""}>${esc(t("pattern_" + k))}</option>`).join("")}</select></label>`
  );
}
function materialFields(o) {
  if (scene.run.surface_mode !== "energy") return "";
  return (
    `<div class="material-summary field full"><span class="mode-chip">LSM / USM</span><strong>${esc(t("buildingBasics"))}</strong><p class="help">${esc(t(o.envelope ? "customEnvelope" : "inheritNote"))}</p>${button("envelope", "editBasics", "primary wide")}</div>` +
    numericSelect(
      t("buildingBase"),
      "building_type",
      o.building_type,
      Array.from({ length: 6 }, (_, i) => [i + 1, "buildingClass_" + (i + 1)]),
    ) +
    `<details class="physics-details field full" open><summary>${esc(t("roughnessSettings"))}</summary><div class="fields">${["z0_wall", "z0_roof", "z0h_wall", "z0h_roof"].map((k) => field(t(k), k, o[k])).join("")}</div></details>` +
    ["emissivity_wall", "emissivity_roof"]
      .map((k) => field(t(k), k, o[k]))
      .join("")
  );
}
function beginResize(o, p, axis = "z", side = 1) {
  const origin = projection.project(0, 0, 0),
    unit = projection.project(
      axis === "x" ? 1 : 0,
      axis === "y" ? 1 : 0,
      axis === "z" ? 1 : 0,
    );
  let direction = { x: unit[0] - origin[0], y: unit[1] - origin[1] };
  if (axis === "z" && (view === "2d" || Math.abs(projection.b) < 0.15))
    direction = { x: 0, y: -projection.scale };
  if (Math.hypot(direction.x, direction.y) < projection.scale * 0.05) {
    toast(t("edgeView"), true);
    return;
  }
  selected = o.id;
  resizeAxis = axis;
  pointer = {
    kind: "resize",
    before: clone(scene),
    original: clone(o),
    screen: p,
    projection,
    moved: false,
    axis,
    side,
    direction,
  };
  ghost = null;
  refresh();
}
function openThermal() {
  const r = scene.run;
  const modeField = `<label class="field full">${esc(t("surfaceMode"))}<select data-thermal="surface_mode"><option value="default" ${r.surface_mode === "default" ? "selected" : ""}>${esc(t("defaultMode"))}</option><option value="energy" ${r.surface_mode === "energy" ? "selected" : ""}>${esc(t("energyMode"))}</option></select></label>`;
  const fields =
    r.surface_mode === "default"
      ? field(
          t("groundHeat"),
          "surface_heatflux",
          r.surface_heatflux,
          "thermal",
        ) +
        Array.from({ length: 6 }, (_, i) =>
          field(
            t("heatFace" + i),
            `wall_heatflux_${i}`,
            r[`wall_heatflux_${i}`],
            "thermal",
          ),
        ).join("") +
        field("θ / K", "pt_surface", r.pt_surface, "thermal")
      : ["pt_surface", "q_surface", "soil_temperature", "soil_moisture"]
          .map((k) => field(t(k), k, r[k], "thermal"))
          .join("");
  modal(
    t("thermal"),
    `<div class="fields">${modeField}${fields}</div><p class="help">${esc(t(r.surface_mode === "default" ? "heatNote" : "energyNote"))}</p>`,
    button("close", "close", "primary"),
  );
}
function modal(title, body, actions = "") {
  const d = $("#dialog");
  d.innerHTML = `<div class="dialog-head"><h2>${esc(title)}</h2>${button("close", "close", "subtle")}</div>${body}<div class="dialog-actions">${actions}</div>`;
  if (!d.open) d.showModal();
}
async function confirmReplace() {
  if (!dirty) return true;
  return new Promise((resolve) => {
    modal(
      t("unsaved"),
      `<p>${esc(t("replaceConfirm"))}</p>`,
      `${button("cancel-confirm", "cancel")}${button("yes-confirm", "yes", "primary")}`,
    );
    const d = $("#dialog");
    const finish = (value) => {
      d.removeEventListener("click", click);
      d.removeEventListener("close", closed);
      d.close();
      resolve(value);
    };
    const click = (e) => {
      const a = e.target.closest("[data-action]")?.dataset.action;
      if (a === "yes-confirm") finish(true);
      if (["cancel-confirm", "close"].includes(a)) finish(false);
    };
    const closed = () => finish(false);
    d.addEventListener("click", click);
    d.addEventListener("close", closed);
  });
}
function setLanguage(next) {
  lang = next;
  localStorage.setItem("aeroblock-language", lang);
  document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
  desktop?.setLanguage(lang).catch(showError);
  if ($("#dialog").open) $("#dialog").close();
  user ? mountEditor() : mountLogin();
}
function mountLogin() {
  stopEmissionAnimation();
  observer?.disconnect();
  $("#app").innerHTML =
    `<div class="login-layout"><section class="login-panel" aria-label="Block4Palm"><div class="login-brand"><div class="brand-mark" aria-hidden="true">${studioMark()}</div><h1>Block4<span>Palm</span></h1></div><form id="login-form" aria-label="${esc(t(accountSetup ? "createAccount" : "login"))}"><label class="field" for="username">${esc(t("username"))}<input id="username" name="username" autocomplete="username" required maxlength="64" spellcheck="false" autocapitalize="none"></label><label class="field" for="password">${esc(t("password"))}<input id="password" name="password" type="password" autocomplete="${accountSetup ? "new-password" : "current-password"}" required ${accountSetup ? 'minlength="6"' : ""} maxlength="1024"></label>${accountSetup ? `<label class="field" for="confirm-password">${esc(t("confirmPassword"))}<input id="confirm-password" name="confirm-password" type="password" autocomplete="new-password" required minlength="6" maxlength="1024"></label>` : ""}<div id="login-error" class="form-error" role="alert" aria-live="polite"></div><button class="primary wide" type="submit" ${accountSetup === null ? "disabled" : ""}>${esc(t(accountSetup ? "createAccount" : "login"))}</button></form></section></div>`;
}
function mountEditor() {
  stopEmissionAnimation();
  observer?.disconnect();
  $("#app").innerHTML =
    `<header><div class="brand"><div class="brand-mark small">${studioMark()}</div><div><h1>Block4<span>Palm</span><small class="release-badge">V${APP_VERSION}</small></h1><small>${esc(t("studio"))} · ©Han Jiao</small></div></div><div class="header-actions">${languageSelect()}${button("new-scene", "newScene")}${button("load", "open")}${button("save", "save")}${button("export", "export", "primary")}${button("preferences", "preferences", "subtle")}${button("account", "account", "subtle")}</div></header>
 <div class="workspace"><aside class="left"><div class="block"><p class="section-label">${esc(t("brush"))}<span>01</span></p><div class="tool-grid">${["select", "inspect", "pan", "building", "hedge", "heightEdit", "source", "pavement", "vegetation", "soil", "water", "orbit", "erase"].map((k) => `<button data-mode="${k}"><b>${["building", "hedge", ...SURFACE_TYPES].includes(k) ? materialPreviewIcon(k) : symbols[k]}</b>${esc(t(k))}</button>`).join("")}</div></div><div class="block" id="brush-settings"></div><div class="block"><p class="section-label">${esc(t("objects"))}<span id="object-count"></span></p><input id="object-search" class="object-search" type="search" placeholder="${esc(t("searchObjects"))}" value="${esc(objectQuery)}"><div id="object-list" class="object-list"></div></div><div class="block utility"><div class="workbench-launch"><span class="eyebrow">RESEARCH WORKBENCH</span>${button("sections", "sections", "wide primary")}${button("metrics", "researchMetrics", "wide")}${button("array", "layoutArray", "wide")}</div>${button("chemistry-settings", "chemistrySettings", "wide")}${button("recovery", "recoverDraft", "wide subtle")}<span class="draft-status" id="draft-status">${esc(draftNotice || t("autoSaveOn"))}</span>${button("gallery", "sceneGallery", "wide catalog-launch")}${button("scene-check", "sceneCheck", "wide")}${button("palette", "materialLibrary", "wide catalog-launch")}${button("ai", "ai", "wide")}${button("image", "image", "wide")}<div id="image-controls"></div>${button("bridge-example", "bridgeExample", "wide subtle")}${button("preset", "preset", "wide subtle")}${button("clear", "clear", "wide subtle")}</div></aside>
 <section class="center"><div class="scene-bar"><div><span class="eyebrow" id="workspace-case">WORKSPACE / ${esc(scene.caseName)}</span><input class="scene-title" id="scene-name" aria-label="${esc(t("name"))}" maxlength="100"></div><div class="segmented">${["scene", "p3d"].map((k) => `<button data-tab="${k}">${esc(t(k))}</button>`).join("")}</div></div>
 <div id="scene-panel"><div class="work-toolbar"><div id="plane-controls" class="plane-controls"></div><div id="resize-controls" class="resize-controls"></div><div id="stage-help" class="stage-help"></div></div><div id="stage" class="stage"><canvas id="canvas" aria-label="${esc(t("scene"))}"></canvas><canvas id="emission-canvas" aria-hidden="true"></canvas></div><div class="view-toolbar"><div class="stage-tools"><button data-view="3d">${esc(t("threeD"))}</button><button data-view="2d">${esc(t("topView"))}</button>${button("grid", "grid")}${button("reset", "reset")}${button("focus", "focusSelection")}${button("undo", "undo")}${button("redo", "redo")}</div><div class="display-tools">${button("materials", "voxelMaterials")}${button("emissions", "emissions")}${button("presentation", "presentation")}${button("capture", "saveImage")}<span id="emission-note" class="emission-note"></span></div><div class="legend"><span><i></i>${esc(t("building"))}</span><span><i class="plant"></i>${esc(t("hedge"))}</span><span><i class="source"></i>${esc(t("source"))}</span></div></div><div id="stats" class="stats"></div></div>
 <div id="p3d-panel" class="p3d-panel hidden"></div></section>
 <aside class="right"><div class="inspector-tabs segmented"><button data-inspector-page="details">${esc(t("details"))}</button><button data-inspector-page="edit">${esc(t("editParameters"))}</button></div><div class="block" id="cell-details"></div><div class="block" id="inspector"></div><div class="block"><p class="section-label">${esc(t("domain"))}<span>02</span></p><div class="fields" id="domain-fields"></div><p class="grid-note" id="grid-note"></p></div><div class="block"><details><summary>${esc(t("georef"))}</summary><div class="fields" id="geo-fields"></div></details></div><div class="block footnote"><a href="https://docs.palm-model.com/25.04/Reference/LES_Model/IO-Files/Drivers/static/" target="_blank" rel="noreferrer">PALM static driver ↗</a><p>${esc(t("notRun"))}</p><p class="copyright">©Han Jiao</p></div></aside></div>
 <input id="scene-file" class="hidden" type="file" accept=".json"><input id="image-file" class="hidden" type="file" accept="image/png,image/jpeg,image/webp"><input id="p3d-file" class="hidden" type="file">`;
  canvas = $("#canvas");
  ctx = canvas.getContext("2d");
  fxCanvas = $("#emission-canvas");
  fxCtx = fxCanvas.getContext("2d");
  bindCanvas();
  observer = new ResizeObserver(() => render());
  observer.observe($("#stage"));
  $("#app").classList.toggle("presentation-mode", presentation);
  refresh();
}
function commit(next) {
  const valid = validateScene(next);
  history.push(clone(scene));
  if (history.length > 80) history.shift();
  future = [];
  scene = valid;
  probe = null;
  dirty = true;
  revision++;
  lastExport = null;
  analysisCache = null;
  scheduleDraft();
  if (!scene.objects.some((o) => o.id === selected))
    selected = scene.objects[0]?.id ?? null;
  refresh();
}
function undo(redo = false) {
  const source = redo ? future : history,
    target = redo ? history : future;
  if (!source.length) return;
  target.push(clone(scene));
  scene = source.pop();
  probe = null;
  dirty = true;
  revision++;
  lastExport = null;
  analysisCache = null;
  scheduleDraft();
  selected = scene.objects.some((o) => o.id === selected)
    ? selected
    : scene.objects[0]?.id;
  refresh();
}
function chemistrySpeciesRows(config = scene.chemistry) {
  const c = normalizeChemistry(config);
  return mechanismSpecies(c.mechanism);
}
function chemistrySpeciesLabel() {
  const names = scene.chemistry.selectedSpecies;
  return names.length > 4 ? names.slice(0, 4).join(" / ") + ` … (${names.length})` : names.join(" / ");
}
function speciesSelect() {
  if (scene.chemistry?.enabled)
    return `<div class="field full"><span class="field-caption">${esc(t("chemistryMode"))}</span><strong>${esc(scene.chemistry.mechanism)} · ${esc(chemistrySpeciesLabel())}</strong>${button("chemistry-settings", "chemistrySettings", "subtle")}</div>`;
  return `<label class="field full">${fieldCaption(t("pollutant"))}<select id="species">${SPECIES.map((v) => `<option ${scene.species === v ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
}
function chemistryFluxRows(values = {}, massValues = {}, target = "chemflux") {
  const c = normalizeChemistry(scene.chemistry), query = (chemistrySourceQueries[target] || "").trim().toLowerCase();
  const rows = chemistrySpeciesRows(c).filter((species) => {
    const value = (species.kind === "particle" ? massValues : values)[species.name] || 0;
    const visible = query || chemistrySourceExpanded[target] || c.selectedSpecies.includes(species.name) || value !== 0;
    return visible && (!query || species.name.toLowerCase().includes(query));
  });
  return ["gas", "particle"].map((kind) => {
    const group = rows.filter((species) => species.kind === kind);
    if (!group.length) return "";
    const mass = kind === "particle", destination = mass ? (target === "chembrush" ? "chemmassbrush" : "chemmassflux") : target;
    return `<p class="chemistry-group-title">${esc(t(mass ? "chemistryParticles" : "chemistryGases"))} · ${mass ? "µg" : "µmol"} m⁻² s⁻¹</p>${group.map((species) => field(species.name + ` / ${mass ? "µg" : "µmol"} m⁻² s⁻¹`, species.name, (mass ? massValues : values)[species.name] ?? 0, destination, "number", true)).join("")}`;
  }).join("") || `<p class="help">${esc(t("chemistryNoMatches"))}</p>`;
}
function chemistryFluxFields(values = {}, target = "chemflux", massValues = {}) {
  return `<div class="field full chemistry-flux-controls"><label class="field full">${fieldCaption(t("chemistrySearch"))}<input type="search" data-chem-source-search="${target}" value="${esc(chemistrySourceQueries[target] || "")}" placeholder="NO, CO, PM…"></label><label class="check"><input type="checkbox" data-chem-source-all="${target}" ${chemistrySourceExpanded[target] ? "checked" : ""}>${esc(t("chemistryShowAllSources"))}</label><p class="help">${esc(t("chemistrySourceSelectionNote"))}</p><div class="chemistry-flux-list" data-chem-flux-list="${target}">${chemistryFluxRows(values, massValues, target)}</div></div>`;
}
function refreshChemistryFluxList(target) {
  const object = scene.objects.find((item) => item.id === selected);
  const values = target === "chembrush" ? sourceBrush : object;
  const list = $(`[data-chem-flux-list="${target}"]`);
  if (list && values) list.innerHTML = chemistryFluxRows(values.chemistryFlux, values.chemistryMassFlux, target);
}
function chemistryRowsMarkup(c) {
  const query = chemistryQuery.trim().toLowerCase();
  const rows = chemistrySpeciesRows(c).filter((species) => {
    if (query && !species.name.toLowerCase().includes(query)) return false;
    const nonzero = (species.kind === "particle" ? c.initialMassUgM3 : c.initialPpb)[species.name] !== 0;
    return chemistryGroup === "all" || chemistryGroup === species.kind ||
      (chemistryGroup === "selected" && c.selectedSpecies.includes(species.name)) ||
      (chemistryGroup === "nonzero" && nonzero);
  });
  return rows.map((species) => {
    const mass = species.kind === "particle";
    return `<div class="chemistry-species-row"><label class="check"><input type="checkbox" data-chem-output="${species.name}" ${c.selectedSpecies.includes(species.name) ? "checked" : ""}>${esc(species.name)}<small>${esc(t(mass ? "chemistryParticles" : "chemistryGases"))}</small></label>${field(species.name + ` / ${mass ? "µg m⁻³" : "ppb"}`, species.name, (mass ? c.initialMassUgM3 : c.initialPpb)[species.name], mass ? "chem-mass-initial" : "chem-initial")}</div>`;
  }).join("") || `<p class="help">${esc(t("chemistryNoMatches"))}</p>`;
}
function refreshChemistryRows() {
  $("#chemistry-species-list").innerHTML = chemistryRowsMarkup(normalizeChemistry(scene.chemistry));
}
function openChemistry() {
  const c = normalizeChemistry(scene.chemistry), mechanism = getMechanism(c.mechanism), names = mechanism.photolysisNames;
  const reactions = mechanism.activeReactionCount || 0;
  const photolysis = names.length
    ? `<label class="field full">${fieldCaption(t("chemistryPhotolysisMode"))}<select data-chem-photo-scheme="1"><option value="constant" ${c.photolysisScheme === "constant" ? "selected" : ""} ${mechanism.defaultPhotolysis === "custom_constant" ? "disabled" : ""}>${esc(t("chemistryStockPhotolysis"))}</option><option value="custom_constant" ${c.photolysisScheme === "custom_constant" ? "selected" : ""}>${esc(t("chemistryCustomPhotolysis"))}</option></select></label>${c.photolysisScheme === "custom_constant" ? `<p class="help">${esc(t("chemistryJNote"))}</p><div class="chemistry-j-grid">${names.map((name) => field(name + " / s⁻¹", name, c.photolysisRates[name] ?? "", "chem-j")).join("")}</div>${button("chemistry-dark", "chemistryDark", "subtle")}` : `<p class="help">${esc(t("chemistryPhotolysis"))}</p>`}`
    : `<p class="help">${esc(t("chemistryNoPhotolysis"))}</p>`;
  modal(
    t("chemistrySettings"),
    `<p class="help">${esc(t("chemistryIntro"))}</p><div class="fields"><label class="field">${fieldCaption(t("chemistryMode"))}<select data-chem-mode="1"><option value="passive" ${!c.enabled ? "selected" : ""}>${esc(t("chemistryPassive"))}</option><option value="phstatp" ${c.enabled ? "selected" : ""}>${esc(t("chemistryMultipleMode"))}</option></select></label><label class="field">${fieldCaption(t("chemistryMechanism"))}<select data-chem-mechanism="1">${MECHANISM_CATALOG.map((entry) => `<option value="${entry.id}" ${entry.id === c.mechanism ? "selected" : ""} ${!entry.available ? "disabled" : ""}>${esc(entry.id)}${!entry.available ? " · " + esc(t("chemistryExtraModules")) : ""}</option>`).join("")}</select></label></div><p class="${c.enabled ? "success" : "help"}">${esc(t(c.enabled ? "chemistryActive" : "chemistryPassiveNote"))}</p><div class="chemistry-mechanism-summary"><strong>${esc(c.mechanism)} · ${gasSpecies(c.mechanism).length} ${esc(t("chemistryGases"))} · ${massSpecies(c.mechanism).length} ${esc(t("chemistryParticles"))}</strong><span>${reactions ? reactions + " " + esc(t("chemistryReactionCount")) : esc(t("chemistryTransportOnly"))}</span><p class="help">${esc(lang === "zh" ? mechanism.description : t("chemistryMechanismNote"))}</p></div><div class="fields chemistry-search-controls"><label class="field">${fieldCaption(t("chemistrySearch"))}<input id="chemistry-search" type="search" value="${esc(chemistryQuery)}" placeholder="NO, CO, PM…"></label><label class="field">${fieldCaption(t("chemistryFilter"))}<select id="chemistry-filter">${[["all", "chemistryAll"], ["gas", "chemistryGases"], ["particle", "chemistryParticles"], ["selected", "chemistrySelected"], ["nonzero", "chemistryNonzero"]].map(([value, key]) => `<option value="${value}" ${value === chemistryGroup ? "selected" : ""}>${esc(t(key))}</option>`).join("")}</select></label></div><div class="chemistry-species-grid"><div class="chemistry-table-head"><span>${esc(t("chemistryOutput"))}</span><span>${esc(t("chemistryInitial"))}</span></div><div id="chemistry-species-list" class="chemistry-species-scroll">${chemistryRowsMarkup(c)}</div></div><p class="help">${esc(t("chemistrySpeciesNote"))}</p><label class="check"><input type="checkbox" data-chem-gasphase="1" ${c.gasphaseOn && reactions ? "checked" : ""} ${!reactions ? "disabled" : ""}>${esc(t(reactions ? "chemistryReactions" : "chemistryTransportOnly"))}</label>${photolysis}<p class="help">${esc(t("chemistryFluxNote"))}</p><p class="help">${esc(t("chemistryExportNote"))}</p>`,
    button("close", "close", "primary"),
  );
}
function requestChemistryMechanism(target) {
  const old = normalizeChemistry(scene.chemistry), mechanism = getMechanism(target);
  if (target === old.mechanism) return;
  if (!mechanism.available) fail("chemistryMechanismUnavailable", target);
  const next = clone(scene), discarded = [];
  const gasNames = gasSpecies(target), particleNames = massSpecies(target);
  next.chemistry = switchChemistryMechanism(old, target);
  next.chemistry.gasphaseOn = (mechanism.activeReactionCount || 0) > 0;
  const inspectRemoved = (values, names, label, unit) => {
    for (const [name, value] of Object.entries(values || {}))
      if (typeof value === "number" && value !== 0 && !names.includes(name)) discarded.push(`${label}: ${name} = ${value} ${unit}`);
  };
  inspectRemoved(old.initialPpb, gasNames, t("chemistryInitial"), "ppb");
  inspectRemoved(old.initialMassUgM3, particleNames, t("chemistryInitial"), "µg m⁻³");
  inspectRemoved(old.photolysisRates, mechanism.photolysisNames, t("chemistryPhotolysisMode"), "s⁻¹");
  for (const object of next.objects) {
    if (object.type !== "source") continue;
    inspectRemoved(object.chemistryFlux, gasNames, `#${object.id} ${object.name}`, "µmol m⁻² s⁻¹");
    inspectRemoved(object.chemistryMassFlux, particleNames, `#${object.id} ${object.name}`, "µg m⁻² s⁻¹");
    object.chemistryFlux = Object.fromEntries(gasNames.map((name) => [name, object.chemistryFlux?.[name] ?? 0]));
    object.chemistryMassFlux = Object.fromEntries(particleNames.map((name) => [name, object.chemistryMassFlux?.[name] ?? 0]));
  }
  const apply = () => {
    if (next.chemistry.enabled) next.run.neutral = false;
    commit(next);
    pendingChemistrySwitch = null;
    chemistryQuery = "";
    chemistryGroup = "all";
    openChemistry();
  };
  if (!discarded.length) { apply(); return; }
  pendingChemistrySwitch = apply;
  modal(t("chemistrySwitchTitle"), `<p class="help">${esc(t("chemistrySwitchNote"))}</p><p><strong>${esc(old.mechanism)} → ${esc(target)}</strong></p><ul class="chemistry-discarded">${discarded.map((value) => `<li>${esc(value)}</li>`).join("")}</ul>`, `${button("cancel-chemistry-switch", "cancel")}${button("confirm-chemistry-switch", "chemistrySwitchApply", "primary")}`);
}
function changeChemistry(key, value, species) {
  const c = clone(normalizeChemistry(scene.chemistry)), next = clone(scene);
  if (key === "mode") {
    c.enabled = value !== "passive";
    if (!(getMechanism(c.mechanism).activeReactionCount || 0)) c.gasphaseOn = false;
  }
  else if (key === "initial") c.initialPpb[species] = value;
  else if (key === "mass-initial") c.initialMassUgM3[species] = value;
  else if (key === "gasphase") c.gasphaseOn = value;
  else if (key === "photo-scheme") c.photolysisScheme = value;
  else if (key === "j") c.photolysisRates[species] = value;
  else if (key === "dark") c.photolysisRates = Object.fromEntries(getMechanism(c.mechanism).photolysisNames.map((name) => [name, 0]));
  else if (key === "output")
    c.selectedSpecies = mechanismSpecies(c.mechanism).map((item) => item.name).filter((item) => item === species ? value : c.selectedSpecies.includes(item));
  next.chemistry = c;
  if (c.enabled) next.run.neutral = false;
  try { commit(next); }
  catch (error) { openChemistry(); throw error; }
  openChemistry();
}

function refresh() {
  if (!user) return;
  $("#scene-name").value = scene.name;
  $("#workspace-case").textContent = `WORKSPACE / ${scene.caseName}`;
  updateDetails();
  $("#object-count").textContent = scene.objects.length;
  $("#object-list").innerHTML = scene.objects
    .map(
      (o) =>
        `<button class="object ${o.id === selected ? "selected" : ""}" data-select="${o.id}"><i class="swatch ${o.type}" style="background:${materialColor(o)}"></i><span>${esc(o.name)}</span><small>${o.type === "source" ? (scene.chemistry?.enabled ? chemistrySpeciesLabel() : scene.species) : o.h + " m"}</small></button>`,
    )
    .join("");
  const o = scene.objects.find((o) => o.id === selected);
  let props = "";
  if (o) {
    props =
      field(t("name"), "name", o.name, "prop", "text", true) +
      field("X / m", "x", o.x) +
      field("Y / m", "y", o.y);
    if (o.type === "source")
      props +=
        field("X₂ / m", "x2", o.x2) +
        field("Y₂ / m", "y2", o.y2) +
        field(t("lineWidth"), "width", o.width) +
        (scene.chemistry?.enabled
          ? chemistryFluxFields(o.chemistryFlux, "chemflux", o.chemistryMassFlux) + `<p class="help full">${esc(t("chemistrySourceNote"))}</p>`
          : field(
          t("flux") + " / " + fluxUnit(),
          "flux",
          o.flux,
          "prop",
          "number",
          true,
        ));
    else {
      props +=
        field(t(o.type === "cylinder" ? "diameter" : "width"), "w", o.w) +
        (o.type === "cylinder" ? "" : field(t("depth"), "d", o.d)) +
        (isSurface(o)
          ? ""
          : field(t("base"), "base", o.base) + field(t("top"), "h", o.h));
      props += isSolid(o)
        ? field(t("group"), "group", o.group, "prop", "number", true)
        : isSurface(o)
          ? surfaceFields(o)
          : field("LAD / m² m⁻³", "lad", o.lad, "prop", "number", true);
      if (isSolid(o)) props += materialFields(o);
    }
  }
  $("#inspector").innerHTML =
    `<p class="section-label">${esc(t("properties"))}${o ? `<span>#${o.id}</span>` : ""}</p>${o ? `<div class="inspector-title">${esc(t(o.type))}</div><div class="fields">${props}</div>${o.type === "hedge" || o.type === "tree" ? `<div class="field-row">${button("edit-profile", "verticalLad")}</div>` : ""}${isSolid(o) ? `<p class="help">${esc(t(scene.run.surface_mode === "energy" ? "materialNote" : "defaultMaterial"))}</p>${button("thermal", "thermal")}` : ""}${o.type === "source" ? `${sourceAxis(o) === "legacy" ? `<p class="help">${esc(t("legacySource"))}</p>` : ""}` : `<div class="field-row">${button("plane-top", "useTop")}${button("plane-base", "useBase")}</div>`}<div class="field-row">${button("move-object", "moveObject")}${o.type !== "source" && !isSurface(o) ? button("height-edit", "heightEdit") : ""}</div>${o.profile ? `<p class="help">${esc(t("profile"))}</p>` : ""}<div class="field-row">${button("duplicate", "duplicate")}${button("array", "layoutArray")}${button("delete", "delete", "danger")}</div>` : `<p class="help">${esc(t("empty"))}</p>`}`;
  $("#brush-settings").innerHTML =
    mode === "source"
      ? `<p class="section-label">${esc(t("sourceSettings"))}</p><div class="fields">${speciesSelect()}${field(t("widthCells"), "widthCells", sourceBrush.widthCells, "sourcebrush")}${scene.chemistry?.enabled ? chemistryFluxFields(sourceBrush.chemistryFlux, "chembrush", sourceBrush.chemistryMassFlux) : field(t("flux") + " / " + fluxUnit(), "flux", sourceBrush.flux, "sourcebrush", "number", true)}</div><p class="help">${esc(t("sourceSnap"))}</p><details><summary>${esc(t("pollutant"))}</summary><p class="help">${esc(t(scene.chemistry?.enabled ? "chemistrySourceNote" : "passiveNote"))}</p></details>`
      : `<div class="segmented drawing-style"><button data-drawstyle="draw" class="${drawStyle === "draw" ? "active" : ""}">${esc(t("drawRegion"))}</button><button data-drawstyle="stamp" class="${drawStyle === "stamp" ? "active" : ""}">${esc(t("stampBlock"))}</button></div><div class="fields">${field(t(mode === "cylinder" ? "diameter" : "width"), "w", brush.w, "brush")}${mode === "cylinder" ? "" : field(t("depth"), "d", brush.d, "brush")}${field(t("height"), "height", brush.height, "brush")}${field(t("plane"), "plane", brush.plane, "brush")}${mode === "hedge" ? field("LAD / m² m⁻³", "lad", brush.lad, "brush") : ""}</div><p class="help">${esc(t("colorNote"))}</p>`;
  if (isSurface(mode))
    $("#brush-settings").innerHTML =
      `<p class="help">${esc(t("surfaceNote"))}</p>${scene.run.surface_mode !== "energy" ? button("enable-energy", "enableEnergy", "wide primary") : `<p class="success">LSM / USM · ${esc(t("energyMode"))}</p>`}`;
  if (isSurface(mode))
    $("#brush-settings").innerHTML +=
      `<p class="section-label">${esc(t("materialLibrary"))}</p>${paletteCards(true)}${button("palette", "allMaterials", "wide subtle")}`;
  $("#resize-controls").innerHTML =
    o && o.type !== "source"
      ? `<span>${esc(t("resizeAxes"))}</span>${["x", "y", ...(isSurface(o) ? [] : ["z"])].map((a) => `<button data-resize-axis="${a}" class="axis-${a} ${mode === "heightEdit" && resizeAxis === a ? "active" : ""}">${a.toUpperCase()} · ${esc(t(a === "x" ? "width" : a === "y" ? "depth" : "height"))}</button>`).join("")}<small>${esc(t("handleHint"))}</small>`
      : "";
  filterObjects();
  syncPlaneControls();
  const d = scene.domain,
    g = gridInfo(scene);
  $("#domain-fields").innerHTML =
    field(t("length"), "lx", d.lx, "domain") +
    field(t("domainWidth"), "ly", d.ly, "domain") +
    ["dx", "dy", "dz", "nz"]
      .map((k) => field(k + (k === "nz" ? "" : " / m"), k, d[k], "domain"))
      .join("");
  $("#geo-fields").innerHTML =
    [
      "origin_lat",
      "origin_lon",
      "origin_x",
      "origin_y",
      "origin_z",
      "rotation_angle",
    ]
      .map((k) => field(k, k, d[k], "domain"))
      .join("") +
    field("origin_time", "origin_time", d.origin_time, "domain", "text", true);
  $("#grid-note").textContent =
    `PALM nx=${g.nx - 1}, ny=${g.ny - 1}, nz=${d.nz}\nx=${g.nx} · y=${g.ny} · z=${g.nz}`;
  $("#stats").innerHTML =
    `<div><small>${esc(t("domain"))}</small><strong>${d.lx} × ${d.ly} × ${d.nz * d.dz} <em>m</em></strong></div><div><small>buildings_3d</small><strong>${(g.voxelCells / 1e6).toFixed(2)} <em>M</em></strong></div><div><small>${esc(t("source"))}</small><strong>${scene.objects.filter((o) => o.type === "source").length} <em>${scene.chemistry?.enabled ? chemistrySpeciesLabel() : scene.species}</em></strong></div>`;
  $("#image-controls").innerHTML = imageObj
    ? `<p class="help">${esc(t("imageNote"))}</p><label class="field">${esc(t("opacity"))}<input id="opacity" type="range" min="0" max="1" step=".05" value="${imageOpacity}"></label>${button("remove-image", "removeImage", "wide subtle")}`
    : "";
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  document
    .querySelectorAll("[data-view]")
    .forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  document
    .querySelectorAll("[data-tab]")
    .forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  $('[data-action="undo"]').disabled = !history.length;
  $('[data-action="redo"]').disabled = !future.length;
  $('[data-action="grid"]').classList.toggle("active", showGrid);
  for (const [key, active] of [
    ["materials", showMaterials],
    ["emissions", showEmissions],
  ]) {
    const control = $(`[data-action="${key}"]`);
    control.classList.toggle("active", active);
    control.setAttribute("aria-pressed", String(active));
  }
  $("#emission-note").textContent = t(
    motionPreference?.matches ? "emissionReduced" : "emissionDemo",
  );
  $("#emission-note").classList.toggle("hidden", !showEmissions);
  $("#stage-help").textContent = t(
    ["building", "hedge", ...SURFACE_TYPES].includes(mode)
      ? drawStyle === "draw"
        ? "hintDraw"
        : "hintBuilding"
      : mode === "source"
        ? "hintSource"
        : mode === "heightEdit"
          ? "hintHeight"
          : mode === "erase"
            ? "hintErase"
            : mode === "orbit"
              ? "hintOrbit"
              : mode === "pan"
                ? "hintPan"
                : "hintSelect",
  );
  $("#scene-panel").classList.toggle("hidden", tab !== "scene");
  $("#p3d-panel").classList.toggle("hidden", tab !== "p3d");
  if (tab === "p3d") renderP3d();
  render();
  syncEmissionAnimation();
}
function fluxUnit() {
  if (scene.chemistry?.enabled) return massSpecies(scene.chemistry.mechanism).length ? "gas: µmol m⁻² s⁻¹; particles: µg m⁻² s⁻¹" : "µmol m⁻² s⁻¹";
  return scene.species === "PM2.5" ? "kg m⁻² s⁻¹" : "ppm m s⁻¹";
}
function renderP3d() {
  const r = scene.run;
  let preview = "";
  try {
    preview = exportP3d(scene);
  } catch (e) {
    preview = errorMessage(e);
  }
  $("#p3d-panel").innerHTML =
    `<div class="p3d-intro"><h2>${esc(t("p3d"))}</h2><p class="help">${esc(t("p3dNote"))}</p><div class="field-row">${button("chemistry-settings", "chemistrySettings", "primary")}${button("thermal", "thermal")}${button("import-p3d", "importP3d")}${button("save-p3d", "downloadP3d", "primary")}${button("save-python", "downloadPy")}</div></div><div class="p3d-columns"><div class="p3d-form"><p class="section-label">${esc(t("runControls"))}</p><div class="fields">${field(t("caseName"), "caseName", scene.caseName, "scene", "text", true)}${["end_time", "dt_data_output", "dt_run_control", "dt_dots", "roughness_length", "omega", "mg_cycles", "recycling_width", "inflow_damping_height", "canopy_drag_coeff", "cthf"].map((k) => field(k, k, r[k], "run")).join("")}${selectField("psolver", "psolver", r.psolver, ["multigrid", "poisfft"])}${selectField("bc_lr", "bc_lr", r.bc_lr, ["cyclic", "dirichlet/radiation", "radiation/dirichlet"])}${selectField("bc_ns", "bc_ns", r.bc_ns, ["cyclic", "dirichlet/radiation", "radiation/dirichlet"])}${selectField("bc_uv_t", "bc_uv_t", r.bc_uv_t, ["neumann", "dirichlet"])}${selectField("bc_uv_b", "bc_uv_b", r.bc_uv_b, ["dirichlet", "neumann"])}<label class="check"><input type="checkbox" data-run="neutral" ${r.neutral ? "checked" : ""} ${scene.chemistry?.enabled ? "disabled" : ""}> neutral</label><label class="check"><input type="checkbox" data-run="inflow" ${r.inflow ? "checked" : ""}> ${esc(t("inflow"))}</label></div><details class="advanced"><summary>${esc(t("advanced"))}</summary><p class="help">${esc(t("advancedNote"))}</p><textarea id="p3d-extra" spellcheck="false">${esc(scene.p3dExtra)}</textarea>${button("apply-extra", "apply")}</details></div><div class="p3d-preview"><p class="section-label">${esc(t("preview"))}</p><pre>${esc(preview)}</pre><p class="help">${esc(t("notRun"))}</p></div></div>`;
}
async function download(data, name, type) {
  if (!desktop) fail("browserOnly");
  const result = await desktop.saveFile({ data, name, type });
  if (result.saved) toast(t("saved"));
  return result.saved;
}
function nextId() {
  return Math.max(0, ...scene.objects.map((o) => o.id)) + 1;
}
function addObject(type, rect) {
  const id = nextId();
  const o = { id, type, name: `${type} ${id}`, lad: 0.8, group: id, ...rect };
  selected = id;
  commit({ ...scene, objects: [...scene.objects, o] });
}
async function openExport() {
  toast(t("working"));
  await new Promise((r) => setTimeout(r, 30));
  lastExport = exportStatic(scene);
  const r = lastExport;
  modal(
    t("check"),
    `<p class="help">${esc(t(scene.chemistry?.enabled ? "chemistryExportReview" : "exportNote"))}</p><div class="readout">${r.variables.map((v) => `<code>${v.name}</code>`).join(" ")}<p>${(r.bytes.length / 1048576).toFixed(2)} MB · x ${r.nx} / y ${r.ny} / z ${r.nz}</p></div>${r.warnings.length ? `<ul class="warnings">${r.warnings.map((w) => `<li>${esc(t(w.code))}: ${esc(w.detail)}</li>`).join("")}</ul>` : `<p class="success">✓ ${esc(t("noWarnings"))}</p>`}<p class="help">${esc(t("notRun"))}</p><p class="help">${esc(t("caseExportNote"))}</p>`,
    `${button("save-case", "exportCase", "primary")}${button("save-static", "downloadNc")}${button("save-p3d", "downloadP3d")}${button("save-python", "downloadPy")}${button("save-report", "report")}`,
  );
}
async function action(a) {
  if (a === "skip-intro") {
    hideIntro();
    return;
  }
  if (a === "close") {
    pendingChemistrySwitch = null;
    $("#dialog").close();
    return;
  }
  if (!user) return;
  if (a === "chemistry-settings") {
    openChemistry();
    return;
  }
  if (a === "confirm-chemistry-switch") {
    pendingChemistrySwitch?.();
    return;
  }
  if (a === "cancel-chemistry-switch") {
    pendingChemistrySwitch = null;
    openChemistry();
    return;
  }
  if (a === "chemistry-dark") {
    changeChemistry("dark");
    return;
  }
  if (await workbenchAction(a)) return;
  if (a === "gallery") {
    openGallery();
    return;
  }
  if (a === "scene-check") {
    openSceneCheck();
    return;
  }
  if (a === "capture") {
    await captureScene();
    return;
  }
  if (a === "presentation") {
    togglePresentation();
    return;
  }
  if (a === "export-details") {
    await download(
      JSON.stringify(inspectionReport(scene, selected, probe?.cell), null, 2),
      scene.caseName + "_inspection.json",
      "application/json",
    );
    return;
  }
  if (a === "new-scene") {
    if (await confirmReplace()) {
      clearSceneDecorations();
      commit(blankScene());
      selected = null;
      mode = "select";
      resetCamera();
      refresh();
    }
    return;
  }
  if (a === "palette") {
    openPalette();
    return;
  }
  if (a === "envelope") {
    envelopeEditor();
    return;
  }
  if (a === "basic-envelope") {
    setBasicEnvelope(true);
    return;
  }
  if (a === "type-envelope") {
    setBasicEnvelope(false);
    return;
  }
  if (a === "preferences") {
    openPreferences();
    return;
  }
  if (a === "replay-intro") {
    $("#dialog").close();
    showIntro(true);
    return;
  }
  if (a === "focus") {
    focusSelection();
    return;
  }
  if (await advancedAction(a)) return;
  if (a === "load") $("#scene-file").click();
  if (a === "save") {
    const rev = revision;
    if (
      (await download(
        JSON.stringify(scene, null, 2),
        scene.caseName + ".json",
        "application/json",
      )) &&
      rev === revision
    )
      dirty = false;
  }
  if (a === "export") await openExport();
  if (a === "save-case") {
    if (!desktop?.exportCase) fail("browserOnly");
    const result = await desktop.exportCase(createCaseExport(scene));
    if (result.saved) toast(`${t("caseExported")} ${result.folder}`);
  }
  if (a === "save-static") {
    const r = lastExport || exportStatic(scene);
    await download(r.bytes, scene.caseName + "_static", "application/x-netcdf");
  }
  if (a === "save-p3d")
    await download(exportP3d(scene), scene.caseName + "_p3d", "text/x-fortran");
  if (a === "save-python")
    await download(
      exportPython(scene),
      "create_" + scene.caseName + ".py",
      "text/x-python",
    );
  if (a === "save-report") {
    const r = lastExport || exportStatic(scene);
    await download(
      JSON.stringify(
        {
          app: `Block4Palm ${APP_VERSION}`,
          case: scene.caseName,
          domain: scene.domain,
          species: scene.chemistry?.enabled ? scene.chemistry.selectedSpecies : scene.species,
          mode: scene.chemistry?.enabled ? "chemistry" : "passive_scalar",
          chemistry: normalizeChemistry(scene.chemistry),
          grid: { x: r.nx, y: r.ny, z: r.nz, zlad: r.nzlad },
          variables: r.variables.map((v) => ({
            name: v.name,
            dimensions: v.dims,
          })),
          warnings: r.warnings,
          sourceCells: scene.chemistry?.enabled
            ? new Set(scene.objects.filter((object) => object.type === "source" &&
                [...Object.values(object.chemistryFlux || {}), ...Object.values(object.chemistryMassFlux || {})].some((value) => value > 0))
                .flatMap((object) => sourceCells(object, scene.domain).map(({ i, j }) => `${i},${j}`))).size
            : Array.from(r.ssws).filter((v) => v !== 0).length,
          source_flux_units: fluxUnit(),
          palm_run_verified: false,
        },
        null,
        2,
      ),
      scene.caseName + "_report.json",
      "application/json",
    );
  }
  if (a === "undo") undo();
  if (a === "redo") undo(true);
  if (a === "grid") {
    showGrid = !showGrid;
    refresh();
  }
  if (a === "materials" || a === "emissions") {
    if (a === "materials") showMaterials = !showMaterials;
    else showEmissions = !showEmissions;
    localStorage.setItem(
      "aeroblock-" + a,
      (a === "materials" ? showMaterials : showEmissions) ? "on" : "off",
    );
    refresh();
  }
  if (a === "reset") {
    resetCamera();
    render();
  }
  if (a === "delete") {
    if (selected)
      commit({
        ...scene,
        objects: scene.objects.filter((o) => o.id !== selected),
      });
  }
  if (a === "duplicate") {
    const o = scene.objects.find((o) => o.id === selected);
    if (o) {
      const n = clone(o);
      n.id = nextId();
      n.name += " copy";
      let placed = null;
      const d = scene.domain;
      for (let j = 0; j < Math.round(d.ly / d.dy) && !placed; j++)
        for (let i = 0; i < Math.round(d.lx / d.dx) && !placed; i++) {
          const candidate = moveGeometry(n, i * d.dx - o.x, j * d.dy - o.y);
          try {
            validateScene({ ...scene, objects: [...scene.objects, candidate] });
            placed = candidate;
          } catch {}
        }
      if (!placed) fail("noSpace");
      Object.assign(n, placed);
      selected = n.id;
      commit({ ...scene, objects: [...scene.objects, n] });
    }
  }
  if (a === "preset" || a === "clear") {
    if (await confirmReplace()) {
      commit(
        a === "preset"
          ? exampleScene()
          : { ...scene, objects: [], name: "Untitled", caseName: "block4palm" },
      );
      selected = scene.objects[0]?.id;
      resetCamera();
      refresh();
    }
  }
  if (a === "import-p3d")
    modal(
      t("importP3d"),
      `<p class="help">${esc(t("p3dNote"))}</p><textarea id="p3d-input" spellcheck="false">${esc(exportP3d(scene))}</textarea>`,
      `${button("choose-p3d", "importFile")}${button("apply-p3d", "apply", "primary")}`,
    );
  if (a === "choose-p3d") $("#p3d-file").click();
  if (a === "apply-p3d") {
    commit(importP3d(scene, $("#p3d-input").value));
    $("#dialog").close();
    tab = "p3d";
    refresh();
    toast(t("loaded"));
  }
  if (a === "apply-extra") {
    parseNamelists($("#p3d-extra").value);
    const n = { ...scene, p3dExtra: $("#p3d-extra").value };
    exportP3d(n);
    commit(n);
    toast(t("loaded"));
  }
  if (a === "ai")
    modal(
      t("ai"),
      `<p class="help">${esc(t("aiNote"))}</p>${button("copy-prompt", "copyPrompt")}<textarea id="ai-json" spellcheck="false" placeholder="JSON"></textarea>`,
      button("apply-json", "importJson", "primary"),
    );
  if (a === "copy-prompt") {
    await desktop.copyText(aiPrompt(scene));
    toast(t("copied"));
  }
  if (a === "apply-json") {
    let value = $("#ai-json")
      .value.trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    const n = validateScene(JSON.parse(value));
    if (await confirmReplace()) {
      commit(n);
      $("#dialog").close();
      toast(t("loaded"));
    }
  }
  if (a === "image") $("#image-file").click();
  if (a === "remove-image") {
    imageObj = null;
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = null;
    refresh();
  }
  if (a === "account")
    modal(
      t("account"),
      `<p class="account-name">${esc(user.username)}</p><label class="field">${esc(t("oldPassword"))}<input id="old-password" type="password" autocomplete="current-password"></label><label class="field">${esc(t("newPassword"))}<input id="new-password" type="password" autocomplete="new-password"></label><p class="help">${esc(t("passwordRule"))}</p>`,
      `${button("logout", "logout")}${button("change-password", "changePassword", "primary")}`,
    );
  if (a === "change-password") {
    const result = await desktop.changePassword(
      $("#old-password").value,
      $("#new-password").value,
    );
    if (!result.ok) fail(result.code);
    $("#dialog").close();
    toast(t("passwordChanged"));
  }
  if (a === "logout") {
    if (await confirmReplace()) {
      await flushDraft();
      await desktop.logout();
      user = null;
      scene = validateScene(blankScene());
      analysisCache = null;
      history = [];
      future = [];
      dirty = false;
      selected = null;
      draftNotice = "";
      clearSceneDecorations();
      dirty = false;
      history = [];
      future = [];
      scene = validateScene(blankScene());
      selected = null;
      probe = null;
      presentation = false;
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageObj = null;
      imageUrl = null;
      $("#dialog").close();
      mountLogin();
    }
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.action) {
    action(b.dataset.action).catch(showError);
    return;
  }
  if (!user) return;
  if (b.dataset.sectionAxis) {
    sectionState = { axis: b.dataset.sectionAxis, index: 0 };
    openSections();
    return;
  }
  if (b.dataset.showcase) {
    loadShowcase(b.dataset.showcase).catch(showError);
    return;
  }
  if (b.dataset.inspectorPage) {
    inspectorPage = b.dataset.inspectorPage;
    updateDetails();
    return;
  }
  if (b.dataset.palette) {
    choosePalette(b.dataset.palette);
    return;
  }
  if (b.dataset.resizeAxis) {
    cancelGesture();
    resizeAxis = b.dataset.resizeAxis;
    mode = "heightEdit";
    refresh();
    return;
  }
  if (b.dataset.mode) {
    cancelGesture();
    mode = b.dataset.mode;
    ghost = null;
    tab = "scene";
    refresh();
  }
  if (b.dataset.drawstyle) {
    cancelGesture();
    drawStyle = b.dataset.drawstyle;
    refresh();
  }
  if (b.dataset.ladremove !== undefined) {
    profileDraft.points.splice(Number(b.dataset.ladremove), 1);
    renderProfileEditor();
  }
  if (b.dataset.view) {
    cancelGesture();
    view = b.dataset.view;
    ghost = null;
    refresh();
  }
  if (b.dataset.tab) {
    cancelGesture();
    tab = b.dataset.tab;
    refresh();
  }
  if (b.dataset.select) {
    cancelGesture();
    selected = Number(b.dataset.select);
    probe = null;
    refresh();
  }
});
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "login-form") return;
  e.preventDefault();
  const b = e.target.querySelector("button");
  b.disabled = true;
  try {
    if (!desktop) fail("browserOnly");
    if (accountSetup === null) return;
    if (accountSetup && $("#password").value !== $("#confirm-password").value)
      fail("passwordMismatch");
    const result = await desktop[accountSetup ? "createAccount" : "login"](
      $("#username").value.trim(),
      $("#password").value,
    );
    if (!result.ok) {
      if (result.code === "setupClosed") {
        accountSetup = false;
        mountLogin();
      }
      fail(result.code);
    }
    accountSetup = false;
    user = result.user;
    mountEditor();
  } catch (err) {
    $("#login-error").textContent = errorMessage(err);
    b.disabled = false;
  }
});
document.addEventListener("change", async (e) => {
  const el = e.target;
  try {
    if (el.id === "language") {
      setLanguage(el.value);
      return;
    }
    if (!user) return;
    const value =
      el.type === "checkbox"
        ? el.checked
        : el.type === "number" || el.dataset.numeric
          ? el.value.trim()
            ? Number(el.value)
            : NaN
          : el.value;
    if (el.dataset.chemMode) {
      changeChemistry("mode", value);
      return;
    }
    if (el.dataset.chemInitial) {
      changeChemistry("initial", value, el.dataset.chemInitial);
      return;
    }
    if (el.dataset.chemMassInitial) {
      changeChemistry("mass-initial", value, el.dataset.chemMassInitial);
      return;
    }
    if (el.dataset.chemMechanism) {
      requestChemistryMechanism(value);
      return;
    }
    if (el.dataset.chemPhotoScheme) {
      changeChemistry("photo-scheme", value);
      return;
    }
    if (el.dataset.chemJ) {
      changeChemistry("j", el.value.trim() === "" ? null : value, el.dataset.chemJ);
      return;
    }
    if (el.id === "chemistry-filter") {
      chemistryGroup = value;
      refreshChemistryRows();
      return;
    }
    if (el.dataset.chemSourceAll) {
      chemistrySourceExpanded[el.dataset.chemSourceAll] = value;
      refreshChemistryFluxList(el.dataset.chemSourceAll);
      return;
    }
    if (el.dataset.chemOutput) {
      changeChemistry("output", value, el.dataset.chemOutput);
      return;
    }
    if (el.dataset.chemGasphase) {
      changeChemistry("gasphase", value);
      return;
    }
    if (el.dataset.chemflux || el.dataset.chembrush || el.dataset.chemmassflux || el.dataset.chemmassbrush) {
      if (!Number.isFinite(value) || value < 0) fail("chemistryFluxInvalid");
      const mass = !!(el.dataset.chemmassflux || el.dataset.chemmassbrush);
      const species = el.dataset.chemflux || el.dataset.chembrush || el.dataset.chemmassflux || el.dataset.chemmassbrush;
      if (!(mass ? massSpecies(scene.chemistry.mechanism) : gasSpecies(scene.chemistry.mechanism)).includes(species)) fail("chemistryFluxInvalid");
      const key = mass ? "chemistryMassFlux" : "chemistryFlux";
      if (el.dataset.chembrush || el.dataset.chemmassbrush) {
        sourceBrush[key][species] = value;
      } else {
        const next = clone(scene), object = next.objects.find((item) => item.id === selected);
        if (object?.type === "source") {
          object[key] = { ...object[key], [species]: value };
          commit(next);
        }
      }
      return;
    }
    if (el.id === "section-fit") {
      sectionFit = el.checked;
      paintSection();
      return;
    }
    if (el.id === "section-index") {
      sectionState.index = Number(el.value);
      paintSection();
      return;
    }
    if (el.dataset.array) {
      updateArrayPreview();
      return;
    }
    if (el.dataset.envelope) {
      changeEnvelope(el.dataset.envelope, value, el.dataset.layer);
      return;
    }
    if (el.dataset.thermal) {
      const run = { ...scene.run, [el.dataset.thermal]: value };
      if (el.dataset.thermal === "surface_mode" && value === "energy")
        run.neutral = false;
      if (
        el.dataset.thermal !== "surface_mode" &&
        /heatflux/.test(el.dataset.thermal) &&
        value !== 0
      )
        run.neutral = false;
      commit({ ...scene, run });
      openThermal();
    }
    if (el.dataset.prop) {
      const n = clone(scene),
        o = n.objects.find((o) => o.id === selected);
      if (o) {
        const key = el.dataset.prop,
          oldAxis = sourceAxis(o);
        o[key] = value;
        if (isSolid(o) && Object.hasOwn(MATERIAL_DEFAULTS, key))
          for (const part of n.objects)
            if (isSolid(part) && part.group === o.group) part[key] = value;
        if (
          o.type !== "source" &&
          ["x", "y", "w", "d", "base", "h"].includes(key)
        ) {
          const step = ["x", "w"].includes(key)
            ? scene.domain.dx
            : ["y", "d"].includes(key)
              ? scene.domain.dy
              : scene.domain.dz;
          o[key] = +(Math.round(value / step) * step).toFixed(10);
          const old = scene.objects.find((v) => v.id === o.id);
          if (key === "h" && o.profile)
            Object.assign(o, resizedHeight(old, o.h - old.h, scene.domain));
          if (key === "base" && o.profile)
            o.profile = o.profile.map(([z, v]) => [z + o.base - old.base, v]);
        }
        if (o.type === "cylinder" && key === "w") o.d = value;
        if (
          o.type === "source" &&
          ["x", "y", "x2", "y2", "width"].includes(key)
        ) {
          if (
            !Number.isFinite(value) ||
            (["x", "y", "x2", "y2"].includes(key) && value < 0) ||
            (key === "width" && value <= 0)
          )
            fail("invalidSource");
          const axis = oldAxis === "legacy" ? "auto" : oldAxis;
          const aligned =
            axis === "auto"
              ? Math.abs(o.x2 - o.x) >= Math.abs(o.y2 - o.y)
                ? "x"
                : "y"
              : axis;
          const step = aligned === "x" ? scene.domain.dy : scene.domain.dx;
          Object.assign(
            o,
            axisSource(
              { x: o.x, y: o.y },
              { x: o.x2, y: o.y2 },
              scene.domain,
              Math.max(1, Math.round(o.width / step)),
              axis,
            ),
          );
        }
        if (el.dataset.prop === "lad") delete o.profile;
        commit(n);
      }
    }
    if (el.dataset.domain) {
      commit({
        ...scene,
        domain: { ...scene.domain, [el.dataset.domain]: value },
      });
    }
    if (el.dataset.run) {
      const run = { ...scene.run, [el.dataset.run]: value };
      if (/heatflux/.test(el.dataset.run) && value !== 0) run.neutral = false;
      commit({ ...scene, run });
    }
    if (el.dataset.scene) commit({ ...scene, [el.dataset.scene]: value });
    if (el.id === "scene-name") commit({ ...scene, name: el.value });
    if (el.dataset.brush) {
      if (
        !Number.isFinite(value) ||
        (["plane", "lad"].includes(el.dataset.brush) ? value < 0 : value <= 0)
      )
        fail("positive");
      brush[el.dataset.brush] = value;
      if (el.dataset.brush === "plane") {
        setWorkPlane(value);
      }
      if (mode === "cylinder" && el.dataset.brush === "w") brush.d = value;
      ghost = null;
      refresh();
    }
    if (el.dataset.sourcebrush) {
      if (
        !Number.isFinite(value) ||
        (el.dataset.sourcebrush === "widthCells"
          ? value < 1 || !Number.isInteger(value)
          : value < 0)
      )
        fail("invalidSource");
      sourceBrush[el.dataset.sourcebrush] = value;
    }
    if (el.id === "plane-slider") {
      refresh();
    }
    if (el.id === "plane-z") {
      setWorkPlane(Number(el.value));
      refresh();
    }
    if (el.id === "work-grid") {
      showWorkGrid = el.checked;
      render();
    }
    if (el.dataset.ladrow !== undefined) {
      profileDraft.points[Number(el.dataset.ladrow)][
        Number(el.dataset.ladcol)
      ] = value;
      updateProfilePlot();
    }
    if (el.id === "species") {
      commit({ ...scene, species: el.value });
    }
    if (el.id === "scene-file") {
      const f = el.files[0];
      el.value = "";
      if (f) {
        if (f.size > 5e6) fail("fileLarge");
        const raw = JSON.parse(await f.text());
        const n = validateScene(raw, { allowOverlap: true });
        const conflicts = collisionPairs(n);
        if (conflicts.length) {
          pendingImport = n;
          modal(
            t("overlap"),
            `<p>${esc(t("importOverlap"))}</p><ul>${conflicts
              .slice(0, 20)
              .map(([a, b]) => `<li>${esc(a.name)} ↔ ${esc(b.name)}</li>`)
              .join("")}</ul>`,
            `${button("close", "cancel")}${button("import-repair", "repairImport", "primary")}`,
          );
          return;
        }
        if (await confirmReplace()) {
          commit(n);
          dirty = false;
          resetCamera();
          refresh();
          toast(t("loaded"));
        }
      }
    }
    if (el.id === "p3d-file") {
      const f = el.files[0];
      el.value = "";
      if (f) {
        if (f.size > 1e5) fail("fileLarge");
        const text = await f.text();
        parseNamelists(text);
        if ($("#p3d-input")) $("#p3d-input").value = text;
      }
    }
    if (el.id === "image-file") {
      const f = el.files[0];
      el.value = "";
      if (f) {
        if (f.size > 20e6) fail("fileLarge");
        const url = URL.createObjectURL(f),
          img = new Image();
        img.onload = () => {
          if (imageUrl) URL.revokeObjectURL(imageUrl);
          imageUrl = url;
          imageObj = img;
          view = "2d";
          zoom = 1;
          refresh();
          toast(t("imageNote"));
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          toast(t("error"), true);
        };
        img.src = url;
      }
    }
  } catch (err) {
    showError(err);
    if (user) refresh();
    if (el.dataset.envelope) envelopeEditor();
  }
});
document.addEventListener("input", (e) => {
  if (user && e.target.id === "chemistry-search") {
    chemistryQuery = e.target.value;
    refreshChemistryRows();
    return;
  }
  if (user && e.target.dataset?.chemSourceSearch) {
    const target = e.target.dataset.chemSourceSearch;
    chemistrySourceQueries[target] = e.target.value;
    refreshChemistryFluxList(target);
    return;
  }
  if (user && e.target.id === "section-slider") {
    sectionState.index = Number(e.target.value);
    paintSection();
    return;
  }
  if (e.target.id === "object-search") {
    objectQuery = e.target.value;
    filterObjects();
    return;
  }
  if (e.target.id === "plane-slider") {
    setWorkPlane(Number(e.target.value));
    if ($("#plane-z")) $("#plane-z").value = brush.plane;
    render();
  }

  if (e.target.id === "opacity") {
    imageOpacity = Number(e.target.value);
    render();
  }
});
document.addEventListener("keydown", (e) => {
  if (introActive && e.key === "Escape") {
    e.preventDefault();
    hideIntro();
    return;
  }
  if (
    !user ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) ||
    $("#dialog").open
  )
    return;
  if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === "f") {
    e.preventDefault();
    focusSelection();
    return;
  }
  if (
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    ["x", "y", "z"].includes(e.key.toLowerCase())
  ) {
    cancelGesture();
    resizeAxis = e.key.toLowerCase();
    mode = "heightEdit";
    refresh();
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    spaceHeld = true;
  }
  if (mode !== "source" && (e.key === "PageUp" || e.key === "PageDown")) {
    e.preventDefault();
    setWorkPlane(brush.plane + (e.key === "PageUp" ? 1 : -1) * scene.domain.dz);
    refresh();
  }
  const ctrl = e.ctrlKey || e.metaKey,
    key = e.key.toLowerCase();
  if (ctrl && ["s", "o", "e", "z", "y"].includes(key)) {
    e.preventDefault();
    action(
      key === "s"
        ? "save"
        : key === "o"
          ? "load"
          : key === "e"
            ? "export"
            : key === "y" || e.shiftKey
              ? "redo"
              : "undo",
    ).catch(showError);
  }
  if (e.key === "Escape") {
    if (presentation) togglePresentation();
    cancelGesture();
    mode = "select";
    refresh();
  }
  if (e.key === "Delete") action("delete").catch(showError);
});
document.addEventListener("keyup", (e) => {
  if (e.code === "Space") spaceHeld = false;
});
window.addEventListener("blur", () => {
  spaceHeld = false;
  cancelGesture();
});
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
function polygon(points, fill, stroke, width = 1) {
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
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
}
function color(o, shade = 1, alpha = 1) {
  return materialColor(o, shade, alpha);
}
function treeFaces(o) {
  const result = [],
    nu = 12,
    nv = 8;
  const point = (i, j) => {
    const a = (i / nu) * Math.PI * 2,
      b = -Math.PI / 2 + (j / nv) * Math.PI;
    return [
      o.x + o.w / 2 + (o.w / 2) * Math.cos(b) * Math.cos(a),
      o.y + o.d / 2 + (o.d / 2) * Math.cos(b) * Math.sin(a),
      (o.h + o.base) / 2 + ((o.h - o.base) / 2) * Math.sin(b),
    ];
  };
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = ((i + 0.5) / nu) * Math.PI * 2,
        b = -Math.PI / 2 + ((j + 0.5) / nv) * Math.PI;
      const nx = Math.cos(b) * Math.cos(a),
        ny = Math.cos(b) * Math.sin(a),
        nz = Math.sin(b);
      if (
        -nx * projection.s * projection.b -
          ny * projection.c * projection.b +
          nz * projection.a <=
        0
      )
        continue;
      result.push({
        axis: "tree",
        value: o.h,
        points: [
          point(i, j),
          point(i + 1, j),
          point(i + 1, j + 1),
          point(i, j + 1),
        ],
        shade: 0.85 + 0.2 * nz + 0.12 * nx,
      });
    }
  return result;
}
function resetCamera() {
  angle = -0.62;
  zoom = 1;
  camera = { panX: 0, panY: 0, pitch: 0.5 };
  frameHeight = Math.max(
    4,
    brush.plane + brush.height,
    ...scene.objects.filter((o) => o.type !== "source").map((o) => o.h),
  );
}
function setWorkPlane(value) {
  if (!Number.isFinite(value)) fail("invalidNumber");
  const d = scene.domain;
  brush.plane = +Math.max(
    0,
    Math.min((d.nz - 2) * d.dz, Math.round(value / d.dz) * d.dz),
  ).toFixed(10);
  ghost = null;
}
function syncPlaneControls() {
  const d = scene.domain;
  setWorkPlane(brush.plane);
  const groundMode = mode === "source" || isSurface(mode),
    planeValue = groundMode ? 0 : brush.plane,
    disabled = groundMode ? "disabled" : "";
  $("#plane-controls").innerHTML =
    `<div class="plane-title">${esc(t("workPlane"))}</div><div class="plane-row"><button data-action="plane-down" ${disabled} aria-label="Z − Δz">−</button><label>Z <input id="plane-z" ${disabled} type="number" step="${d.dz}" min="0" max="${(d.nz - 2) * d.dz}" value="${planeValue}"> m</label><button data-action="plane-up" ${disabled} aria-label="Z + Δz">+</button><input id="plane-slider" ${disabled} aria-label="${esc(t("plane"))}" type="range" min="0" max="${(d.nz - 2) * d.dz}" step="${d.dz}" value="${planeValue}"><label class="check"><input id="work-grid" type="checkbox" ${showWorkGrid ? "checked" : ""}>${esc(t("planeGrid"))}</label></div>`;
}
function cancelGesture() {
  if (pointer?.before) scene = pointer.before;
  pointer = null;
  ghost = null;
}
function visibleFace(f) {
  return (
    (f.axis === "x"
      ? -projection.s * projection.b
      : f.axis === "y"
        ? -projection.c * projection.b
        : projection.a) *
      (f.normal ?? 1) >
    1e-8
  );
}
function sourceFaces(o, blocked, z = 0.025) {
  const d = scene.domain,
    nx = Math.round(d.lx / d.dx),
    cells = sourceCells(o, d).filter(({ i, j }) => !blocked[j * nx + i]);
  return mergeCellRows(cells).map(({ j, i0, i1 }) => ({
    axis: "z",
    normal: 1,
    value: z,
    shade: 1,
    sourceRun: { j, i0, i1 },
    points: [
      [i0 * d.dx, j * d.dy, z],
      [i1 * d.dx, j * d.dy, z],
      [i1 * d.dx, (j + 1) * d.dy, z],
      [i0 * d.dx, (j + 1) * d.dy, z],
    ],
  }));
}
function canopyFaces(o) {
  if (!o.profile) return cuboidFaces(o);
  const points = [
    o.base,
    ...o.profile.map((p) => p[0]).filter((z) => z > o.base && z < o.h),
    o.h,
  ].sort((a, b) => a - b);
  const maximum = Math.max(0.001, ...o.profile.map((p) => p[1])),
    faces = cuboidFaces(o).slice(0, 2);
  const stride = Math.max(1, Math.ceil((points.length - 1) / 80));
  for (let n = 0; n < points.length - 1; n += stride) {
    const base = points[n],
      h = points[Math.min(points.length - 1, n + stride)],
      value = profileValue(o, (base + h) / 2);
    for (const f of cuboidFaces({ ...o, base, h }).filter(
      (f) => f.axis !== "z",
    ))
      faces.push({ ...f, shade: f.shade * (0.6 + (0.65 * value) / maximum) });
  }
  return faces;
}
function objectFaces(o, blocked) {
  return isSurface(o)
    ? cuboidFaces({ ...o, base: 0, h: 0.012 }).filter((f) => f.axis === "z")
    : o.type === "source"
      ? sourceFaces(o, blocked)
      : o.type === "cylinder"
        ? cylinderFaces(o, scene.domain)
        : o.type === "tree"
          ? treeFaces(o)
          : o.type === "hedge"
            ? canopyFaces(o)
            : cuboidFaces(o);
}
function line3(a, b, stroke, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...projection.project(...a));
  ctx.lineTo(...projection.project(...b));
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}
function visibleLine3(a, b, stroke, width = 1) {
  ctx.beginPath();
  for (const [start, end] of visibleLineSegments(a, b, faces, projection)) {
    ctx.moveTo(...start);
    ctx.lineTo(...end);
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}
function stopEmissionAnimation() {
  if (animationId !== null) window.cancelAnimationFrame?.(animationId);
  animationId = null;
  if (fxCtx && fxCanvas) fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
}
function prepareEmissionCanvas(width, height, ratio) {
  if (!fxCanvas || !fxCtx) return;
  if (fxCanvas.width !== canvas.width || fxCanvas.height !== canvas.height) {
    fxCanvas.width = canvas.width;
    fxCanvas.height = canvas.height;
  }
  fxCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (fxScene !== scene) {
    const visibleSources = scene.chemistry?.enabled
      ? { ...scene, objects: scene.objects.map((object) => object.type === "source"
          ? { ...object, flux: [...Object.values(object.chemistryFlux || {}), ...Object.values(object.chemistryMassFlux || {})].some((value) => value > 0) ? 1 : 0 }
          : object) }
      : scene;
    fxSeeds = emissionSeeds(visibleSources);
    fxScene = scene;
  }
}
function emissionActive() {
  return (
    user &&
    tab === "scene" &&
    showEmissions &&
    !document.hidden &&
    !motionPreference?.matches &&
    fxSeeds.length > 0
  );
}
function paintEmissions(seconds) {
  if (!fxCanvas || !fxCtx || !projection) return;
  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  if (!emissionActive()) return;
  const particles = emissionFrame(fxSeeds, seconds, scene.domain);
  for (const particle of particles) {
    const z = view === "2d" ? 0.05 : particle.z;
    const [x, y] = projection.project(particle.x, particle.y, z);
    if (
      pointOccluded(
        x,
        y,
        view === "2d" ? z : projection.depth(particle.x, particle.y, z),
        faces,
        projection,
        view,
      )
    )
      continue;
    fxCtx.globalAlpha = particle.alpha;
    if (view === "2d") {
      fxCtx.beginPath();
      fxCtx.arc(x, y, 2 + particle.age * 5, 0, Math.PI * 2);
      fxCtx.strokeStyle = "#ffd190";
      fxCtx.lineWidth = 1.1;
      fxCtx.stroke();
    } else {
      fxCtx.fillStyle = "#ffbc7040";
      fxCtx.beginPath();
      fxCtx.arc(x, y, particle.radius * 2, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.fillStyle = "#ffe3ac";
      fxCtx.beginPath();
      fxCtx.arc(x, y, particle.radius, 0, Math.PI * 2);
      fxCtx.fill();
    }
  }
  fxCtx.globalAlpha = 1;
}
function emissionTick(timestamp) {
  animationId = null;
  if (!emissionActive()) {
    stopEmissionAnimation();
    return;
  }
  if (timestamp - lastAnimationTime >= 1000 / 30) {
    paintEmissions(timestamp / 1000);
    lastAnimationTime = timestamp;
  }
  animationId = window.requestAnimationFrame?.(emissionTick) ?? null;
}
function syncEmissionAnimation() {
  if (!emissionActive()) {
    stopEmissionAnimation();
    return;
  }
  if (animationId === null)
    animationId = window.requestAnimationFrame?.(emissionTick) ?? null;
}
document.addEventListener("visibilitychange", syncEmissionAnimation);
motionPreference?.addEventListener("change", () => {
  if (motionPreference?.matches) hideIntro();
  if (user) refresh();
});
function drawWorkGrid(overlay = false) {
  if (!showWorkGrid) return;
  const d = scene.domain,
    p = projection.project,
    z = mode === "source" || isSurface(mode) ? 0 : brush.plane;
  const sx = d.dx * Math.max(1, Math.ceil(6 / (d.dx * projection.scale))),
    sy = d.dy * Math.max(1, Math.ceil(6 / (d.dy * projection.scale)));
  if (overlay) {
    if (z <= 0 || view !== "3d") return;
    for (let x = 0; x < d.lx + 1e-8; x += sx)
      visibleLine3([x, 0, z], [x, d.ly, z], "#a1e8c64a", 0.7);
    for (let y = 0; y < d.ly + 1e-8; y += sy)
      visibleLine3([0, y, z], [d.lx, y, z], "#a1e8c64a", 0.7);
    for (const [a, b] of [
      [
        [0, 0, z],
        [d.lx, 0, z],
      ],
      [
        [d.lx, 0, z],
        [d.lx, d.ly, z],
      ],
      [
        [d.lx, d.ly, z],
        [0, d.ly, z],
      ],
      [
        [0, d.ly, z],
        [0, 0, z],
      ],
    ])
      visibleLine3(a, b, "#b7ecd0aa", 1.2);
    return;
  }
  if (view !== "3d") return;
  const H = Math.min(
      d.nz * d.dz,
      Math.max(frameHeight, brush.plane + brush.height),
    ),
    fx = projection.s < 0 ? 0 : d.lx,
    fy = projection.c < 0 ? 0 : d.ly;
  const sz =
    d.dz *
    Math.max(
      1,
      Math.ceil(
        10 / (d.dz * Math.max(0.05, Math.abs(projection.b)) * projection.scale),
      ),
    );
  for (let zz = 0; zz <= H + 1e-8; zz += sz) {
    line3([fx, 0, zz], [fx, d.ly, zz], "#92b9bf19", 0.6);
    line3([0, fy, zz], [d.lx, fy, zz], "#92b9bf19", 0.6);
  }
  for (let x = 0; x <= d.lx + 1e-8; x += sx)
    line3([x, fy, 0], [x, fy, H], "#92b9bf17", 0.6);
  for (let y = 0; y <= d.ly + 1e-8; y += sy)
    line3([fx, y, 0], [fx, y, H], "#92b9bf17", 0.6);
  for (const [x, y] of [
    [0, 0],
    [d.lx, 0],
    [d.lx, d.ly],
    [0, d.ly],
  ])
    line3([x, y, 0], [x, y, H], "#94bdc54a", 0.8);
  line3([0, fy, H], [d.lx, fy, H], "#94bdc54a", 0.8);
  line3([fx, 0, H], [fx, d.ly, H], "#94bdc54a", 0.8);
}
function render() {
  if (!canvas || !ctx || !user || tab !== "scene") return;
  const rect = renderTarget || canvas.getBoundingClientRect(),
    width = rect.width,
    height = rect.height;
  if (!width || !height) return;
  const ratio = renderTarget ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  if (
    canvas.width !== Math.round(width * ratio) ||
    canvas.height !== Math.round(height * ratio)
  ) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  faces = [];
  const d = scene.domain;
  projection = makeProjection(
    d,
    width,
    height,
    angle,
    zoom,
    view,
    frameHeight,
    camera,
  );
  const p = projection.project,
    blocked = solidColumns(scene);
  polygon(
    [
      [0, 0],
      [d.lx, 0],
      [d.lx, d.ly],
      [0, d.ly],
    ].map((v) => p(...v)),
    "#182933",
    "#49606b",
  );
  if (imageObj && view === "2d") {
    ctx.save();
    ctx.globalAlpha = imageOpacity;
    const a = p(0, d.ly);
    ctx.drawImage(
      imageObj,
      a[0],
      a[1],
      d.lx * projection.scale,
      d.ly * projection.scale,
    );
    ctx.restore();
  }
  if (showGrid) {
    const sx = d.dx * Math.max(1, Math.ceil(7 / (d.dx * projection.scale))),
      sy = d.dy * Math.max(1, Math.ceil(7 / (d.dy * projection.scale)));
    for (let x = 0; x < d.lx + 1e-8; x += sx)
      line3([x, 0, 0], [x, d.ly, 0], "#9cbbc51e", 0.65);
    for (let y = 0; y < d.ly + 1e-8; y += sy)
      line3([0, y, 0], [d.lx, y, 0], "#9cbbc51e", 0.65);
  }
  if (!presentation && !renderTarget) drawWorkGrid(false);
  ctx.font = "11px ui-monospace, monospace";
  ctx.fillStyle = "#91a6af";
  for (const [x, y, label] of [
    [0, 0, "0, 0"],
    [d.lx, 0, `X ${d.lx} m`],
    [0, d.ly, `Y ${d.ly} m`],
  ]) {
    const a = p(x, y);
    ctx.fillText(label, a[0] - 8, a[1] + 21);
  }
  const objects = [
    ...scene.objects.filter((o) => o.type !== "source"),
    ...scene.objects.filter((o) => o.type === "source"),
  ];
  for (const o of objects) {
    const raw = objectFaces(o, blocked),
      active = !presentation && !renderTarget && o.id === selected;
    for (const f of raw) {
      if (view === "2d" && f.axis !== "z" && o.type !== "tree") continue;
      if (view === "2d" && f.normal === -1) continue;
      if (view === "3d" && f.axis !== "tree" && !visibleFace(f)) continue;
      const depth =
        f.points.reduce((v, a) => v + projection.depth(...a), 0) /
        f.points.length;
      faces.push({
        ...f,
        object: o,
        id: o.id,
        depth,
        p: f.points.map((v) => p(...v)),
        fill: color(o, f.shade ?? 1, 1),
        stroke: active ? "#ffc17d" : color(o, 0.62),
        line: active ? 1.5 : 0.55,
      });
    }
  }
  faces = orderDisplayFaces(faces, projection, view);
  for (const f of faces)
    paintVoxelFace(ctx, f, projection, d, {
      materials: showMaterials,
      width,
      height,
    });
  if (!presentation && !renderTarget) drawWorkGrid(true);
  if (ghost && !presentation && !renderTarget) {
    const o = ghost.object;
    const raw = objectFaces(o, blocked).filter((f) =>
      view === "2d"
        ? f.axis === "z" && f.normal !== -1
        : f.axis === "tree" || visibleFace(f),
    );
    for (const f of raw)
      polygon(
        f.points.map((v) => p(...v)),
        ghost.valid ? "#f5b66b66" : "#ff596655",
        ghost.valid ? "#ffcd93" : "#ff6773",
        1.4,
      );
  }
  heightHandle = null;
  resizeHandles = [];
  const o =
    !presentation &&
    !renderTarget &&
    scene.objects.find((o) => o.id === selected && o.type !== "source");
  if (o && !isSurface(o) && view === "3d") {
    const a = p(o.x + o.w / 2, o.y + o.d / 2, o.h);
    ctx.fillStyle = "#ffe1b8";
    ctx.font = "11px ui-monospace,monospace";
    heightHandle = { x: a[0], y: a[1] - 28, id: o.id, axis: "z", side: 1 };
    resizeHandles.push(heightHandle);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(heightHandle.x, heightHandle.y);
    ctx.strokeStyle = "#ffe1b8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(heightHandle.x, heightHandle.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd497";
    ctx.fill();
    ctx.fillText(`Z  ${+(o.h - o.base).toFixed(5)} m`, a[0] + 14, a[1] - 25);
  }
  if (o && o.type !== "cylinder" && o.type !== "tree") drawHorizontalHandles(o);
  if (!presentation && !renderTarget) drawProbe();
  prepareEmissionCanvas(width, height, ratio);
  paintEmissions(lastAnimationTime > 0 ? lastAnimationTime / 1000 : 0);
  syncEmissionAnimation();
}

function hitAt(x, y, buildingsOnly = false) {
  const hits = [];
  for (const f of faces) {
    if (buildingsOnly && !isSolid(f.object)) continue;
    if (!pointInPoly(x, y, f.p)) continue;
    const pt =
      f.axis === "tree"
        ? projection.ground(x, y, (f.object.h + f.object.base) / 2)
        : projection.onFace(x, y, f);
    if (pt)
      hits.push({
        ...f,
        hit: pt,
        hitDepth: projection.depth(pt.x, pt.y, pt.z),
      });
  }
  return hits.sort((a, b) => b.hitDepth - a.hitDepth)[0] || null;
}
function mousePoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function withinDomain(p) {
  return (
    p &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.y) &&
    p.x >= 0 &&
    p.y >= 0 &&
    p.x <= scene.domain.lx &&
    p.y <= scene.domain.ly
  );
}
function previewObject(o) {
  try {
    validateScene({ ...scene, objects: [...scene.objects, o] });
    return { object: o, valid: true };
  } catch (error) {
    return { object: o, valid: false, error };
  }
}
function placement(x, y) {
  const face =
      drawStyle === "stamp" && mode === "building" && view === "3d"
        ? hitAt(x, y, true)
        : null,
    point =
      face?.hit || projection.ground(x, y, isSurface(mode) ? 0 : brush.plane);
  if (!point) return null;
  const rect = adjacentBlock(point, face, brush, scene.domain),
    id = nextId();
  if (mode === "cylinder") rect.d = rect.w;
  return previewObject({
    id,
    type: mode,
    name: `${mode} ${id}`,
    lad: brush.lad,
    group: face?.object.group || id,
    ...(face?.object
      ? Object.fromEntries([
          ...Object.keys(MATERIAL_DEFAULTS).map((k) => [k, face.object[k]]),
          ...(face.object.envelope
            ? [["envelope", clone(face.object.envelope)]]
            : []),
        ])
      : {}),
    ...rect,
    ...(isSurface(mode)
      ? { base: 0, h: scene.domain.dz, ...surfaceBrushFor(mode) }
      : {}),
  });
}
function updateDrawPreview(pos) {
  if (pointer?.kind === "source") {
    const end = pointer.projection.ground(pos.x, pos.y, 0);
    if (!end) return;
    if (
      !pointer.axis &&
      Math.hypot(pos.x - pointer.screen.x, pos.y - pointer.screen.y) > 6
    )
      pointer.axis =
        Math.abs(end.x - pointer.start.x) / scene.domain.dx >=
        Math.abs(end.y - pointer.start.y) / scene.domain.dy
          ? "x"
          : "y";
    const rect = axisSource(
      pointer.start,
      end,
      scene.domain,
      sourceBrush.widthCells,
      pointer.axis || "auto",
    );
    ghost = previewObject({
      id: nextId(),
      name: `${scene.chemistry?.enabled ? scene.chemistry.mechanism : scene.species} ${nextId()}`,
      type: "source",
      flux: sourceBrush.flux,
      ...(scene.chemistry?.enabled ? { chemistryFlux: Object.fromEntries(gasSpecies(scene.chemistry.mechanism).map((name) => [name, sourceBrush.chemistryFlux[name] ?? 0])), chemistryMassFlux: Object.fromEntries(massSpecies(scene.chemistry.mechanism).map((name) => [name, sourceBrush.chemistryMassFlux[name] ?? 0])) } : {}),
      ...rect,
    });
  } else if (pointer?.kind === "draw") {
    const end = pointer.projection.ground(pos.x, pos.y, pointer.base),
      distance = Math.hypot(pos.x - pointer.screen.x, pos.y - pointer.screen.y);
    if (!end) return;
    if (distance < 4) {
      ghost = pointer.clickGhost;
      return;
    }
    const rect = dragCuboid(
      pointer.start,
      end,
      scene.domain,
      pointer.base,
      brush.height,
    );
    if (pointer.type === "cylinder") rect.w = rect.d = Math.max(rect.w, rect.d);
    ghost = previewObject({
      id: nextId(),
      type: pointer.type,
      name: `${pointer.type} ${nextId()}`,
      lad: brush.lad,
      group: nextId(),
      ...rect,
      ...(isSurface(pointer.type)
        ? { base: 0, h: scene.domain.dz, ...surfaceBrushFor(pointer.type) }
        : {}),
    });
  }
}
function bindCanvas() {
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (pointer) return;
      const m = mousePoint(e),
        at = projection.ground(m.x, m.y, brush.plane);
      zoom = Math.max(0.2, Math.min(12, zoom * Math.exp(-e.deltaY * 0.001)));
      ghost = null;
      render();
      if (!at) return;
      const now = projection.project(at.x, at.y, at.z);
      camera.panX += m.x - now[0];
      camera.panY += m.y - now[1];
      render();
    },
    { passive: false },
  );
  canvas.addEventListener("pointerdown", (e) => {
    if (!projection || pointer) return;
    const p = mousePoint(e);
    canvas.setPointerCapture(e.pointerId);
    if (e.button === 1 || spaceHeld || mode === "pan") {
      pointer = {
        kind: "pan",
        screen: p,
        panX: camera.panX,
        panY: camera.panY,
      };
      return;
    }
    if (e.button === 2 || e.altKey || mode === "orbit") {
      pointer = { kind: "orbit", screen: p, angle, pitch: camera.pitch };
      return;
    }
    if (e.button !== 0) return;
    if (presentation) {
      pointer = { kind: "orbit", screen: p, angle, pitch: camera.pitch };
      return;
    }
    if (mode === "inspect") {
      selectProbe(p);
      refresh();
      return;
    }
    const handle =
      ["select", "heightEdit", "building", "hedge", ...SURFACE_TYPES].includes(
        mode,
      ) && resizeHandles.find((h) => Math.hypot(p.x - h.x, p.y - h.y) <= 13);
    if (handle && !spaceHeld) {
      const o = scene.objects.find((o) => o.id === handle.id);
      if (o) beginResize(o, p, handle.axis, handle.side);
      return;
    }
    if (mode === "heightEdit") {
      const hit = hitAt(p.x, p.y);
      if (
        hit &&
        hit.object.type !== "source" &&
        !(isSurface(hit.object) && resizeAxis === "z")
      )
        beginResize(hit.object, p, resizeAxis);
      return;
    }
    if (["building", "hedge", ...SURFACE_TYPES].includes(mode)) {
      if (isSurface(mode) && scene.run.surface_mode !== "energy") {
        toast(t("energyRequired"), true);
        return;
      }
      if (drawStyle === "stamp" && !isSurface(mode)) {
        const candidate = placement(p.x, p.y);
        if (candidate?.valid) {
          selected = candidate.object.id;
          commit({ ...scene, objects: [...scene.objects, candidate.object] });
        } else
          toast(
            candidate?.error ? errorMessage(candidate.error) : t("edgeView"),
            true,
          );
        ghost = null;
        render();
        return;
      }
      const start = projection.ground(
        p.x,
        p.y,
        isSurface(mode) ? 0 : brush.plane,
      );
      if (!withinDomain(start)) {
        toast(t(start ? "bounds" : "edgeView"), true);
        return;
      }
      pointer = {
        kind: "draw",
        type: mode,
        start,
        screen: p,
        base: isSurface(mode) ? 0 : brush.plane,
        projection,
        clickGhost: placement(p.x, p.y),
      };
      ghost = pointer.clickGhost;
      render();
      return;
    }
    if (mode === "source") {
      const start = projection.ground(p.x, p.y, 0);
      if (!withinDomain(start)) {
        toast(t("bounds"), true);
        return;
      }
      pointer = {
        kind: "source",
        start,
        screen: p,
        axis: null,
        projection,
      };
      updateDrawPreview(p);
      render();
      return;
    }
    const hit = hitAt(p.x, p.y);
    if (mode === "select") selectProbe(p);
    if (mode === "erase") {
      if (hit) {
        selected = hit.id;
        action("delete").catch(showError);
      }
      return;
    }
    if (hit) {
      selected = hit.id;
      const o = hit.object;
      pointer = {
        kind: "move",
        before: clone(scene),
        original: clone(o),
        start: projection.ground(p.x, p.y, o.base || 0),
        screen: p,
        projection,
        vertical: e.shiftKey && o.type !== "source" && !isSurface(o),
        moved: false,
      };
      refresh();
    } else {
      selected = null;
      pointer = {
        kind: "pan",
        screen: p,
        panX: camera.panX,
        panY: camera.panY,
      };
      refresh();
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = mousePoint(e);
    if (pointer?.kind === "pan") {
      camera.panX = pointer.panX + p.x - pointer.screen.x;
      camera.panY = pointer.panY + p.y - pointer.screen.y;
      ghost = null;
      render();
      return;
    }
    if (pointer?.kind === "orbit") {
      angle = pointer.angle + (p.x - pointer.screen.x) * 0.008;
      camera.pitch = pointer.pitch + (p.y - pointer.screen.y) * 0.005;
      ghost = null;
      render();
      return;
    }
    if (pointer?.kind === "source" || pointer?.kind === "draw") {
      updateDrawPreview(p);
      render();
      return;
    }
    if (pointer?.kind === "resize") {
      const d = scene.domain,
        v = pointer.direction;
      const delta =
        ((p.x - pointer.screen.x) * v.x + (p.y - pointer.screen.y) * v.y) /
        (v.x * v.x + v.y * v.y);
      const n = clone(pointer.before),
        o = resizedAxis(pointer.original, pointer.axis, pointer.side, delta, d);
      n.objects[n.objects.findIndex((v) => v.id === o.id)] = o;
      try {
        scene = validateScene(n);
        pointer.moved = ["x", "y", "w", "d", "h"].some(
          (k) => o[k] !== pointer.original[k],
        );
        ghost = null;
        pointer.error = null;
      } catch (error) {
        ghost = { object: o, valid: false, error };
        pointer.error = error;
      }
      render();
      return;
    }
    if (pointer?.kind === "move") {
      const o = pointer.original,
        pr = pointer.projection,
        at = pr.ground(p.x, p.y, o.base || 0),
        d = scene.domain;
      if ((!at || !pointer.start) && !pointer.vertical) return;
      const dx = pointer.vertical
          ? 0
          : Math.round((at.x - pointer.start.x) / d.dx) * d.dx,
        dy = pointer.vertical
          ? 0
          : Math.round((at.y - pointer.start.y) / d.dy) * d.dy,
        dz = pointer.vertical
          ? Math.round(
              (pointer.screen.y - p.y) /
                ((Math.abs(pr.b) > 0.15 ? pr.b : 1) * pr.scale * d.dz),
            ) * d.dz
          : 0;
      const n = clone(pointer.before);
      n.objects[n.objects.findIndex((v) => v.id === o.id)] = moveGeometry(
        o,
        dx,
        dy,
        dz,
      );
      try {
        scene = validateScene(n);
        pointer.moved = dx !== 0 || dy !== 0 || dz !== 0;
        ghost = null;
        pointer.error = null;
      } catch (error) {
        ghost = {
          object: n.objects.find((v) => v.id === o.id),
          valid: false,
          error,
        };
        pointer.error = error;
      }
      render();
      return;
    }
    if (["building", "hedge", ...SURFACE_TYPES].includes(mode)) {
      ghost = placement(p.x, p.y);
      render();
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!pointer) return;
    const prev = pointer;
    if (prev.kind === "source" || prev.kind === "draw")
      updateDrawPreview(mousePoint(e));
    pointer = null;
    if ((prev.kind === "source" || prev.kind === "draw") && ghost) {
      const candidate = ghost;
      ghost = null;
      if (candidate.valid) {
        selected = candidate.object.id;
        if (prev.kind === "draw" && !isSurface(candidate.object))
          mode = "heightEdit";
        try {
          commit({ ...scene, objects: [...scene.objects, candidate.object] });
        } catch (err) {
          showError(err);
        }
      } else
        toast(
          candidate.error ? errorMessage(candidate.error) : t("bounds"),
          true,
        );
    }
    if (prev.kind === "move" || prev.kind === "resize") {
      ghost = null;
      if (prev.error) {
        scene = prev.before;
        prev.moved = false;
        showError(prev.error);
      }
      const next = scene;
      scene = prev.before;
      if (prev.moved) {
        try {
          commit(next);
        } catch (err) {
          showError(err);
          refresh();
        }
      } else refresh();
    }
    if (canvas.hasPointerCapture(e.pointerId))
      canvas.releasePointerCapture(e.pointerId);
    render();
  });
  canvas.addEventListener("pointercancel", () => {
    cancelGesture();
    refresh();
  });
  canvas.addEventListener("pointerleave", () => {
    if (!pointer) {
      ghost = null;
      render();
    }
  });
}

function openProfile() {
  const o = scene.objects.find((o) => o.id === selected);
  if (!o || !["hedge", "tree"].includes(o.type)) return;
  profileDraft = {
    id: o.id,
    points: clone(
      o.profile || [
        [o.base, o.lad],
        [o.h, o.lad],
      ],
    ),
  };
  renderProfileEditor();
}
function profileSvg() {
  try {
    validateProfile(profileDraft.points);
  } catch {
    return `<p class="form-error">${esc(t("invalidLad"))}</p>`;
  }
  const points = profileDraft.points,
    maxL = Math.max(0.01, ...points.map((p) => p[1])),
    minZ = Math.min(0, ...points.map((p) => p[0])),
    maxZ = Math.max(1, ...points.map((p) => p[0]));
  const project = ([z, v]) => [
    55 + (v / maxL) * 275,
    245 - ((z - minZ) / (maxZ - minZ)) * 205,
  ];
  const line = points
    .map(project)
    .map((p) => p.join(","))
    .join(" ");
  return `<svg viewBox="0 0 370 290" role="img" aria-label="LAD(z)"><rect x="0" y="0" width="370" height="290" fill="#101f27"/><path d="M55 25 V245 H340" fill="none" stroke="#789f91"/><text x="6" y="26" fill="#b8ccc4" font-size="12">z / m</text><text x="240" y="282" fill="#b8ccc4" font-size="12">LAD / m² m⁻³</text><text x="10" y="46" fill="#a1bdb0" font-size="11">${maxZ.toFixed(3)}</text><text x="35" y="250" fill="#a1bdb0" font-size="11">0</text><text x="297" y="263" fill="#a1bdb0" font-size="11">${maxL.toFixed(3)}</text><polyline points="${line}" fill="none" stroke="#a5e0c0" stroke-width="2"/>${points
    .map((p) => {
      const [x, y] = project(p);
      return `<circle cx="${x}" cy="${y}" r="2.4" fill="#efbc7f"/>`;
    })
    .join("")}</svg>`;
}
function updateProfilePlot() {
  if ($("#profile-plot")) $("#profile-plot").innerHTML = profileSvg();
}
function renderProfileEditor() {
  modal(
    t("verticalLad"),
    `<p class="help">${esc(t("profileNote"))}</p><div class="profile-layout"><div class="profile-table"><div class="profile-row heading"><span>${esc(t("profileHeight"))}</span><span>LAD / m² m⁻³</span><span></span></div>${profileDraft.points.map(([z, v], i) => `<div class="profile-row"><input aria-label="z ${i}" data-ladrow="${i}" data-ladcol="0" type="number" step="any" min="0" value="${z}"><input aria-label="LAD ${i}" data-ladrow="${i}" data-ladcol="1" type="number" step="any" min="0" max="100" value="${v}"><button data-ladremove="${i}" aria-label="${esc(t("removeLevel"))}">×</button></div>`).join("")}</div><div id="profile-plot">${profileSvg()}</div></div><div class="field-row">${button("profile-add", "addLevel")}${button("profile-reference", "referenceCurve")}</div><details><summary>${esc(t("pasteProfile"))}</summary><p class="help">${esc(t("pasteNote"))}</p><textarea id="profile-paste" spellcheck="false" placeholder="0, 0.0417&#10;0.125, 0.0422125&#10;0.375, 0.042725"></textarea>${button("profile-parse", "loadCurve")}</details>`,
    `${button("profile-uniform", "uniformLad")}${button("profile-apply", "apply", "primary")}`,
  );
}
function bridgeExample() {
  const s = exampleScene();
  s.name = "Elevated bridge";
  s.caseName = "bridge";
  s.domain = { ...s.domain, lx: 40, ly: 24, dx: 0.5, dy: 0.5, dz: 0.5, nz: 80 };
  s.run.recycling_width = 39;
  s.objects = [
    {
      id: 1,
      type: "building",
      name: "Bridge deck",
      group: 1,
      x: 4,
      y: 10,
      w: 32,
      d: 4,
      base: 6,
      h: 7,
      lad: 0.8,
    },
    ...[8, 20, 32].map((x, i) => ({
      id: i + 2,
      type: "building",
      name: `Pier ${i + 1}`,
      group: 1,
      x,
      y: 11,
      w: 2,
      d: 2,
      base: 0,
      h: 6,
      lad: 0.8,
    })),
    {
      id: 5,
      type: "hedge",
      name: "Canopy",
      x: 4,
      y: 3,
      w: 12,
      d: 3,
      base: 0,
      h: 4,
      lad: 0.6,
      profile: [
        [0, 0.2],
        [1, 0.4],
        [2, 0.8],
        [3, 0.5],
        [4, 0],
      ],
    },
    {
      id: 6,
      type: "source",
      name: "CO",
      x: 4.25,
      y: 17.25,
      x2: 35.75,
      y2: 17.25,
      width: 0.5,
      flux: 11.456,
    },
  ];
  return validateScene(s);
}
async function advancedAction(a) {
  if (a === "height-edit") {
    mode = "heightEdit";
    view = "3d";
    refresh();
    return true;
  }
  if (a === "thermal") {
    openThermal();
    return true;
  }
  if (a === "enable-energy") {
    commit({
      ...scene,
      run: { ...scene.run, surface_mode: "energy", neutral: false },
    });
    toast(t("energyNote"));
    return true;
  }
  if (a === "import-repair" && pendingImport) {
    const n = clone(pendingImport),
      keep = [],
      removed = [];
    for (const o of n.objects) {
      if (collisionPairs({ ...n, objects: [...keep, o] }).length)
        removed.push(o.name);
      else keep.push(o);
    }
    n.objects = keep;
    $("#dialog").close();
    if (await confirmReplace()) {
      commit(n);
      resetCamera();
      refresh();
      toast(t("repairDone") + ": " + removed.join(", "));
      ((pendingImport = null),
        (probe = null),
        (inspectorPage = "details"),
        (presentation = false),
        (renderTarget = null));
    }
    return true;
  }
  const o = scene.objects.find((o) => o.id === selected);
  if (a === "plane-up" || a === "plane-down") {
    cancelGesture();
    setWorkPlane(brush.plane + (a === "plane-up" ? 1 : -1) * scene.domain.dz);
    refresh();
    return true;
  }
  if (a === "plane-top" || a === "plane-base") {
    if (o && o.type !== "source") {
      setWorkPlane(a === "plane-top" ? o.h : o.base);
      showWorkGrid = true;
      refresh();
    }
    return true;
  }
  if (a === "move-object") {
    mode = "select";
    refresh();
    return true;
  }
  if (a === "align-x" || a === "align-y") {
    if (o?.type === "source") {
      const axis = a === "align-x" ? "x" : "y",
        width = axis === "x" ? scene.domain.dy : scene.domain.dx;
      const n = clone(scene);
      Object.assign(
        n.objects.find((p) => p.id === o.id),
        axisSource(
          { x: o.x, y: o.y },
          { x: o.x2, y: o.y2 },
          scene.domain,
          Math.max(1, Math.round(o.width / width)),
          axis,
        ),
      );
      commit(n);
    }
    return true;
  }
  if (a === "edit-profile") {
    openProfile();
    return true;
  }
  if (a === "profile-add") {
    const last = profileDraft.points.at(-1) || [0, 0];
    profileDraft.points.push([
      +(last[0] + scene.domain.dz).toFixed(10),
      last[1],
    ]);
    renderProfileEditor();
    return true;
  }
  if (a === "profile-reference") {
    const target = scene.objects.find((p) => p.id === profileDraft.id);
    profileDraft.points = exampleScene()
      .objects.find((p) => p.type === "hedge")
      .profile.map(([z, v]) => [
        +(target.base + (z / 10) * (target.h - target.base)).toFixed(10),
        v,
      ]);
    renderProfileEditor();
    return true;
  }
  if (a === "profile-parse") {
    const target = scene.objects.find((p) => p.id === profileDraft.id);
    profileDraft.points = parseLadText(
      $("#profile-paste").value,
      target,
      scene.domain,
    );
    renderProfileEditor();
    return true;
  }
  if (a === "profile-apply" || a === "profile-uniform") {
    const n = clone(scene),
      target = n.objects.find((p) => p.id === profileDraft.id);
    if (a === "profile-apply")
      target.profile = validateProfile(profileDraft.points);
    else delete target.profile;
    commit(n);
    $("#dialog").close();
    return true;
  }
  if (a === "bridge-example") {
    if (await confirmReplace()) {
      commit(bridgeExample());
      selected = 1;
      setWorkPlane(6);
      resetCamera();
      refresh();
    }
    return true;
  }
  return false;
}

function drawHorizontalHandles(o) {
  const d = scene.domain,
    level = isSurface(o) ? 0.04 : (o.base + o.h) / 2;
  for (const axis of ["x", "y"]) {
    for (const side of [-1, 1]) {
      const x = axis === "x" ? o.x + (side > 0 ? o.w : 0) : o.x + o.w / 2,
        y = axis === "y" ? o.y + (side > 0 ? o.d : 0) : o.y + o.d / 2;
      const a = projection.project(x, y, level),
        b = projection.project(
          x + (axis === "x" ? side : 0),
          y + (axis === "y" ? side : 0),
          level,
        );
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        length = Math.hypot(dx, dy);
      if (length < projection.scale * 0.05) continue;
      const h = {
        x: a[0] + (dx / length) * 28,
        y: a[1] + (dy / length) * 28,
        axis,
        side,
        id: o.id,
      };
      resizeHandles.push(h);
      const ink = axis === "x" ? "#eda492" : "#84d0df";
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(h.x, h.y);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#122832";
      ctx.fillRect(h.x - 7, h.y - 7, 14, 14);
      ctx.strokeRect(h.x - 7, h.y - 7, 14, 14);
      ctx.fillStyle = ink;
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(
        axis.toUpperCase() + (side > 0 ? "+" : "−"),
        h.x + 11,
        h.y + 4,
      );
    }
  }
}
function surfaceBrushFor(type) {
  return surfaceBrush.type === type
    ? { surface_type: surfaceBrush.surface_type, pattern: surfaceBrush.pattern }
    : {
        surface_type: type === "vegetation" ? 3 : type === "pavement" ? 2 : 1,
        pattern: "auto",
      };
}
function paletteCards(brief = false) {
  const items = brief
    ? SURFACE_CATALOG.filter((p) => p.type === mode).slice(0, 6)
    : SURFACE_CATALOG;
  return `<div class="material-catalog ${brief ? "compact" : ""}">${items.map((p) => `<button data-palette="${p.id}" class="material-card ${surfaceBrush.type === p.type && surfaceBrush.surface_type === p.surface_type ? "chosen" : ""}">${surfaceTileIcon(p)}<strong>${esc(t(p.key))}</strong><small>${esc(t(p.type))}</small></button>`).join("")}</div>`;
}
function openPalette() {
  modal(
    t("materialLibrary"),
    `<p class="help">${esc(t("paletteHint"))}</p>${paletteCards()}`,
    button("close", "close"),
  );
}
function choosePalette(id) {
  const preset = SURFACE_CATALOG.find((p) => p.id === id);
  if (!preset) return;
  surfaceBrush = {
    type: preset.type,
    surface_type: preset.surface_type,
    pattern: preset.pattern,
  };
  cancelGesture();
  mode = preset.type;
  drawStyle = "draw";
  tab = "scene";
  if ($("#dialog").open) $("#dialog").close();
  refresh();
}
function filterObjects() {
  const needle = objectQuery.trim().toLocaleLowerCase();
  document.querySelectorAll("[data-select]").forEach((b) => {
    const o = scene.objects.find((o) => o.id === Number(b.dataset.select));
    b.classList.toggle(
      "hidden",
      needle &&
        !`${o?.name} ${o?.id} ${t(o?.type)}`
          .toLocaleLowerCase()
          .includes(needle),
    );
  });
}
function focusSelection() {
  const o = scene.objects.find((o) => o.id === selected);
  if (!o) {
    resetCamera();
    render();
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const points =
    o.type === "source"
      ? [
          [
            Math.min(o.x, o.x2) - o.width / 2,
            Math.min(o.y, o.y2) - o.width / 2,
            0,
          ],
          [
            Math.max(o.x, o.x2) + o.width / 2,
            Math.max(o.y, o.y2) + o.width / 2,
            0,
          ],
        ]
      : cuboidFaces({ ...o, base: o.base ?? 0 }).flatMap((f) => f.points);
  const ps = points.map((v) => projection.project(...v)),
    xs = ps.map((v) => v[0]),
    ys = ps.map((v) => v[1]);
  const extentX = Math.max(...xs) - Math.min(...xs),
    extentY = Math.max(...ys) - Math.min(...ys);
  zoom = Math.min(
    12,
    Math.max(
      0.2,
      zoom *
        Math.min(
          (rect.width * 0.6) / Math.max(extentX, 40),
          (rect.height * 0.6) / Math.max(extentY, 40),
        ),
    ),
  );
  camera.panX = camera.panY = 0;
  render();
  const center = points.reduce(
    (a, p) => a.map((v, i) => v + p[i] / points.length),
    [0, 0, 0],
  );
  const at = projection.project(...center);
  camera.panX += rect.width / 2 - at[0];
  camera.panY += rect.height / 2 - at[1];
  render();
}
function envelopeEditor() {
  const o = scene.objects.find((o) => o.id === selected);
  if (!o || !isSolid(o)) return;
  if (scene.run.surface_mode !== "energy") {
    openThermal();
    return;
  }
  const e = o.envelope;
  const scalar = (k) => field(t(k), k, e[k], "envelope");
  const layers = (side) =>
    `<details class="layer-details" open><summary>${esc(t(side === "wall" ? "wallLayers" : "roofLayers"))}</summary><div class="layer-scroll"><table class="layer-table"><thead><tr><th>${esc(t("layer"))}</th><th>${esc(t("layerThickness"))}<small>m</small></th><th>${esc(t("conductivity"))}<small>W m⁻¹ K⁻¹</small></th><th>${esc(t("heatCapacity"))}<small>J m⁻³ K⁻¹</small></th></tr></thead><tbody>${[0, 1, 2, 3].map((i) => `<tr><th>${i + 1}</th>${["thickness", "conductivity", "heat_capacity"].map((k) => `<td><input aria-label="${esc(t(side === "wall" ? "wallLayers" : "roofLayers"))} ${i + 1} ${esc(t(k === "thickness" ? "layerThickness" : k === "conductivity" ? "conductivity" : "heatCapacity"))}" type="number" min="0" step="any" data-envelope="${side}_${k}" data-layer="${i}" value="${e[side + "_" + k][i]}"></td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
  modal(
    t("buildingBasics"),
    `<p class="help">${esc(t("envelopeIntro"))}</p><div class="field-row">${button("basic-envelope", "basicSolid", "primary")}${button("type-envelope", "inheritEnvelope")}</div>${e ? `<p class="success">${esc(t("customEnvelope"))}</p><div class="fields envelope-scalars">${["window_fraction_wall", "window_fraction_roof", "window_transmissivity_wall", "window_transmissivity_roof", "window_emissivity"].map(scalar).join("")}</div>${layers("wall")}${layers("roof")}<p class="help">${esc(t("layerHint"))}</p>` : `<div class="empty-card">${esc(t("inheritNote"))}</div>`}<p class="help">${esc(t("groupNote"))}</p>`,
    button("close", "close", "primary"),
  );
}
function setBasicEnvelope(enabled) {
  const n = clone(scene),
    o = n.objects.find((o) => o.id === selected);
  if (!o || !isSolid(o)) return;
  for (const part of n.objects)
    if (isSolid(part) && part.group === o.group) {
      if (enabled) part.envelope = clone(BASIC_ENVELOPE);
      else delete part.envelope;
    }
  commit(n);
  envelopeEditor();
}
function changeEnvelope(key, value, layer) {
  const n = clone(scene),
    o = n.objects.find((o) => o.id === selected);
  if (!o?.envelope) return;
  const next = clone(o.envelope);
  if (layer !== undefined) next[key][Number(layer)] = value;
  else next[key] = value;
  const normalized = normalizeEnvelope(next);
  for (const part of n.objects)
    if (isSolid(part) && part.group === o.group)
      part.envelope = clone(normalized);
  commit(n);
}
function hideIntro() {
  const wasActive = introActive;
  introActive = false;
  clearTimeout(introTimer);
  introTimer = null;
  $("#launch-intro").classList.add("hidden");
  $("#launch-intro").innerHTML = "";
  $("#app").inert = false;
  if (wasActive && !user) $("#username")?.focus?.();
}
function showIntro(replay = false) {
  if (
    motionPreference?.matches ||
    (!replay && localStorage.getItem("aeroblock-intro") === "off")
  )
    return;
  hideIntro();
  introActive = true;
  $("#app").inert = true;
  $("#launch-intro").innerHTML = introMarkup(
    esc(t("introTagline")),
    esc(t("skipIntro")),
  );
  $("#launch-intro").classList.remove("hidden");
  $('[data-action="skip-intro"]')?.focus?.();
  introTimer = setTimeout(hideIntro, 5200);
}
function openPreferences() {
  modal(
    t("preferences"),
    `<div class="field-row">${button("replay-intro", "replayIntro")}</div><h3>${esc(t("shortcuts"))}</h3><div class="shortcut-list"><span>F</span><p>${esc(t("focusSelection"))}</p><span>X / Y / Z</span><p>${esc(t("axisShortcut"))}</p><span>Ctrl+Z / Ctrl+Y</span><p>${esc(t("undo"))} / ${esc(t("redo"))}</p><span>Esc</span><p>${esc(t("cancel"))}</p></div><p class="help">${esc(t("displayOnly"))}</p><p class="copyright">©Han Jiao · Block4Palm ${APP_VERSION}</p>`,
    button("close", "close"),
  );
}

function formatDetail(value) {
  return typeof value === "number"
    ? Number.isFinite(value)
      ? Number(value.toPrecision(7)).toString()
      : "—"
    : String(value);
}
function parameterTable(object) {
  return `<dl class="parameter-table">${Object.entries(object)
    .map(
      ([key, value]) =>
        `<dt>${esc(key)}</dt><dd>${value && typeof value === "object" ? `<pre>${esc(JSON.stringify(value, null, 2))}</pre>` : esc(formatDetail(value))}</dd>`,
    )
    .join("")}</dl>`;
}
function updateDetails() {
  const r = inspectionReport(scene, selected, probe?.cell),
    c = r.cell;
  $("#inspector").classList.toggle("hidden", inspectorPage !== "edit");
  $("#cell-details").classList.toggle("hidden", inspectorPage !== "details");
  document
    .querySelectorAll("[data-inspector-page]")
    .forEach((b) =>
      b.classList.toggle("active", b.dataset.inspectorPage === inspectorPage),
    );
  $("#cell-details").innerHTML =
    `<p class="section-label">${esc(t("details"))}<span>⌖</span></p>
    ${c ? `<div class="cell-badge">i ${c.i} · j ${c.j} · k ${c.k}</div><p class="help">${esc(t(c.boundary ? "groundBoundary" : "volumeCell"))}</p><div class="metric-row"><span>x / y / z</span><strong>${[c.x, c.y, c.z].map(formatDetail).join(" / ")} m</strong></div><details open><summary>${esc(t("cellInput"))}</summary>${parameterTable(c.exported)}<p class="help">${esc(t("nullMeansMissing"))}</p></details>` : `<div class="empty-card">${esc(t("inspectHint"))}</div>`}
    ${r.object ? `<h3>${esc(r.object.name)}</h3><p class="type-pill">${esc(t(r.object.type))} · #${r.object.id}</p>` : ""}
    ${r.metrics.length ? `<h3>${esc(t("formulas"))}</h3>${r.metrics.map((m) => `<div class="formula-card"><span>${esc(t(m.key))}</span><strong>${formatDetail(m.value)} <small>${esc(m.unit)}</small></strong><code>${esc(m.formula)}</code></div>`).join("")}` : ""}
    ${r.object?.type === "source" ? `<p class="help">${esc(t(scene.chemistry?.enabled ? "chemistrySourceNote" : "sourceIntegralNote"))}</p>` : ""}
    ${isSolid(r.object || {}) && r.object.envelope ? `<p class="help">${esc(t("layerFormulaNote"))}</p>` : ""}
    ${r.object ? `<details open><summary>${esc(t("allObjectParameters"))}</summary>${parameterTable(r.object)}</details>` : ""}
    ${r.cellObjects.length > 1 ? `<details><summary>${esc(t("relatedCellObjects"))}</summary>${r.cellObjects.map((o) => `<h4>${esc(o.name)} · #${o.id}</h4>${parameterTable(o)}`).join("")}</details>` : ""}
    <details><summary>${esc(t("gridFormula"))}</summary><div class="formula-card"><code>xᵢ = (i + ½) Δx<br>yⱼ = (j + ½) Δy<br>z₀ = 0; zₖ = (k − ½) Δz, k ≥ 1</code></div><p class="help">${esc(t("gridIndexNote"))}</p>${parameterTable(r.domain)}</details>
    <details><summary>${esc(t("allRunParameters"))}</summary>${parameterTable({ ...r.run, species: r.species })}${r.p3dExtra ? `<pre>${esc(r.p3dExtra)}</pre>` : ""}</details>
    <p class="help">${esc(t("inputScope"))}</p>${button("export-details", "exportDetails", "wide")}`;
}
function selectProbe(p) {
  const hit = hitAt(p.x, p.y),
    d = scene.domain;
  let pt,
    boundary = false;
  if (hit) {
    pt = { ...hit.hit };
    boundary = isSurface(hit.object) || hit.object.type === "source";
    if (!boundary && ["x", "y", "z"].includes(hit.axis))
      pt[hit.axis] -= hit.normal * Math.min(d.dx, d.dy, d.dz) * 1e-5;
    if (boundary) pt.z = 0;
  } else {
    pt = projection.ground(p.x, p.y, brush.plane);
    boundary = brush.plane === 0;
  }
  const cell = inspectCell(scene, pt, boundary);
  probe = cell
    ? {
        cell,
        axis: hit?.axis || "z",
        value: hit?.value ?? brush.plane,
        normal: hit?.normal ?? 1,
      }
    : null;
  selected =
    hit?.id ?? cell?.volumeId ?? cell?.groundId ?? cell?.sourceIds[0] ?? null;
  inspectorPage = "details";
}
function drawProbe() {
  if (!probe?.cell) return;
  const b = probe.cell.bounds,
    axis = ["x", "y", "z"].includes(probe.axis) ? probe.axis : "z";
  const coord = probe.value,
    other = ["x", "y", "z"].filter((a) => a !== axis);
  const points = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map((uv) => {
    const p = { x: 0, y: 0, z: 0 };
    p[axis] = coord;
    other.forEach((a, n) => (p[a] = b[a][uv[n]]));
    return projection.project(p.x, p.y, p.z);
  });
  polygon(points, "#a7f1e833", "#b4fff0", 2);
}
function clearSceneDecorations() {
  cancelGesture();
  probe = null;
  objectQuery = "";
  imageObj = null;
  if (imageUrl) URL.revokeObjectURL(imageUrl);
  imageUrl = null;
  brush.plane = 0;
  resizeAxis = "z";
  tab = "scene";
}
function openGallery() {
  modal(
    t("sceneGallery"),
    `<p class="help">${esc(t("galleryNote"))}</p><div class="showcase-gallery">${SHOWCASES.map((s) => `<button class="showcase-card" data-showcase="${s.id}" style="--accent:${s.accent}"><img src="./showcase/${s.id}.png" alt="${esc(t(s.key))}"><div><small>${s.size}</small><h3>${esc(t(s.key))}</h3><p>${esc(t(s.description))}</p><strong>${esc(t("openScene"))} ↗</strong></div></button>`).join("")}</div>`,
    button("close", "close"),
  );
}
async function loadShowcase(id) {
  const next = showcaseScene(id);
  $("#dialog").close();
  if (!(await confirmReplace())) return;
  clearSceneDecorations();
  commit(next);
  selected = null;
  mode = "select";
  view = "3d";
  camera.pitch = 0.78;
  angle = -0.48;
  resetCamera();
  camera.pitch = 0.78;
  angle = -0.48;
  refresh();
}
function openSceneCheck() {
  const valid = validateScene(scene),
    v = sceneOverview(valid);
  modal(
    t("sceneCheck"),
    `<p class="success">✓ ${esc(t("geometryCheckPassed"))}</p><div class="overview-grid"><div><span>${esc(t("objects"))}</span><strong>${v.objects}</strong></div><div><span>${esc(t("gridSamples"))}</span><strong>${v.voxelCells.toLocaleString()}</strong></div><div><span>${esc(t("top"))}</span><strong>${v.maxHeight} m</strong></div><div><span>${esc(t("emittingArea"))}</span><strong>${formatDetail(v.sourceArea)} m²</strong></div></div>${parameterTable(v.counts)}<p class="help">${esc(t("checkScope"))}</p>${v.minBuildingWidth < 3 ? `<p class="warnings">${esc(t("thinBuildingNote"))}</p>` : ""}<p class="help">${esc(t("notRun"))}</p>`,
    button("close", "close"),
  );
}
function togglePresentation() {
  cancelGesture();
  presentation = !presentation;
  $("#app").classList.toggle("presentation-mode", presentation);
  refresh();
}
async function captureScene() {
  if (tab !== "scene") {
    tab = "scene";
    refresh();
  }
  cancelGesture();
  const rect = canvas.getBoundingClientRect(),
    width = 2048,
    height = Math.min(
      3072,
      Math.max(512, Math.round((width * rect.height) / rect.width)),
    );
  const old = { panX: camera.panX, panY: camera.panY },
    factor = width / rect.width;
  const output = document.createElement("canvas");
  output.width = width;
  output.height = height + 124;
  try {
    renderTarget = { width, height };
    camera.panX *= factor;
    camera.panY *= factor;
    render();
    const c = output.getContext("2d");
    c.fillStyle = "#152b35";
    c.fillRect(0, 0, width, height + 124);
    c.drawImage(canvas, 0, 78);
    if (showEmissions) c.drawImage(fxCanvas, 0, 78);
    c.fillStyle = "#e6efdb";
    c.font = "600 28px sans-serif";
    c.fillText("Block4Palm · " + scene.name.slice(0, 70), 32, 40);
    c.fillStyle = "#afc5c5";
    c.font = "15px sans-serif";
    c.fillText(
      `${scene.domain.lx} × ${scene.domain.ly} m  ·  Δ ${scene.domain.dx} / ${scene.domain.dy} / ${scene.domain.dz} m`,
      32,
      66,
    );
    c.fillText(t("captureNote"), 32, height + 108);
    c.textAlign = "right";
    c.fillStyle = "#d5dfbc";
    c.fillText("©Han Jiao", width - 32, height + 108);
  } finally {
    renderTarget = null;
    Object.assign(camera, old);
    render();
  }
  const blob = await new Promise((resolve) =>
    output.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("PNG encoding failed");
  await download(
    new Uint8Array(await blob.arrayBuffer()),
    scene.caseName + "_view.png",
    "image/png",
  );
}

function scheduleDraft() {
  if (!desktop?.saveDraft || !user) return;
  draftScheduled = true;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => flushDraft(), 1000);
}
async function flushDraft() {
  clearTimeout(draftTimer);
  draftTimer = null;
  if (!draftScheduled || !desktop?.saveDraft || !user) return;
  draftScheduled = false;
  const account = user.username,
    rev = revision;
  try {
    const result = await desktop.saveDraft(JSON.stringify(scene));
    if (user?.username === account && revision === rev) {
      draftNotice =
        t("draftSaved") + " · " + new Date(result.savedAt).toLocaleTimeString();
      if ($("#draft-status")) $("#draft-status").textContent = draftNotice;
    }
  } catch (e) {
    if (user?.username === account) {
      draftNotice = t("draftFailed");
      if ($("#draft-status")) $("#draft-status").textContent = draftNotice;
      toast(t("draftFailed"), true);
    }
  }
}
function preparedAnalysis() {
  if (!analysisCache || analysisCache.scene !== scene)
    analysisCache = { scene, prepared: prepareWorkbench(scene) };
  return analysisCache.prepared;
}
function openSections() {
  cancelGesture();
  const prepared = preparedAnalysis();
  const r = prepared.raster;
  sectionState.index = Math.max(
    0,
    Math.min(
      sectionState.index,
      (sectionState.axis === "xy"
        ? r.nz
        : sectionState.axis === "xz"
          ? r.ny
          : r.nx) - 1,
    ),
  );
  modal(
    t("sections"),
    `<div class="section-workbench"><div class="section-navigation"><div class="segmented">${["xy", "xz", "yz"].map((a) => `<button data-section-axis="${a}" class="${sectionState.axis === a ? "active" : ""}">${a.toUpperCase()}</button>`).join("")}</div><div class="slice-position"><strong id="section-coordinate"></strong><label>${esc(t("layerIndex"))}<input id="section-index" type="number" min="0" step="1"></label></div></div><label class="check"><input id="section-fit" type="checkbox" ${sectionFit ? "checked" : ""}>${esc(t("sectionFit"))}</label><input id="section-slider" class="section-slider" type="range" min="0" step="1" aria-label="${esc(t("layerIndex"))}"><div class="section-layout"><div><canvas id="section-canvas" width="1200" height="670" aria-label="${esc(t("sections"))}"></canvas><div class="section-legend">${SECTION_TYPES.map((key, i) => `<span><i style="background:${SECTION_COLORS[i]}"></i>${esc(t(key))}</span>`).join("")}</div></div><aside class="slice-details"><h3>${esc(t("cellInput"))}</h3><div id="section-cell"><p class="help">${esc(t("sectionClick"))}</p></div></aside></div><p class="help">${esc(t("sectionNote"))}</p></div>`,
    `${button("section-png", "saveImage")}${button("section-json", "saveSection")}${button("close", "close")}`,
  );
  $("#section-canvas").addEventListener("click", pickSectionCell);
  paintSection();
}
function paintSection() {
  const rr = preparedAnalysis().raster;
  const n =
    sectionState.axis === "xy"
      ? rr.nz
      : sectionState.axis === "xz"
        ? rr.ny
        : rr.nx;
  sectionState.index = Math.max(
    0,
    Math.min(n - 1, Math.round(Number(sectionState.index) || 0)),
  );
  const s = gridSection(
    preparedAnalysis(),
    sectionState.axis,
    sectionState.index,
  );
  currentSection = s;
  const slider = $("#section-slider"),
    number = $("#section-index");
  for (const el of [slider, number]) {
    el.max = s.count - 1;
    el.value = s.index;
  }
  $("#section-coordinate").textContent =
    `${s.axisLabel} = ${formatDetail(s.coordinate)} m`;
  const output = $("#section-canvas"),
    w = 1200,
    h = 670;
  output.width = w;
  output.height = h;
  const c = output.getContext("2d");
  const visibleRows =
    s.axis !== "xy" && sectionFit
      ? Math.min(
          s.height,
          Math.max(
            8,
            Math.ceil(
              Math.max(0, ...scene.objects.map((o) => o.h || 0)) /
                scene.domain.dz,
            ) + 4,
          ),
        )
      : s.height;
  c.fillStyle = "#101c26";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#e0ece9";
  c.font = '600 22px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  c.textAlign = "left";
  c.fillText(
    `Block4Palm V${APP_VERSION} · ${s.axis.toUpperCase()} · ${s.axisLabel}=${formatDetail(s.coordinate)} m`,
    28,
    34,
  );
  c.fillStyle = "#a5b8bd";
  c.font = '14px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  c.fillText(scene.name.slice(0, 70), 28, 58);
  const scale = Math.min(1080 / (s.width * s.dx), 500 / (visibleRows * s.dy));
  const cw = scale * s.dx,
    ch = scale * s.dy,
    pw = cw * s.width,
    ph = ch * visibleRows,
    x = 70 + (1080 - pw) / 2,
    y = 90 + (500 - ph) / 2;
  sectionPlot = { x, y, cw, ch, width: pw, height: ph, rows: visibleRows };
  for (let v = 0; v < visibleRows; v++)
    for (let u = 0; u < s.width; u++) {
      c.fillStyle = SECTION_COLORS[s.codes[v * s.width + u]];
      c.fillRect(
        x + u * cw,
        y + (visibleRows - 1 - v) * ch,
        cw + 0.1,
        ch + 0.1,
      );
    }
  c.strokeStyle = "#97b1bd33";
  c.lineWidth = 0.65;
  const gx = Math.max(1, Math.ceil(4 / cw)),
    gy = Math.max(1, Math.ceil(4 / ch));
  c.beginPath();
  for (let u = 0; u <= s.width; u += gx) {
    c.moveTo(x + u * cw, y);
    c.lineTo(x + u * cw, y + ph);
  }
  for (let v = 0; v <= visibleRows; v += gy) {
    c.moveTo(x, y + v * ch);
    c.lineTo(x + pw, y + v * ch);
  }
  c.stroke();
  c.strokeStyle = "#94acb6";
  c.strokeRect(x, y, pw, ph);
  c.fillStyle = "#b3c4c9";
  c.font = "13px monospace";
  c.textAlign = "center";
  for (let u = 0; u < s.width; u += Math.max(1, Math.ceil(s.width / 8)))
    c.fillText(String(u), x + (u + 0.5) * cw, y + ph + 21);
  c.textAlign = "right";
  for (let v = 0; v < visibleRows; v += Math.max(1, Math.ceil(visibleRows / 7)))
    c.fillText(String(v), x - 10, y + (visibleRows - v - 0.5) * ch + 5);
  c.textAlign = "center";
  c.fillText(s.horizontalLabel + " index", x + pw / 2, y + ph + 43);
  c.textAlign = "left";
  c.fillText(s.verticalLabel + " index", Math.max(12, x - 30), y - 12);
  c.fillStyle = "#819ba5";
  c.font = '13px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  c.fillText(t("sectionBoundary"), 28, h - 18);
  c.textAlign = "right";
  c.fillStyle = "#bce4ce";
  c.fillText("©Han Jiao", w - 28, h - 18);
  c.textAlign = "left";
  $("#section-cell").innerHTML =
    `<p class="help">${esc(t("sectionClick"))}</p><div class="cell-badge">${s.width} × ${s.height}</div>`;
}
function pickSectionCell(event) {
  if (!currentSection || !sectionPlot) return;
  const rect = $("#section-canvas").getBoundingClientRect(),
    s = currentSection,
    p = sectionPlot;
  const u = Math.floor(
    (((event.clientX - rect.left) * 1200) / rect.width - p.x) / p.cw,
  );
  const v =
    p.rows -
    1 -
    Math.floor((((event.clientY - rect.top) * 670) / rect.height - p.y) / p.ch);
  if (u < 0 || v < 0 || u >= s.width || v >= p.rows) return;
  const [i, j, k] = s.locate(u, v),
    d = scene.domain,
    r = preparedAnalysis().raster;
  const cell = inspectCell(
    scene,
    { x: (i + 0.5) * d.dx, y: (j + 0.5) * d.dy, z: r.z[k] },
    k === 0,
  );
  if (!cell) return;
  probe = { cell, axis: s.axisLabel.toLowerCase(), value: s.coordinate };
  selected = cell.volumeId ?? cell.groundId ?? cell.sourceIds[0] ?? null;
  inspectorPage = "details";
  updateDetails();
  $("#section-cell").innerHTML =
    `<div class="cell-badge">i ${i} · j ${j} · k ${k}</div><p>${esc(t(SECTION_TYPES[s.codes[v * s.width + u]]))}</p>${parameterTable({ x_m: cell.x, y_m: cell.y, z_m: cell.z, ...cell.exported })}<p class="help">${esc(t("sectionSelected"))}</p>`;
  render();
}
function openMetrics() {
  const m = workbenchMetrics(preparedAnalysis());
  const cards = [
    [
      "planFraction",
      (100 * m.building_plan_fraction).toFixed(2) + " %",
      "λp = Aproj / Adomain",
    ],
    [
      "meanBuildingTop",
      formatDetail(m.mean_column_top_m) + " m",
      "Σ Hcolumn / Ncolumn",
    ],
    [
      "voxelVolume",
      formatDetail(m.solid_voxel_volume_m3) + " m³",
      "Σ buildings_3d · ΔV; k ≥ 1",
    ],
    [
      "domainLai",
      formatDetail(m.domain_leaf_area_index),
      "Σ LAD · ΔV / Adomain; k ≥ 1",
    ],
    [
      "emittingArea",
      formatDetail(m.source_area_m2) + " m²",
      "Nsource · Δx · Δy",
    ],
    [
      "integratedSource",
      formatDetail(m.integrated_source_flux) + " " + m.integrated_source_units,
      "Σ ssws · Δx · Δy",
    ],
  ];
  const colors = {
    pavement: SECTION_COLORS[3],
    vegetation: SECTION_COLORS[4],
    soil: SECTION_COLORS[5],
    water: SECTION_COLORS[6],
  };
  modal(
    t("researchMetrics"),
    `<div class="research-dashboard"><div class="research-heading"><span class="mode-chip">V${APP_VERSION} · GRID ANALYTICS</span><h3>${esc(scene.name)}</h3><p>${esc(t("metricsIntro"))}</p></div><div class="research-cards">${cards.map(([key, value, formula]) => `<article><span>${esc(t(key))}</span><strong>${esc(value)}</strong><code>${esc(formula)}</code></article>`).join("")}</div><h3>${esc(t("groundAreas"))}</h3><div class="area-bars">${Object.entries(
      m.ground_area_m2,
    )
      .map(
        ([key, value]) =>
          `<div><label>${esc(t(key))}</label><span><i style="width:${(100 * value) / m.domain_area_m2}%;background:${colors[key]}"></i></span><strong>${formatDetail(value)} m²</strong></div>`,
      )
      .join(
        "",
      )}</div><p class="help">${esc(t("metricsNote"))}</p><div class="metric-row"><span>${esc(t("coreMemory"))}</span><strong>${m.core_array_storage_MiB.toFixed(2)} MiB</strong></div><p class="help">${esc(t("memoryNote"))}</p></div>`,
    `${button("metrics-json", "exportDetails")}${button("metrics-csv", "saveCsv")}${button("close", "close")}`,
  );
}
function openArray() {
  const o = scene.objects.find((o) => o.id === selected);
  if (!o) fail("selectFirst");
  const d = scene.domain;
  modal(
    t("layoutArray"),
    `<div class="array-workbench"><p class="help">${esc(t("arrayNote"))}</p><div class="fields">${field(t("arrayColumns"), "columns", 2, "array")}${field(t("arrayRows"), "rows", 1, "array")}${field(t("arrayStepX"), "stepX", Math.ceil(((o.w ?? Math.abs(o.x2 - o.x) + d.dx) + 2 * d.dx) / d.dx) * d.dx, "array")}${field(t("arrayStepY"), "stepY", Math.ceil(((o.d ?? Math.abs(o.y2 - o.y) + d.dy) + 2 * d.dy) / d.dy) * d.dy, "array")}</div><label class="check"><input id="array-group" type="checkbox" data-array="wholeGroup" ${isSolid(o) ? "checked" : "disabled"}>${esc(t("arrayGroup"))}</label><div id="array-preview"></div></div>`,
    `${button("array-apply", "apply", "primary")}${button("close", "cancel")}`,
  );
  updateArrayPreview();
}
function updateArrayPreview() {
  arrayCandidate = null;
  try {
    const options = Object.fromEntries(
      ["columns", "rows", "stepX", "stepY"].map((k) => [
        k,
        Number($(`[data-array="${k}"]`).value),
      ]),
    );
    options.wholeGroup = $("#array-group").checked;
    arrayCandidate = layoutArray(scene, selected, options);
    const d = scene.domain,
      scale = Math.min(480 / d.lx, 190 / d.ly),
      w = d.lx * scale,
      h = d.ly * scale;
    const shapes = arrayCandidate.objects
      .filter((o) => o.type !== "source")
      .map(
        (o) =>
          `<rect x="${o.x * scale}" y="${(d.ly - o.y - o.d) * scale}" width="${o.w * scale}" height="${o.d * scale}" fill="${scene.objects.some((a) => a.id === o.id) ? "#64818d" : "#b9e5bd"}" fill-opacity=".7" stroke="#122630" stroke-width=".5"/>`,
      )
      .join("");
    const lines = arrayCandidate.objects
      .filter((o) => o.type === "source")
      .map(
        (o) =>
          `<line x1="${o.x * scale}" y1="${(d.ly - o.y) * scale}" x2="${o.x2 * scale}" y2="${(d.ly - o.y2) * scale}" stroke="#ffbd74" stroke-width="${Math.max(1, o.width * scale)}"/>`,
      )
      .join("");
    $("#array-preview").innerHTML =
      `<svg viewBox="-1 -1 ${w + 2} ${h + 2}" role="img" aria-label="${esc(t("preview"))}"><rect width="${w}" height="${h}" fill="#101f28" stroke="#577780"/>${shapes}${lines}</svg><p class="success">✓ +${arrayCandidate.objects.length - scene.objects.length} · ${esc(t("arrayReady"))}</p>`;
  } catch (e) {
    $("#array-preview").innerHTML =
      `<p class="warnings">${esc(errorMessage(e))}</p>`;
  }
  $('[data-action="array-apply"]').disabled = !arrayCandidate;
}
async function workbenchAction(a) {
  if (a === "sections") openSections();
  else if (a === "metrics") openMetrics();
  else if (a === "array") openArray();
  else if (a === "array-apply") {
    if (arrayCandidate) {
      commit(arrayCandidate);
      arrayCandidate = null;
      $("#dialog").close();
    }
  } else if (a === "metrics-json")
    await download(
      JSON.stringify(workbenchMetrics(preparedAnalysis()), null, 2),
      scene.caseName + "_metrics.json",
      "application/json",
    );
  else if (a === "metrics-csv")
    await download(
      metricCsv(workbenchMetrics(preparedAnalysis())),
      scene.caseName + "_metrics.csv",
      "text/csv",
    );
  else if (a === "section-json") {
    const s = currentSection;
    if (s)
      await download(
        JSON.stringify(
          {
            app: `Block4Palm ${APP_VERSION}`,
            axis: s.axis,
            index: s.index,
            coordinate_m: s.coordinate,
            width: s.width,
            height: s.height,
            order: "row-major; bottom row first",
            legend: SECTION_TYPES,
            codes: Array.from(s.codes),
            values: Array.from(s.values),
            value_meaning:
              scene.chemistry?.enabled
                ? "building: occupancy; canopy: LAD m2/m3; source: geometry overlay only, ssws=0; chemical emissions are in the separate _emis_generic driver; k=0 is a boundary sample"
                : "building: occupancy; canopy: LAD m2/m3; source: ssws in scene flux units; other types: 0; k=0 is a boundary sample",
            species: scene.chemistry?.enabled ? scene.chemistry.selectedSpecies : scene.species,
            chemistry: normalizeChemistry(scene.chemistry),
          },
          null,
          2,
        ),
        scene.caseName + "_" + s.axis + "_" + s.index + ".json",
        "application/json",
      );
  } else if (a === "section-png") {
    const s = currentSection;
    if (s) {
      const blob = await new Promise((resolve) =>
        $("#section-canvas").toBlob(resolve, "image/png"),
      );
      if (!blob) throw Error("PNG encoding failed");
      await download(
        new Uint8Array(await blob.arrayBuffer()),
        scene.caseName + "_" + s.axis + "_" + s.index + ".png",
        "image/png",
      );
    }
  } else if (a === "recovery") {
    if (!desktop?.readDraft) fail("browserOnly");
    recoveryDraft = await desktop.readDraft();
    if (!recoveryDraft) {
      toast(t("noDraft"));
      return true;
    }
    const restored = validateScene(recoveryDraft.scene);
    modal(
      t("recoverDraft"),
      `<div class="recovery-card"><span class="mode-chip">${esc(user.username)}</span><h3>${esc(restored.name)}</h3><p>${esc(new Date(recoveryDraft.savedAt).toLocaleString())}</p><p>${restored.objects.length} ${esc(t("objects"))} · Δ ${restored.domain.dx} / ${restored.domain.dy} / ${restored.domain.dz} m</p><p class="help">${esc(t("recoveryNote"))}</p></div>`,
      `${button("restore-draft", "restoreDraft", "primary")}${button("close", "cancel")}`,
    );
  } else if (a === "restore-draft") {
    if (recoveryDraft) {
      const next = validateScene(recoveryDraft.scene);
      $("#dialog").close();
      if (await confirmReplace()) {
        clearSceneDecorations();
        commit(next);
        resetCamera();
        refresh();
        toast(t("loaded"));
      }
    }
  } else return false;
  return true;
}

setLanguage(lang);

if (desktop?.accountState) {
  desktop.accountState().then((state) => {
    accountSetup = state.needsSetup === true;
    if (!user) mountLogin();
  }).catch((error) => {
    $("#login-error").textContent = errorMessage(error);
  });
}

