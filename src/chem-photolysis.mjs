import { normalizeChemistry, getMechanism, validatePhotolysisRates } from "./chemistry.mjs";
import { PHOTOLYSIS_TEMPLATE } from "./chemistry-assets.mjs";
import { APP_VERSION } from "./version.mjs";

// Values are actual J frequencies in s-1. They are not multiplied by the stock cosine.
export function customPhotolysisSource(raw) {
  const chemistry = normalizeChemistry(raw);
  if (!chemistry.enabled || chemistry.photolysisScheme !== "custom_constant") return null;
  validatePhotolysisRates(chemistry);
  const mechanism = getMechanism(chemistry.mechanism);
  const assignments = mechanism.photolysisNames.map((name) => [
    `          CASE ( '${name}' )`,
    `             phot_frequen(iphot)%freq(nzb+1:nzt,:,:) = ${chemistry.photolysisRates[name].toExponential(17).replace("e", "E")}_wp`,
  ].join("\n")).join("\n");
  const replacement = [
    " SUBROUTINE photolysis_constant",
    `! Block4Palm ${APP_VERSION}: user-specified actual constant J values (s-1).`,
    `! Modified ${new Date().toISOString().slice(0, 10)} for mechanism ${mechanism.id}; original PALM notices retained.`,
    "    IMPLICIT NONE",
    "    INTEGER(iwp) :: iphot",
    "    DO iphot = 1, nphot",
    "       phot_frequen(iphot)%freq(nzb+1:nzt,:,:) = 0.0_wp",
    "       SELECT CASE ( TRIM( phot_names(iphot) ) )",
    assignments,
    "       END SELECT",
    "    ENDDO",
    " END SUBROUTINE photolysis_constant",
  ].join("\n");
  const pattern = /^\s*SUBROUTINE photolysis_constant\s*$[\s\S]*?^\s*END SUBROUTINE photolysis_constant\s*$/m;
  if (!pattern.test(PHOTOLYSIS_TEMPLATE)) throw Error("Unsupported PALM photolysis template");
  return PHOTOLYSIS_TEMPLATE.replace(pattern, replacement);
}
