# User guide

## Open and save a project

Extract the entire `Block4Palm-1.4.0-Windows-x64.zip` archive and run `Block4Palm.exe`. This Windows package provides the local account `kyoto`; obtain its password from the distributor. Existing local accounts and drafts are preserved. Sign-in opens an empty scene. Examples load only when you choose them. Open a saved JSON project, or use **Recover draft** to restore the latest editing session.

**New** creates a scene with the default settings. Clearing a scene removes its objects while retaining the current grid and run parameters. Replacing a scene with unsaved edits prompts for confirmation. Save JSON files to retain project versions. Automatic recovery keeps only the latest draft and does not include background images.

Accounts and drafts use `%APPDATA%\AeroBlockStudio` by default. For isolated testing, set `BLOCK4PALM_USER_DATA` to another directory before launching the process. Normal use does not require this setting.

![Local sign-in screen](screenshots/first-run.png)

Screenshot captured from the 1.4.0 Windows application.

## Build a scene

Set the domain dimensions, horizontal grid spacing, vertical grid spacing and number of vertical layers before drawing objects. Buildings and canopy blocks can be drawn in either the 3D or top view. Select an object and drag its X, Y or top handles, or enter dimensions in the right panel.

`base` is the bottom elevation and `h` is the top elevation. The solid thickness is `h-base`. To draw an elevated bridge, raise the working plane, draw the deck, then return to ground level to draw the piers.

| Action | Control |
| --- | --- |
| Select or move | Drag an object in selection mode |
| Raise or lower an entire object | Hold Shift when starting the drag |
| Resize | Drag the X−, X+, Y−, Y+ or Z handle |
| Undo / redo | Ctrl+Z / Ctrl+Y |
| Cancel a drag | Esc |
| Rotate the view | Right-button drag |
| Pan the view | Middle-button drag, or Space + drag |
| Focus on the selected object | F |

Buildings and canopy cannot occupy the same voxel. Objects may touch without overlapping. Invalid edits show a red preview and revert when the drag ends. Array copies are checked as a group, applied together and undone in one step.

## Canopy, surfaces and sources

Canopy can use a uniform leaf area density (LAD) or a height–LAD table. Values are linearly interpolated within the table range and zero outside it. Moving the canopy vertically shifts its profile heights. Increasing its height stretches the profile while retaining the LAD values.

Pavement, vegetation, bare soil and water require surface energy balance mode. Each ground cell can have only one classification. Road, track and sports-field markings are visual aids; the assigned parameters determine the physical classification.

Source lines automatically lock to the X or Y direction. Set their width, species label and flux. In passive-scalar mode, the scene contains one passive scalar. Changing its label neither converts the flux nor enables chemistry. The emission animation only marks source locations.

For chemistry, open **Chemistry settings**, choose a mechanism and enter the gas and particle initial values. Set each source line's species fluxes separately. Species checkboxes control output; they do not remove reactants from the complete mechanism. Gas and particle units are separate. CBM4 also requires all nine photolysis rates. See [Chemistry mode](CHEMISTRY.md) for units, exported files and compilation requirements. Existing passive-scalar fluxes are retained but are not used as chemical emissions.

Ground classifications and ground sources cannot lie within a building's projected column, including beneath an elevated bridge deck. The current model does not represent separate road-level and deck-level surface boundaries in the same column.

## Inspect the grid

Open an XY, XZ or YZ section, browse layers and click cells to inspect their indices, coordinates, building occupancy, LAD and ground emissions. `null` means unassigned or missing; zero is a numerical value.

Horizontal cell centres are `x=(i+0.5)dx` and `y=(j+0.5)dy`. Vertical coordinates are `z0=0` and `zk=(k-0.5)dz` for k≥1. Layer zero is a boundary sample with no physical thickness.

Building coverage includes the projected footprint of elevated structures. Leaf area and integrated source flux are calculated from grid samples. The displayed array storage covers only part of the preprocessing data; it is not an estimate of PALM solver memory.

## Parameters and export

The P3D page provides run duration, output intervals, boundary conditions and the supported turbulent inflow settings. P3D import reads a supported subset rather than interpreting all Fortran namelist syntax. After import, check the run mode, location, date and preview.

In prescribed heat-flux mode, an orientation-specific heat flux applies to all building faces with that orientation. Independent heating of an arbitrary face on one building requires additional PALM user code.

Open **Export** to review the checks. Save individual files, or choose **Export complete case**. Complete export asks for a parent directory and creates a new case subdirectory without overwriting previous exports.

![Export review](screenshots/case-export.png)

| File | Purpose |
| --- | --- |
| `<case>.json` | Reopen the editable project |
| `<case>_static` | NetCDF classic static driver |
| `<case>_p3d` | PALM namelist |
| `create_<case>.py` | Editable Python generator |
| `<case>_report.json` | Input checks and warnings |
| `manifest.json` | File sizes and SHA-256 hashes |

The static-driver Python generator requires `numpy` and either `scipy` or `netCDF4`. Direct NetCDF export from the application does not require Python. These files are model inputs. Place them according to your PALM installation and test the resulting simulation.
