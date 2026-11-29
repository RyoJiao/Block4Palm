# Third-party components

Block4Palm retains the complete 12-directory mechanism inventory from the PALM Model System, tag `v25.04`, commit `cf4162a9527a467028afd9c8d828b9459cc410a9`. Each directory contains its original mechanism definitions, rate-law file and generated Fortran module. These files are third-party work.

The eight configurable mechanisms are cbm4, passive, passive1, phstat, phstatp, simple, simplep and smog. The empol1.0, salsa+phstat, salsa+simple and salsagas definitions are retained as catalog entries and raw source; their additional pollen/SALSA modules are not integrated for complete case export.

Original source files and the photolysis reference template are unchanged. Their provenance, official commit and file hashes are recorded in [SOURCE_MANIFEST.json](third_party/palm25.04/SOURCE_MANIFEST.json). The earlier PHSTATP-only record is retained for compatibility; it is not the global mechanism inventory.

Custom constant photolysis exports modify the matching subroutine in the original PALM photolysis template. Exported derivatives identify the changes and retain the original notices. They use explicitly supplied actual J values; stock missing or zero channels are not silently substituted for CBM4 inputs. They require compilation with the target PALM model and have no new solver validation in this version.

The original copyright notices and applicable GPL terms are retained in [third_party/palm25.04](third_party/palm25.04/PROVENANCE.md), with the complete [license texts](third_party/palm25.04/LICENSE.txt). PALM portions carry their original GPLv3 notices; embedded KPP portions retain their GPLv2-or-later notices. The frontend's `UNLICENSED` declaration does not apply to these third-party files or replace their terms. Keeping files in separate directories does not itself determine the licensing of a combined derivative work.

Complete chemistry case exports include the selected mechanism, matching generated module, applicable custom photolysis module, license texts and provenance. The full KPP compiler is not bundled. Regenerating an altered mechanism requires a compatible full KPP/kpp4palm installation.

The Windows 1.4.0 portable distribution retains the Electron license and Chromium third-party notices beside the application. GitHub publication status depends on the connected repository and is not implied by this notice.
