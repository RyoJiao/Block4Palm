# Changelog

## 1.4.0 — 2026-11-29

- Simplified the sign-in screen, removed the automatic startup animation, and made each new session start with an empty scene.
- Added an offline starter account without replacing existing account records or previously changed credentials.
- Retained all 12 official PALM 25.04 mechanism definitions and connected eight configurable mechanisms: cbm4, passive, passive1, phstat, phstatp, simple, simplep and smog.
- Listed the other four pollen/SALSA definitions with their additional-module requirements. Complete case export remains unavailable for those definitions.
- Showed variable species for the selected mechanism while retaining its full reaction system and fixed species. Gas inputs use ppb and µmol m⁻² s⁻¹; PM inputs use µg m⁻³ and µg m⁻² s⁻¹, with separate storage and conversions.
- Required all nine actual J values for CBM4. Exported custom constant-photolysis code uses these values directly, without the stock cosine multiplier, and must be compiled with the matching chemistry module.
- Exported matched mechanism definitions, Fortran modules, applicable generic LOD 2 emission drivers, Python generators, and third-party notices. Displayed chemical reaction counts exclude identity equations.
- Completed local automated checks, independent Python/SciPy comparisons, and native-window integration checks, then prepared the portable Windows package. No new PALM solver validation was performed.

## 1.3.0 — 2026-11-26

- Added a phstatp NO–NO₂–O₃ mode with species output selection, initial gas concentrations in ppb, and separate source fluxes for each species.
- Exported matching chemistry parameters, original mechanism definitions, a generated Fortran module, and third-party license texts.
- Generated a generic LOD 2 driver and Python reconstruction script for nonzero chemical emissions, including unit conversion, UTC timestamps, and file checksums.
- Kept chemical inputs separate from the passive scalar. Reports, cell inspection, statistics, and CSV output showed species-specific fluxes.
- Provided an interactive preview for review before preparing a formal distribution.

## 1.2.0 — 2026-11-26

- Fixed missing and extra vertical samples at elevated-building boundaries on decimal grids, with the same correction in the Python generator.
- Fixed P3D imports that did not retain geographic settings or surface-mode changes.
- Added complete case export from one scene snapshot: project, NetCDF static driver, P3D, Python generator, validation report, and SHA-256 manifest.
- Protected existing files by writing complete temporary replacements first. Failed complete-case exports clean up their unfinished directories.
- Added personal local-account setup for new installations while preserving existing accounts and drafts.
- Organized the source repository, locked dependencies, added GitHub Actions checks and Windows builds, and unified application and package versions.

See the [validation record](docs/VALIDATION.md) for the scope and results of the checks.

## 1.0 — 2026-09-15

The earlier local version included grid sections in three orientations, scene statistics, array duplication, per-account recovery drafts, six interface languages, and separate static-driver, P3D, and Python exports.
