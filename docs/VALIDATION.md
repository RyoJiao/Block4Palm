# Validation record

- Version: **1.4.0**.
- Local check date: **2026-11-29**.
- Local platform: Windows x64, Node.js 24, Electron 44.3.0.

## Automated regression checks

The local suite passed **124 checks**, with **0 failures and 0 skipped checks**. The changes also received an independent source review.

Coverage includes geometry editing and undo, occupancy conflicts, canopy LAD, materials and ground classifications, grid sections, P3D import/export, static drivers, file interfaces, local accounts, failed saves, and Windows packaging. Regression cases specifically check:

- Elevated-building bottom and top samples, and adjoining LAD, on a 0.1 m vertical grid.
- P3D location, date, and surface-mode changes, including rejection of explicitly invalid layer counts.
- Complete exports generated from one scene snapshot, with SHA-256 values checked against the written files.
- Preservation of existing data when file writes, manifest writes, or final directory renames fail.
- Preservation of a temporary file already owned by another writer.
- Idempotent starter-account initialization, compatibility with existing accounts, retention of changed credentials, and safe handling of failed writes.
- Package versions, runtime architecture, generated assets, and exclusion of old application files and local account data.
- Complete configurable mechanism definitions, separate gas/particle units, explicit photolysis inputs, and matched chemical-file exports.
- The simplified sign-in screen, disabled automatic startup animation, and empty startup scene.

```bash
npm ci
npm test
```

## Independent Python comparisons

**12 static-driver cases** passed: an empty scene, the original street canyon, a decimal-grid elevated structure with LAD, the campus scene, and the eight configurable chemistry mechanisms. The application and its exported Python generators produced NetCDF files that were independently read with SciPy. Every variable, dimension, storage type, and attribute matched; the generation-time `history` field was excluded.

Chemical emission drivers for **all 8 configurable mechanisms** also passed independent SciPy reading and Python comparisons. These checks cover the unlimited time dimension, LOD 2 metadata, UTC timestamps, species order, gas and particle units, and conservation of integrated source strength.

```bash
python -m pip install -r tests/python-requirements.txt
npm run test:python
```

## Native-window integration checks

The native integration baseline passed **17 checks** in a real Electron Windows window. Coverage includes startup and local sign-in, the campus Canvas view, grid sections, project saving, complete case export, all six language layouts, the 1050×680 minimum window, and actual export of chemistry settings, source fluxes, matching code, and the full file manifest.

Chemistry interactions include CO initial concentrations and sources in SMOG, rejection of incomplete CBM4 photolysis inputs, export of explicit J values with matching source code, and preservation of particle mass units.

The tests use isolated temporary accounts and configuration directories. They do not access existing user profiles. Saving exercises the real preload bridge, IPC handlers, and disk writes; native file choosers are replaced with test paths in the integration script. These results do not represent manual testing of every operating-system dialog.

```bash
npm run test:native
```

This command requires a desktop session that can open graphical windows. Screenshots and `result.json` are written to the temporary directory reported by the test.

## GitHub Actions

The Windows and Linux jobs succeeded for application commit **`cdad3b8`** in [GitHub Actions run 46218489854](https://github.com/RyoJiao/Block4Palm/actions/runs/46218489854).

CI build artifacts are available from the workflow run. Use the project's [GitHub Releases entry point](https://github.com/RyoJiao/Block4Palm/releases/latest) for published Windows distributions. A successful CI run and a published Release are separate records.

## Scope and limits

These checks address input arrays, file consistency, editing behavior, and packaging regressions. **No new PALM solver run was performed for this version.** They do not establish the physical suitability, numerical stability, observational accuracy, or grid independence of a research case.

The earlier phstatp box test verified a simple chemistry integration and its invocation. It does not validate the other mechanisms, custom photolysis settings, or newly exported urban emission cases. Those cases still require compilation and testing in the target PALM environment.
