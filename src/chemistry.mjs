import { MECHANISM_CATALOG } from "./mechanism-catalog.mjs";

// Compatibility alias for old PHSTATP projects/tests. Production code uses the catalog.
export const CHEMISTRY_SPECIES = Object.freeze(["NO", "NO2", "O3"]);
export const DEFAULT_CHEMISTRY = Object.freeze({
  enabled: false,
  mechanism: "phstatp",
  selectedSpecies: Object.freeze(["NO", "NO2", "O3"]),
  initialPpb: Object.freeze({ NO: 40, NO2: 10, O3: 50 }),
  initialMassUgM3: Object.freeze({ PM10: 0 }),
  gasphaseOn: true,
  photolysisScheme: "constant",
  photolysisRates: Object.freeze({}),
});
export { MECHANISM_CATALOG };

function chemistryError(code, detail = "") {
  const error = new Error(detail || code);
  error.code = code;
  throw error;
}
export function getMechanism(value = "phstatp") {
  const id = typeof value === "string" ? value : value?.mechanism || value?.id || "phstatp";
  const mechanism = MECHANISM_CATALOG.find((entry) => entry.id === id);
  if (!mechanism) chemistryError("chemistryMechanismUnsupported", id);
  return mechanism;
}
export function mechanismSpecies(value = "phstatp") {
  return getMechanism(value).species.filter((species) => species.prognostic);
}
export function gasSpecies(value = "phstatp") {
  return mechanismSpecies(value).filter((species) => species.kind === "gas").map((species) => species.name);
}
export function massSpecies(value = "phstatp") {
  return mechanismSpecies(value).filter((species) => species.kind === "particle").map((species) => species.name);
}
export const particleSpecies = massSpecies;

function normalizeValues(raw, names, code, fallback = {}) {
  if (raw === undefined) raw = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw) ||
      Object.keys(raw).some((key) => !names.includes(key))) chemistryError(code);
  return Object.fromEntries(names.map((name) => {
    const value = raw[name] === undefined ? fallback[name] ?? 0 : raw[name];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) chemistryError(code, name);
    return [name, value];
  }));
}
export function normalizeChemistryFlux(raw, mechanism = "phstatp") {
  return normalizeValues(raw, gasSpecies(mechanism), "chemistryFluxInvalid");
}
export function normalizeMassFlux(raw, mechanism = "phstatp") {
  return normalizeValues(raw, massSpecies(mechanism), "chemistryMassFluxInvalid");
}
export const normalizeChemistryMassFlux = normalizeMassFlux;

function defaultSelection(mechanism) {
  const names = mechanismSpecies(mechanism).map((species) => species.name);
  const preferred = ["NO", "NO2", "O3", "CO", "PM25", "PM10"].filter((name) => names.includes(name));
  return preferred.length ? preferred : names.slice(0, 1);
}
export function normalizeChemistry(raw) {
  if (raw === undefined) raw = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw) ||
      Object.keys(raw).some((key) => !Object.hasOwn(DEFAULT_CHEMISTRY, key))) chemistryError("chemistryInvalid");
  if (raw.mechanism !== undefined && typeof raw.mechanism !== "string")
    chemistryError("chemistryMechanismUnsupported");
  const mechanism = getMechanism(raw.mechanism === undefined ? "phstatp" : raw.mechanism);
  if (!mechanism.available) chemistryError("chemistryMechanismUnavailable", mechanism.id);
  const enabled = raw.enabled === undefined ? false : raw.enabled;
  const gasphaseOn = raw.gasphaseOn === undefined ? true : raw.gasphaseOn;
  if (typeof enabled !== "boolean" || typeof gasphaseOn !== "boolean") chemistryError("chemistryInvalid");
  const names = mechanismSpecies(mechanism.id).map((species) => species.name);
  const selected = raw.selectedSpecies === undefined
    ? (mechanism.id === "phstatp" ? [...CHEMISTRY_SPECIES] : defaultSelection(mechanism.id)) : raw.selectedSpecies;
  if (!Array.isArray(selected) || !selected.length || new Set(selected).size !== selected.length ||
      selected.some((name) => !names.includes(name))) chemistryError("chemistrySpeciesInvalid");
  const defaults = mechanism.id === "phstatp" ? DEFAULT_CHEMISTRY.initialPpb : {};
  const initialPpb = normalizeValues(raw.initialPpb, gasSpecies(mechanism.id), "chemistryInitialInvalid", defaults);
  const initialMassUgM3 = normalizeValues(raw.initialMassUgM3, massSpecies(mechanism.id), "chemistryInitialMassInvalid");
  const photolysisScheme = raw.photolysisScheme === undefined ? mechanism.defaultPhotolysis : raw.photolysisScheme;
  if (!["constant", "custom_constant"].includes(photolysisScheme) ||
      (photolysisScheme === "constant" && mechanism.defaultPhotolysis === "custom_constant"))
    chemistryError("chemistryPhotolysisUnsupported", mechanism.id);
  const inputRates = raw.photolysisRates === undefined ? {} : raw.photolysisRates;
  if (!inputRates || typeof inputRates !== "object" || Array.isArray(inputRates) ||
      Object.keys(inputRates).some((name) => !mechanism.photolysisNames.includes(name)))
    chemistryError("chemistryPhotolysisInvalid");
  const photolysisRates = {};
  for (const name of mechanism.photolysisNames) {
    const rate = inputRates[name];
    if (rate === undefined) {
      if (photolysisScheme === "custom_constant") photolysisRates[name] = null;
    } else {
      if (rate !== null && (typeof rate !== "number" || !Number.isFinite(rate) || rate < 0))
        chemistryError("chemistryPhotolysisInvalid", name);
      photolysisRates[name] = rate;
    }
  }
  return {
    enabled,
    mechanism: mechanism.id,
    selectedSpecies: names.filter((name) => selected.includes(name)),
    initialPpb,
    initialMassUgM3,
    gasphaseOn,
    photolysisScheme,
    photolysisRates,
  };
}
export function switchChemistryMechanism(raw, target) {
  const previous = normalizeChemistry(raw), mechanism = getMechanism(target);
  const gases = gasSpecies(target), particles = massSpecies(target), names = [...gases, ...particles];
  const selected = previous.selectedSpecies.filter((name) => names.includes(name));
  return normalizeChemistry({
    enabled: previous.enabled,
    mechanism: mechanism.id,
    selectedSpecies: selected.length ? selected : defaultSelection(target),
    initialPpb: Object.fromEntries(gases.map((name) => [name, previous.initialPpb[name] ?? 0])),
    initialMassUgM3: Object.fromEntries(particles.map((name) => [name, previous.initialMassUgM3[name] ?? 0])),
    gasphaseOn: previous.gasphaseOn,
    photolysisScheme: mechanism.defaultPhotolysis,
    photolysisRates: Object.fromEntries(mechanism.photolysisNames.filter((name) =>
      Object.hasOwn(previous.photolysisRates, name)).map((name) => [name, previous.photolysisRates[name]])),
  });
}
export function validatePhotolysisRates(raw) {
  const chemistry = normalizeChemistry(raw);
  if (!chemistry.enabled || chemistry.photolysisScheme !== "custom_constant") return null;
  const mechanism = getMechanism(chemistry.mechanism);
  const missing = mechanism.photolysisNames.filter((name) => chemistry.photolysisRates[name] === null);
  if (missing.length) chemistryError("chemistryPhotolysisIncomplete", missing.join(", "));
  return { ...chemistry.photolysisRates };
}
export function hasChemistryEmissions(scene) {
  if (!scene.chemistry?.enabled) return false;
  const mechanism = scene.chemistry.mechanism;
  return scene.objects.some((object) => object.type === "source" &&
    [...Object.values(normalizeChemistryFlux(object.chemistryFlux, mechanism)),
      ...Object.values(normalizeMassFlux(object.chemistryMassFlux, mechanism))].some((flux) => flux > 0));
}
export function chemistryOriginTime(value) {
  const match = typeof value === "string" && value.match(/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) ([+-])(\d{2})(?::?(\d{2}))?$/);
  if (!match || Number(match[3]) > 23 || (match[4] !== undefined && match[4] !== "00"))
    chemistryError("chemistryTimestampUnsupported");
  const instant = new Date(match[1].replace(" ", "T") + "Z");
  if (!Number.isFinite(instant.valueOf()) || instant.toISOString().slice(0, 19) !== match[1].replace(" ", "T"))
    chemistryError("chemistryTimestampUnsupported");
  return `${match[1]} ${match[2]}${match[3]}`;
}
export function chemistryPhotolysisOutputs(raw) {
  return getMechanism(raw).photolysisNames.map((name) => "kc_" + name);
}
export function chemistryParameters(raw, emissions = false) {
  const chemistry = normalizeChemistry(raw);
  if (!chemistry.enabled) return null;
  validatePhotolysisRates(chemistry);
  const entries = mechanismSpecies(chemistry.mechanism);
  const species = [...entries.filter((entry) => entry.kind === "gas"), ...entries.filter((entry) => entry.kind === "particle")];
  if (species.length > 99) chemistryError("chemistrySpeciesLimit", chemistry.mechanism);
  const names = species.map((entry) => `'${entry.name}'`).join(", ");
  const number = (value) => {
    const text = String(value);
    return /[.eE]/.test(text) ? text : text + ".0";
  };
  return {
    chem_mechanism: `'${chemistry.mechanism}'`,
    chem_gasphase_on: chemistry.gasphaseOn ? ".T." : ".F.",
    call_chem_at_all_substeps: ".F.",
    photolysis_scheme: "'constant'",
    photolysis_shading: ".F.",
    bc_cs_b: "'neumann'",
    bc_cs_t: "'neumann'",
    cs_name: names,
    cs_surface: species.map((entry) => number(entry.kind === "particle"
      ? chemistry.initialMassUgM3[entry.name] * 1e-9 : chemistry.initialPpb[entry.name] / 1000)).join(", "),
    emissions_anthropogenic: ".F.",
    emis_biogenic: ".F.",
    emis_generic: emissions ? ".T." : ".F.",
    deposition_dry: ".F.",
    chem_wet_deposition: ".F.",
    chem_isorropia: ".F.",
    surface_csflux_name: names,
    surface_csflux: species.map(() => "0.0").join(", "),
    "icntrl(3)": "1",
    "icntrl(4)": "500",
    "rcntrl(3)": "0.1",
  };
}
