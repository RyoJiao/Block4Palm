# Block4Palm

A desktop scene editor for PALM model inputs.

[Download for Windows](https://github.com/RyoJiao/Block4Palm/releases/latest) · [All releases](https://github.com/RyoJiao/Block4Palm/releases) · [Chinese](README.zh-CN.md)

Build idealized urban scenes with buildings, elevated structures, plant canopies, ground surfaces and emission sources. Inspect XY, XZ and YZ grid sections, configure model parameters, and export PALM static drivers, namelists and editable Python generators. Version 1.4 adds mechanism-specific chemistry settings and the matching chemical source files.

The interface supports English, Chinese, Japanese, German, Spanish and French. Select **English** from the editor's language menu to use the interface shown below.

![Block4Palm 1.4.0 desktop editor in English](docs/screenshots/editor.png)

*The editor opens with an empty scene after login.*

![An example scene loaded in the English Block4Palm editor](docs/screenshots/showcase.png)

*Example loaded from the gallery: idealized geometry, not a simulation result.*

## Windows quick start

1. Download `Block4Palm-1.4.0-Windows-x64.zip` and **extract the entire archive**.
2. Open `Block4Palm.exe`. Keep its accompanying files and the `resources` folder together.
3. Sign in with the local account `kyoto`. The password is supplied separately by the publisher.

Editing and direct export do not require a separate installation of Node.js, Python or PALM. Accounts and recovery drafts are stored locally. Startup does not load an example automatically; open a saved JSON project, restore a draft explicitly, or choose a scene from the gallery.

To prepare a case, set the domain and grid, draw objects, and inspect the grid sections. Configure chemistry if needed, then review the export checks and choose complete case export.

A complete export contains the project JSON, `_static`, `_p3d`, Python generator, input report, notes and a SHA-256 manifest. Chemistry exports also include the selected mechanism definitions, matching Fortran module and third-party notices. Nonzero chemical sources add an `_emis_generic` driver. Custom photolysis adds `chem_photolysis_mod.f90`, which must be compiled with the matching chemistry module.

## Chemistry

The repository retains the original files for all **12 PALM 25.04 mechanisms**. Eight are configurable:

| Mechanism | Scope |
| --- | --- |
| `phstat` / `phstatp` | NO–NO₂–O₃ chemistry; `phstatp` also includes passive PM10 |
| `simple` / `simplep` | Simplified photochemistry; `simplep` also includes passive PM10 |
| `smog` | Photochemical smog, including CO and simplified organic species |
| `cbm4` | Carbon-bond chemistry, including CO and VOC species; requires complete custom photolysis inputs |
| `passive` / `passive1` | Passive PM10 and PM25 transport, or PM10 alone |

The catalog also contains `empol1.0`, `salsa+phstat`, `salsa+simple` and `salsagas`. Their additional pollen or SALSA modules are not integrated, so complete case export is unavailable for these four entries. The supported particle components use mass units and do not implement complex aerosol chemistry or SALSA processes.

Gas initial concentrations use **ppb**, and gas surface fluxes use **µmol m⁻² s⁻¹**. Particle initial concentrations use **µg m⁻³**, and particle surface fluxes use **µg m⁻² s⁻¹**. These inputs are stored and converted separately. Selecting output species does not remove other reactants from the mechanism.

**CBM4 requires explicit values for all nine declared photolysis rates.** Missing values block export; an intended zero must also be entered explicitly. The generated custom constant-photolysis code uses the supplied actual J values and does not automatically track sunlight or building shadows.

Other mechanisms use PALM's original constant photolysis by default. The full KPP compiler is not bundled.

See the [chemistry guide](docs/CHEMISTRY.md) for units, photolysis channels, exported files and compilation requirements. The [user guide](docs/USER_GUIDE.md), [change log](CHANGELOG.md) and [validation record](docs/VALIDATION.md) provide further details.

## Scope and limits

- Inputs target the supported PALM 25.04 fields. The PALM executable must be compiled with the mechanism matching the case; changing its name in a namelist does not replace compiled chemistry.
- Passive-scalar mode uses one scalar; its species name is a label. Chemistry mode preserves the complete selected reaction system.
- Geometry uses regular grids, building voxels and leaf area density (LAD). `base` is the bottom elevation, `h` is the top elevation, and `k=0` is a boundary sample without volume.
- Buildings and canopies cannot occupy the same voxel. Ground classifications and ground sources cannot lie within a building's projected column, including beneath elevated structures.
- Chemical emissions are constant ground sources. Time-varying emissions, elevated sources, deposition, the additional pollen/SALSA modules, terrain and cut-cell geometry are not integrated.
- Surface energy balance, prescribed directional heat fluxes and building materials have separate supported settings. Independent heating of arbitrary faces on a single building requires additional PALM user code.
- **Block4Palm prepares inputs; it does not run PALM.** Automated checks, independent Python comparisons and native-window tests do not establish solver stability, grid independence or scientific validation. This version has no new PALM solver validation.

## Development

Use Node.js 24 and npm. Windows x64 is the target platform for the desktop package.

```bash
npm ci
npm test
npm start
```

`npm test` builds the interface before running the checks. Sources are in `src/`; generated interface files are in `ui/`. Local accounts, drafts, dependencies and release binaries are excluded from the Git repository.

```bash
npm run examples
python -m pip install -r tests/python-requirements.txt
npm run test:python
npm run test:native
npm run package:win
```

Native integration tests need a graphical desktop and the publisher-supplied `BLOCK4PALM_TEST_PASSWORD` environment variable. Windows packaging writes to `release/`. GitHub Actions runs automated checks and Python comparisons and produces Windows build artifacts.

The recorded checks cover **124 automated tests**, **17 native integration checks**, **12 static-driver comparisons** and chemical-emission comparisons for **all eight configurable mechanisms**. See [VALIDATION.json](VALIDATION.json) for the recorded scope and results.

## Author and licenses

© Han Jiao. The author-written frontend is `UNLICENSED`; no open-source license has been granted for it. Bundled PALM/KPP sources and derived photolysis code retain their applicable GPL terms and original notices. See [third-party notices](THIRD_PARTY_NOTICES.md). The Windows distribution also retains the Electron license and Chromium notices.

Reference: [PALM 25.04 static driver documentation](https://docs.palm-model.com/25.04/Reference/LES_Model/IO-Files/Drivers/static/).
