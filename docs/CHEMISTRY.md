# Chemistry mode

Version 1.4 configures pollutants by mechanism and exports matching P3D parameters, emission drivers and chemistry code. The original files for all 12 PALM 25.04 mechanisms are retained; eight currently support case configuration. Extract the Windows portable package before signing in.

## Configurable mechanisms

| Mechanism | Prognostic species | Non-placeholder reactions | Description |
| --- | --- | --- | --- |
| `phstat` | 3 gases | 2 | NO–NO₂–O₃ photostationary chemistry |
| `phstatp` | 3 gases + PM10 | 2 | The same chemistry with passive PM10 |
| `simple` | 9 gases | 7 | Reduced photochemistry with fixed water vapour |
| `simplep` | 9 gases + PM10 | 7 | Reduced photochemistry with passive PM10 |
| `smog` | 13 gases | 12 | Photochemical smog, including CO and reduced organic species |
| `cbm4` | 32 gases | 81 | Carbon-bond mechanism with CO and VOC species |
| `passive` | PM10, PM25 | 0 | Passive transport of two particle species |
| `passive1` | PM10 | 0 | Passive transport of one particle species |

Reaction counts exclude identity placeholders such as `PM10 = PM10`; the total number of equations in the KPP files may therefore be larger. `PM25` is the PALM mechanism's species name for its PM2.5 component.

The catalog also lists `empol1.0`, `salsa+phstat`, `salsa+simple` and `salsagas`, but they cannot currently generate complete cases. The first requires pollen configuration; the other three require the additional SALSA module. Retaining their original source files does not integrate those processes into Block4Palm.

## Initial values, output and sources

1. Open **Chemistry settings** from the left panel or P3D page. Enable chemistry and choose a mechanism.
2. Select output species. This controls output only; the complete mechanism retains its other reactants.
3. Enter gas and particle initial concentrations in their respective units. The interface lists prognostic species; fixed species are handled by the upstream mechanism code.
4. Draw a source line or select an existing one, then enter its species fluxes. Leave unknown fluxes at zero rather than estimating them from the saved passive-scalar flux.
5. Check the photolysis settings, open **Export** and choose **Export complete case**.

| Parameter | Interface units | PALM export |
| --- | --- | --- |
| Initial gas mixing ratio | ppb | Divide by 1000; write as ppm |
| Gas source flux | µmol m⁻² s⁻¹ | Multiply by `10⁻⁶/dz`; write as mol m⁻³ s⁻¹ |
| Initial particle concentration | µg m⁻³ | Multiply by `10⁻⁹`; write as kg m⁻³ |
| Particle source flux | µg m⁻² s⁻¹ | Multiply by `10⁻⁹/dz`; write as kg m⁻³ s⁻¹ |

Area fluxes are distributed through the thickness of the first fluid layer. Gas molar fluxes and particle mass fluxes are stored separately and are not automatically converted into one another. The original passive-scalar flux remains in the project but is inactive in chemistry mode. After changing mechanisms, review the shared species and newly added settings.

Fixed species, including water vapour and the fixed O₂ and CO₂ in `smog`, are handled by the upstream KPP code. They are not offered as ordinary emitting species. The current PM components undergo passive transport; their presence does not enable aerosol chemistry, deposition or SALSA.

## Photolysis

Standard presets default to PALM 25.04's original `constant` photolysis scheme. For example, the default phstat/phstatp J(NO₂) is 0.006223 s⁻¹. These fixed values do not respond to the scene's location, date or building shadows.

Chemical mechanisms and photolysis schemes are separate choices. The mechanisms named `simple` and `simplep` do not imply use of PALM's photolysis scheme named `simple`.

PALM's original `constant` scheme does not cover all nine CBM4 photolysis names. Its `simple` photolysis scheme also has mismatched names for two NO₃ photolysis channels. Block4Palm therefore requires **custom constant photolysis** for CBM4, with explicit values for all nine J entries in **s⁻¹**:

`J_NO2`, `J_O33P`, `J_O31D`, `J_NO3O`, `J_NO3O2`, `J_HONO`, `J_H2O2`, `J_HCHO_B`, `J_HCHO_A`.

Every value must be finite and nonnegative. Enter zero explicitly when a channel is inactive. Missing values block export. Entered values are used directly as the actual photolysis rates, **without multiplying by PALM's original cosz factor**. They do not automatically represent observed conditions or vary through the day.

The exporter starts from the reviewed PALM 25.04 photolysis module, replaces its constant-photolysis routine and retains the upstream copyright with a modification notice. P3D still selects `photolysis_scheme='constant'`; the matching exported module supplies the entered rates. Compile the generated `chem_photolysis_mod.f90` together with the matching `chem_gasphase_mod.f90`. Other mechanisms also require every declared J value when custom constant photolysis is selected.

## Exported files

| File | Purpose |
| --- | --- |
| `<case>.json` | Mechanism, parameters, 3D scene and source lines |
| `<case>_p3d` | Mechanism name, initial values, photolysis scheme, outputs and emission switches |
| `<case>_static` | Buildings, canopy and other static input; passive-scalar `ssws` is zero in chemistry mode |
| `<case>_emis_generic` | Species emissions, generated when any chemical source is nonzero |
| `create_<case>_emissions.py` | Regenerate the same emission driver |
| `chem_gasphase_mod.f90` | Original PALM 25.04 module for the selected mechanism |
| `chem_photolysis_mod.f90` | Modified photolysis module, generated for custom photolysis |
| `.spc` / `.eqn` / `.kpp` / `UserRateLaws.f90` | Original mechanism definitions and rate functions |
| `PALM_CHEMISTRY_LICENSE.txt` / `PALM_CHEMISTRY_PROVENANCE.txt` | Third-party license and provenance |
| `manifest.json` | Exported file sizes and SHA-256 hashes |

With no nonzero chemical sources, the exporter omits the emission driver and leaves generic emissions disabled. The complete mechanism is retained. Deselecting an output species does not disable its emissions or reactions.

The application includes upstream-generated Fortran modules, **not a complete KPP compiler**, and does not compile PALM in the browser. After editing reaction equations, regenerate the code with a matching full KPP/kpp4palm installation.

## Use with PALM

Place the P3D, static driver and, when present, emis_generic driver in the case's INPUT directory. Compile the chemistry module through the user-source workflow for the target PALM 25.04 installation. Custom photolysis also requires compiling the photolysis module. Confirm that the P3D mechanism name matches the mechanism actually compiled into the executable. **Changing the name in P3D does not replace compiled chemistry code.**

## File and physical conventions

- Chemistry uses the non-neutral thermodynamic setup supported by this version. Enabling it sets `neutral=false`.
- Chemical emissions use a separate generic LOD 2 driver with a numeric global attribute `lod=2`, 64-character species names and one unlimited time record.
- Source lines emit into the first fluid cell above the terrain. Under the current flat-ground and building-column restrictions, this is `k=1`; i and j are zero-based.
- Emissions remain constant throughout the run. Driver timestamps use UTC `+00`.
- Only whole-hour time-zone offsets are supported. `+08:00` and `+0800` can be normalized to `+08`; half-hour offsets cannot be exported directly.
- Independent sources beneath bridges, terrain variation, elevated sources, time-varying emissions and additional deposition, pollen or SALSA modules are not supported.

## Verification scope

This update passed input checks, independent Python comparisons of static drivers, independent SciPy comparisons of emission drivers for the configurable mechanisms, and native-window checks. See the [verification record](VALIDATION.md). **No new PALM solver runs were performed for this update.**

The earlier phstatp box check verified integration of that simple mechanism with PALM. It does not validate CBM4, smog, other mechanisms or new urban emission cases, and is not an observational or wind-tunnel validation. Custom photolysis code still requires compilation and a test run in the target PALM environment.

References: [PALM 25.04 chemistry parameters](https://docs.palm-model.org/25.04/Reference/LES_Model/Modules/Chemistry/), [generic LOD 2 input format](https://docs.palm-model.org/25.04/Guide/LES_Model/Modules/Chemistry/EMISSIONS_LOD2_spec/), [original mechanism catalog and hashes](../third_party/palm25.04/SOURCE_MANIFEST.json), and [third-party provenance and license](../third_party/palm25.04/PROVENANCE.md). Supported fields follow the source code of that PALM version.
