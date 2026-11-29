// ©Han Jiao — explicit PALM envelope overrides. Missing envelope = type defaults.
export const BASIC_ENVELOPE = {
  window_fraction_wall: 0,
  window_fraction_roof: 0,
  window_transmissivity_wall: 0.6,
  window_transmissivity_roof: 0.6,
  window_emissivity: 0.9,
  wall_thickness: [0.05, 0.1, 0.1, 0.05],
  roof_thickness: [0.05, 0.1, 0.1, 0.05],
  wall_conductivity: [1.4, 1.4, 1.4, 1.4],
  roof_conductivity: [1.4, 1.4, 1.4, 1.4],
  wall_heat_capacity: [2000000, 2000000, 2000000, 2000000],
  roof_heat_capacity: [2000000, 2000000, 2000000, 2000000],
};
export function normalizeEnvelope(value) {
  if (value === undefined || value === null) return undefined;
  const bad = (key) => {
    const e = new Error(key);
    e.code = "invalidEnvelope";
    throw e;
  };
  if (typeof value !== "object" || Array.isArray(value)) bad("envelope");
  const result = {};
  for (const [key, initial] of Object.entries(BASIC_ENVELOPE)) {
    const current = value[key] ?? initial;
    if (Array.isArray(initial)) {
      if (
        !Array.isArray(current) ||
        current.length !== 4 ||
        current.some(
          (v) => typeof v !== "number" || !Number.isFinite(v) || v <= 0,
        )
      )
        bad(key);
      result[key] = [...current];
    } else {
      if (
        typeof current !== "number" ||
        !Number.isFinite(current) ||
        current < 0 ||
        current > 1
      )
        bad(key);
      result[key] = current;
    }
  }
  return result;
}
export function envelopeKey(o) {
  const normalized = normalizeEnvelope(o.envelope);
  return normalized ? JSON.stringify(normalized) : "";
}
