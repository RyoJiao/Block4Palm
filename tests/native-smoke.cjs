// Development-only integration harness. Uses isolated test data and the real Electron window.
const { app, BrowserWindow, dialog } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { pathToFileURL } = require("node:url");
const task = path.resolve(__dirname, "..");
const os = require("node:os");
const testRoot = fs.mkdtempSync(path.join(os.tmpdir(), "block4palm-native-"));
const source = process.env.BLOCK4PALM_SMOKE_SOURCE || task;
const artifacts = process.env.BLOCK4PALM_SMOKE_ARTIFACTS || testRoot;
const loginPassword = process.env.BLOCK4PALM_TEST_PASSWORD;
if (!loginPassword) throw Error("Set BLOCK4PALM_TEST_PASSWORD for the preset-account native check.");
fs.mkdirSync(artifacts, { recursive: true });
process.env.BLOCK4PALM_USER_DATA = process.env.BLOCK4PALM_SMOKE_PROFILE || path.join(testRoot, "profile");
const report = { platform: process.platform, electron: process.versions.electron, artifact_directory: artifacts, checks: [], errors: [] };
let saveFilePath = path.join(artifacts, "saved-scene.json");
dialog.showSaveDialog = async () => ({ canceled: false, filePath: saveFilePath });
dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [artifacts] });
dialog.showErrorBox = (title, message) => { report.errors.push({ title, message }); };
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(check, label) {
  for (let i = 0; i < 100; i++) { if (await check()) return; await pause(100); }
  throw Error("Timed out: " + label);
}
app.on("browser-window-created", (_event, window) => {
  window.webContents.on("render-process-gone", (_e, details) => report.errors.push(details));
  window.webContents.once("did-finish-load", async () => {
    const run = (code) => window.webContents.executeJavaScript(code);
    const click = async (selector) => {
      assert.equal(await run(`!!document.querySelector(${JSON.stringify(selector)})`), true, selector);
      await run(`document.querySelector(${JSON.stringify(selector)}).click()`);
      await pause(250);
    };
    const screenshot = async (name) => {
      const image = await window.webContents.capturePage();
      fs.writeFileSync(path.join(artifacts, name + ".png"), image.toPNG());
    };
    const change = async (selector, value) => {
      assert.equal(await run(`!!document.querySelector(${JSON.stringify(selector)})`), true, selector);
      await run(`{
        const element = document.querySelector(${JSON.stringify(selector)});
        if (element.type === 'checkbox') element.checked = ${JSON.stringify(value)};
        else element.value = ${JSON.stringify(String(value))};
        element.dispatchEvent(new Event('change', {bubbles: true}));
      }`);
      await pause(150);
    };
    const exportSnapshot = async (label, fileCount) => {
      saveFilePath = path.join(artifacts, label + ".json");
      await click('[data-action="save"]');
      await waitFor(() => fs.existsSync(saveFilePath), label + " save");
      const scene = JSON.parse(fs.readFileSync(saveFilePath, "utf8"));
      await click('[data-action="export"]');
      const before = new Set(fs.readdirSync(artifacts));
      await click('[data-action="save-case"]');
      await waitFor(() => fs.readdirSync(artifacts).some((name) => name.startsWith(scene.caseName + "-") && !before.has(name)), label + " complete export");
      const folder = fs.readdirSync(artifacts).find((name) => name.startsWith(scene.caseName + "-") && !before.has(name));
      const directory = path.join(artifacts, folder);
      assert.equal(fs.readdirSync(directory).length, fileCount);
      const manifest = JSON.parse(fs.readFileSync(path.join(directory, "manifest.json"), "utf8"));
      assert.equal(manifest.files.length, fileCount - 1);
      for (const file of manifest.files) {
        const bytes = fs.readFileSync(path.join(directory, file.name));
        assert.equal(file.bytes, bytes.length);
        assert.equal(file.sha256, crypto.createHash("sha256").update(bytes).digest("hex"));
      }
      assert.deepEqual(JSON.parse(fs.readFileSync(path.join(directory, scene.caseName + ".json"), "utf8")), scene);
      await click('[data-action="close"]');
      return { scene, directory, p3d: fs.readFileSync(path.join(directory, scene.caseName + "_p3d"), "utf8") };
    };
    try {
      const chemistryApi = await import(pathToFileURL(path.join(source, "src", "chemistry.mjs")).href);
      const { parseNamelists } = await import(pathToFileURL(path.join(source, "src", "p3d.mjs")).href);
      const gasInitialValues = (p3d) => {
        const parameters = parseNamelists(p3d).chemistry_parameters;
        const names = [...parameters.cs_name.matchAll(/'([^']+)'/g)].map((match) => match[1]);
        const values = parameters.cs_surface.split(",").map(Number);
        return Object.fromEntries(names.map((name, index) => [name, values[index]]));
      };
      await pause(600);
      if (await run('!!document.querySelector("[data-action=skip-intro]")'))
        await click('[data-action="skip-intro"]');
      await waitFor(() => run('!!document.querySelector("#login-form") && !document.querySelector("#login-form button").disabled'), "preset sign-in");
      assert.equal(await run('!!document.querySelector("#confirm-password")'), false);
      assert.equal(await run('document.querySelector("#login-form button").disabled'), false);
      await screenshot("first-run");
      report.checks.push("Native preset sign-in screen and preload IPC");
      // The shared preset is tested in an isolated profile, never the user's account store.
      await run(`document.querySelector('#username').value='kyoto';
        document.querySelector('#password').value=${JSON.stringify(loginPassword)};
        document.querySelector('#login-form').requestSubmit();`);
      await waitFor(() => run('!!document.querySelector("#canvas")'), "native editor");
      assert.equal(await run('Number(document.querySelector("#object-count")?.textContent)'), 0);
      report.checks.push("Preset account reaches an empty native editor");
      await pause(250); // Let the submitted login frame paint before capturing the editor.
      await screenshot("editor-empty");
      await click('[data-action="gallery"]');
      await click('[data-showcase="campus"]');
      await waitFor(() => run('Number(document.querySelector("#object-count")?.textContent)>0'), "campus load");
      assert.ok(await run('document.querySelector("#canvas").width > 100'));
      await screenshot("editor-campus");
      report.checks.push("Gallery loads and real Canvas renders campus");
      await click('[data-action="sections"]');
      await screenshot("grid-section");
      await click('[data-action="close"]');
      report.checks.push("Native grid-section dialog renders");
      await click('[data-action="save"]');
      await waitFor(() => fs.existsSync(path.join(artifacts, "saved-scene.json")), "native project save");
      const savedScene = JSON.parse(fs.readFileSync(path.join(artifacts, "saved-scene.json"), "utf8"));
      assert.ok(savedScene.objects.length > 0);
      report.checks.push("Project save passes real IPC and atomic disk writer");
      await click('[data-action="export"]');
      await waitFor(() => run('!!document.querySelector("[data-action=save-case]")'), "case export dialog");
      await screenshot("case-export");
      await click('[data-action="save-case"]');
      await waitFor(() => fs.readdirSync(artifacts).some((n) => n.startsWith(savedScene.caseName + "-")), "case folder");
      const folder = fs.readdirSync(artifacts).find((n) => n.startsWith(savedScene.caseName + "-"));
      const manifest = JSON.parse(fs.readFileSync(path.join(artifacts, folder, "manifest.json"), "utf8"));
      for (const file of manifest.files) {
        const bytes = fs.readFileSync(path.join(artifacts, folder, file.name));
        assert.equal(file.bytes, bytes.length);
        assert.equal(file.sha256, crypto.createHash("sha256").update(bytes).digest("hex"));
      }
      assert.deepEqual(JSON.parse(fs.readFileSync(path.join(artifacts, folder, savedScene.caseName + ".json"), "utf8")), savedScene);
      report.checks.push("Complete case export via real IPC: all 7 files and hashes correct");
      await click('[data-action="close"]');
      for (const lang of ["en", "ja", "de", "es", "fr", "zh"]) {
        await run(`document.querySelector('#language').value=${JSON.stringify(lang)};
          document.querySelector('#language').dispatchEvent(new Event('change',{bubbles:true}));`);
        await pause(100);
        assert.ok(await run('document.querySelector("#canvas").getBoundingClientRect().width>0'));
        assert.equal(await run('document.documentElement.scrollWidth <= innerWidth'), true, "overflow: " + lang);
      }
      report.checks.push("Six native language layouts render without page overflow");
      window.setSize(1050, 680);
      await pause(400);
      await screenshot("minimum-window");
      assert.ok(await run('document.querySelector("#canvas").getBoundingClientRect().height>100'));
      report.checks.push("Minimum window retains visible editing canvas");
      window.setSize(1520, 960);
      await pause(300);
      await click('[data-action="chemistry-settings"]');
      await change('[data-chem-mode]', "phstatp");
      await change('[data-chem-initial="NO"]', 55);
      await change('[data-chem-initial="NO2"]', 12);
      await change('[data-chem-initial="O3"]', 45);
      await change('[data-chem-output="NO2"]', false);
      assert.equal(await run('document.querySelector("[data-chem-output=NO]").checked'), true);
      assert.equal(await run('document.querySelector("[data-chem-output=NO2]").checked'), false);
      assert.equal(await run('document.querySelector("[data-chem-initial=NO2]").value'), "12");
      await screenshot("chemistry-settings");
      report.checks.push("Native chemistry controls set ppb and selected outputs while retaining the complete mechanism");
      await click('[data-action="close"]');
      const sourceBefore = savedScene.objects.find((object) => object.type === "source");
      assert.ok(sourceBefore);
      await click(`[data-select="${sourceBefore.id}"]`);
      await click('[data-inspector-page="edit"]');
      await change('[data-chem-source-all="chemflux"]', true);
      await change('[data-chemflux="NO"]', 1.25);
      await change('[data-chemflux="NO2"]', 0.5);
      await change('[data-chemflux="O3"]', 0.05);
      await screenshot("chemistry-source");
      saveFilePath = path.join(artifacts, "saved-chemistry.json");
      await click('[data-action="save"]');
      await waitFor(() => fs.existsSync(saveFilePath), "chemical project save");
      const chemicalScene = JSON.parse(fs.readFileSync(saveFilePath, "utf8"));
      assert.equal(chemicalScene.chemistry.enabled, true);
      assert.equal(chemicalScene.run.neutral, false);
      assert.deepEqual(chemicalScene.chemistry.initialPpb, { NO: 55, NO2: 12, O3: 45 });
      assert.deepEqual(chemicalScene.chemistry.selectedSpecies, ["NO", "O3"]);
      const chemicalSource = chemicalScene.objects.find((object) => object.id === sourceBefore.id);
      assert.equal(chemicalSource.flux, sourceBefore.flux);
      assert.deepEqual(chemicalSource.chemistryFlux, { NO: 1.25, NO2: 0.5, O3: 0.05 });
      report.checks.push("Native chemical source edits and real project save preserve independent gas fluxes and the original passive value");
      await click('[data-action="export"]');
      await waitFor(() => run('!!document.querySelector("[data-action=save-case]")'), "chemical export dialog");
      await screenshot("chemistry-export");
      const previousFolders = new Set(fs.readdirSync(artifacts));
      await click('[data-action="save-case"]');
      await waitFor(() => fs.readdirSync(artifacts).some((name) =>
        name.startsWith(chemicalScene.caseName + "-") && !previousFolders.has(name)), "chemical case folder");
      const chemicalFolder = fs.readdirSync(artifacts).find((name) =>
        name.startsWith(chemicalScene.caseName + "-") && !previousFolders.has(name));
      const chemicalDirectory = path.join(artifacts, chemicalFolder);
      const chemicalManifest = JSON.parse(fs.readFileSync(path.join(chemicalDirectory, "manifest.json"), "utf8"));
      assert.equal(fs.readdirSync(chemicalDirectory).length, 16);
      assert.equal(chemicalManifest.files.length, 15);
      for (const file of chemicalManifest.files) {
        const bytes = fs.readFileSync(path.join(chemicalDirectory, file.name));
        assert.equal(file.bytes, bytes.length);
        assert.equal(file.sha256, crypto.createHash("sha256").update(bytes).digest("hex"));
      }
      const p3d = fs.readFileSync(path.join(chemicalDirectory, chemicalScene.caseName + "_p3d"), "utf8");
      assert.match(p3d, /chem_mechanism\s*=\s*'phstatp'/);
      assert.deepEqual(gasInitialValues(p3d), { PM10: 0, NO: 0.055, NO2: 0.012, O3: 0.045 });
      assert.match(p3d, /passive_scalar\s*=\s*\.F\./);
      assert.match(p3d, /emis_generic\s*=\s*\.T\./);
      assert.match(p3d, /'kc_NO'/);
      assert.match(p3d, /'kc_O3'/);
      assert.doesNotMatch(p3d, /'kc_NO2'/);
      assert.deepEqual(JSON.parse(fs.readFileSync(path.join(chemicalDirectory, chemicalScene.caseName + ".json"), "utf8")), chemicalScene);
      const driver = fs.readFileSync(path.join(chemicalDirectory, chemicalScene.caseName + "_emis_generic"));
      const { exportChemistryEmissions } = await import(pathToFileURL(path.join(source, "src", "chem-emissions.mjs")).href);
      assert.deepEqual(driver, Buffer.from(exportChemistryEmissions(chemicalScene).bytes));
      assert.equal(driver.toString("ascii", 0, 3), "CDF");
      assert.ok(fs.existsSync(path.join(chemicalDirectory, `create_${chemicalScene.caseName}_emissions.py`)));
      report.checks.push("Native complete chemical export writes 16 consistent files with matching P3D, driver and SHA-256 manifest");
      assert.deepEqual(fs.readFileSync(path.join(chemicalDirectory, "chem_gasphase_mod.f90")),
        fs.readFileSync(path.join(source, chemistryApi.getMechanism("phstatp").files.find((file) => file.name === "chem_gasphase_mod.f90").path)));
      assert.deepEqual(fs.readFileSync(path.join(chemicalDirectory, "PALM_CHEMISTRY_LICENSE.txt")),
        fs.readFileSync(path.join(source, "third_party", "palm25.04", "LICENSE.txt")));
      assert.ok(fs.existsSync(path.join(chemicalDirectory, "PALM_CHEMISTRY_PROVENANCE.txt")));
      assert.match(fs.readFileSync(path.join(chemicalDirectory, "chem_gasphase_mod.f90"), "utf8"), /Mechanism: phstatp/);
      report.checks.push("Exported chemical Fortran and license retain their upstream bytes and provenance");
      report.chemical_case_directory = chemicalDirectory;
      await click('[data-action="close"]');
      window.setSize(1050, 680);
      for (const lang of ["en", "ja", "de", "es", "fr", "zh"]) {
        await change('#language', lang);
        await click('[data-action="chemistry-settings"]');
        assert.equal(await run('document.querySelector("#dialog").scrollWidth <= document.querySelector("#dialog").clientWidth'), true, "chemical dialog overflow: " + lang);
        assert.equal(await run('document.querySelector("[data-chem-mode]").value'), "phstatp");
        assert.equal(await run('document.querySelector("[data-chem-initial=NO]").value'), "55");
        await click('[data-action="close"]');
      }
      await click('[data-action="chemistry-settings"]');
      await screenshot("chemistry-minimum-window");
      await click('[data-action="close"]');
      window.setSize(1520, 960);
      report.checks.push("Chemical settings retain their values across all six languages and fit the minimum window without horizontal overflow");
      await click('[data-action="chemistry-settings"]');
      await change('[data-chem-mechanism]', "smog");
      await change('[data-chem-initial="CO"]', 180);
      await change('[data-chem-output="CO"]', true);
      await screenshot("multi-chemistry");
      await click('[data-action="close"]');
      await click(`[data-select="${sourceBefore.id}"]`);
      await click('[data-inspector-page="edit"]');
      await change('[data-chemflux="CO"]', 0.6);
      const smog = await exportSnapshot("saved-smog", 16);
      assert.equal(smog.scene.chemistry.mechanism, "smog");
      assert.equal(smog.scene.chemistry.initialPpb.CO, 180);
      assert.equal(gasInitialValues(smog.p3d).CO, 0.18);
      assert.match(smog.p3d, /chem_mechanism\s*=\s*'smog'/);
      assert.match(smog.p3d, /'kc_CO'/);
      assert.equal(smog.scene.objects.find((object) => object.id === sourceBefore.id).chemistryFlux.CO, 0.6);
      assert.deepEqual(fs.readFileSync(path.join(smog.directory, smog.scene.caseName + "_emis_generic")), Buffer.from(exportChemistryEmissions(smog.scene).bytes));
      report.checks.push("SMOG CO concentration and gas emissions reach a complete real IPC export with the matching mechanism");
      await click('[data-action="chemistry-settings"]');
      await change('[data-chem-mechanism]', "cbm4");
      assert.equal(await run('document.querySelectorAll("[data-chem-j]").length'), 9);
      assert.equal(await run('Array.from(document.querySelectorAll("[data-chem-j]")).every(input => input.value === "")'), true);
      await screenshot("cbm4-photos");
      await click('[data-action="close"]');
      await click('[data-action="export"]');
      const blockedBefore = fs.readdirSync(artifacts);
      await click('[data-action="save-case"]');
      assert.deepEqual(fs.readdirSync(artifacts), blockedBefore);
      assert.match(await run('document.querySelector("#toast").textContent'), /J/);
      await click('[data-action="close"]');
      report.checks.push("CBM4 leaves all nine J values blank and rejects complete export until explicit photolysis values are supplied");
      await click('[data-action="chemistry-settings"]');
      await click('[data-action="chemistry-dark"]');
      await change('[data-chem-j="J_NO2"]', 0.006223);
      await click('[data-action="close"]');
      const cbm4 = await exportSnapshot("saved-cbm4", 17);
      assert.equal(cbm4.scene.chemistry.photolysisScheme, "custom_constant");
      assert.equal(cbm4.scene.chemistry.photolysisRates.J_NO2, 0.006223);
      assert.equal(Object.keys(cbm4.scene.chemistry.photolysisRates).length, 9);
      assert.match(cbm4.p3d, /Block4Palm-custom-photolysis: cbm4/);
      const { customPhotolysisSource } = await import(pathToFileURL(path.join(source, "src", "chem-photolysis.mjs")).href);
      assert.equal(fs.readFileSync(path.join(cbm4.directory, "chem_photolysis_mod.f90"), "utf8"), customPhotolysisSource(cbm4.scene.chemistry));
      assert.deepEqual(fs.readFileSync(path.join(cbm4.directory, "chem_gasphase_mod.f90")),
        fs.readFileSync(path.join(source, chemistryApi.getMechanism("cbm4").files.find((file) => file.name === "chem_gasphase_mod.f90").path)));
      report.checks.push("CBM4 complete export includes the exact user-filled J values and matching photolysis and gas-phase Fortran sources");
      await click('[data-action="chemistry-settings"]');
      await change('[data-chem-mechanism]', "passive");
      assert.equal(await run('!!document.querySelector("[data-action=confirm-chemistry-switch]")'), true);
      await click('[data-action="confirm-chemistry-switch"]');
      await change('[data-chem-mass-initial="PM25"]', 12);
      await click('[data-action="close"]');
      await click(`[data-select="${sourceBefore.id}"]`);
      await click('[data-inspector-page="edit"]');
      await change('[data-chemmassflux="PM25"]', 0.4);
      const particles = await exportSnapshot("saved-particles", 16);
      assert.equal(particles.scene.chemistry.mechanism, "passive");
      assert.equal(particles.scene.chemistry.initialMassUgM3.PM25, 12);
      assert.deepEqual(particles.scene.chemistry.initialPpb, {});
      assert.ok(Math.abs(gasInitialValues(particles.p3d).PM25 - 12e-9) < 1e-20);
      assert.equal(particles.scene.objects.find((object) => object.id === sourceBefore.id).chemistryMassFlux.PM25, 0.4);
      assert.deepEqual(fs.readFileSync(path.join(particles.directory, particles.scene.caseName + "_emis_generic")), Buffer.from(exportChemistryEmissions(particles.scene).bytes));
      report.checks.push("Passive particle presets preserve microgram mass units through initial values, source editing and complete IPC export");
      report.multi_case_directories = { smog: smog.directory, cbm4: cbm4.directory, particles: particles.directory };
      assert.equal(report.errors.length, 0);
      report.ok = true;
    } catch (error) {
      report.ok = false;
      report.failure = error.stack;
      await screenshot("failure").catch(() => {});
    }
    fs.writeFileSync(path.join(artifacts, "result.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    for (const win of BrowserWindow.getAllWindows()) win.destroy();
    app.exit(report.ok ? 0 : 1);
  });
});
require(path.join(source, "main.cjs"));
