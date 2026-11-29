import { validateScene, gridInfo, clone, fail } from "./core.mjs";
import { APP_VERSION } from "./version.mjs";
import { isSolid } from "./grid-tools.mjs";
import { getMechanism, mechanismSpecies, gasSpecies, massSpecies, normalizeChemistry, hasChemistryEmissions,
  chemistryParameters, chemistryOriginTime, chemistryPhotolysisOutputs, validatePhotolysisRates } from "./chemistry.mjs";
export function parseNamelists(text) {
  if (typeof text !== "string" || text.length > 100000) fail("invalidP3d");
  let clean = "",
    quote = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      clean += c;
      if (c === quote) {
        if (text[i + 1] === quote) {
          clean += text[++i];
        } else quote = "";
      }
    } else if (c === "'" || c === '"') {
      quote = c;
      clean += c;
    } else if (c === "!") {
      while (i < text.length && text[i] !== "\n") i++;
      clean += "\n";
    } else clean += c;
  }
  if (quote) fail("invalidP3d");
  const groups = {};
  let pos = 0;
  while (pos < clean.length) {
    if (/[\s,]/.test(clean[pos])) {
      pos++;
      continue;
    }
    const start = clean.slice(pos).match(/^&([a-zA-Z]\w*)/);
    if (!start) fail("invalidP3d");
    const name = start[1].toLowerCase();
    pos += start[0].length;
    const begin = pos;
    quote = "";
    for (; pos < clean.length; pos++) {
      const c = clean[pos];
      if (quote) {
        if (c === quote) {
          if (clean[pos + 1] === quote) pos++;
          else quote = "";
        }
      } else if (c === "'" || c === '"') quote = c;
      else if (c === "/") break;
    }
    if (pos === clean.length || groups[name]) fail("invalidP3d");
    const body = clean.slice(begin, pos++);
    let masked = "",
      q = "";
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (q) {
        masked += " ";
        if (c === q) {
          if (body[i + 1] === q) {
            masked += " ";
            i++;
          } else q = "";
        }
      } else if (c === "'" || c === '"') {
        q = c;
        masked += " ";
      } else masked += c;
    }
    const matches = [
      ...masked.matchAll(/\b([a-zA-Z]\w*(?:\s*\([^)]*\))?)\s*=/g),
    ];
    if (body.trim() && !matches.length) fail("invalidP3d");
    if (matches.length && body.slice(0, matches[0].index).trim())
      fail("invalidP3d");
    const params = {};
    for (let j = 0; j < matches.length; j++) {
      const m = matches[j],
        key = m[1].toLowerCase().replace(/\s/g, "");
      const value = body
        .slice(m.index + m[0].length, matches[j + 1]?.index ?? body.length)
        .trim()
        .replace(/,+\s*$/, "");
      if (!value || Object.hasOwn(params, key)) fail("invalidP3d");
      params[key] = value;
    }
    groups[name] = params;
  }
  return groups;
}
export function formatNamelists(groups) {
  return (
    Object.entries(groups)
      .map(
        ([name, params]) =>
          `&${name}\n${Object.entries(params)
            .map(([k, v]) => `    ${k} = ${v},`)
            .join("\n")}\n/`,
      )
      .join("\n\n") + "\n"
  );
}
const fortranNumber = (n) => /[.eE]/.test(String(n)) ? String(n) : `${n}.0`;
const quoteFortran = (s) => `'${s.replace(/'/g, "''")}'`;
export function p3dGroups(raw) {
  const s = validateScene(raw),
    d = s.domain,
    g = gridInfo(s),
    r = s.run;
  const a = {
    nx: String(g.nx - 1),
    ny: String(g.ny - 1),
    nz: String(d.nz),
    dx: fortranNumber(d.dx),
    dy: fortranNumber(d.dy),
    dz: fortranNumber(d.dz),
    topography: "'read_from_file'",
    initializing_actions: "'cyclic_fills'",
    neutral: r.neutral ? ".T." : ".F.",
    passive_scalar: ".T.",
    surface_scalarflux: "0.0",
    omega: fortranNumber(r.omega),
    roughness_length: fortranNumber(r.roughness_length),
    bc_uv_t: quoteFortran(r.bc_uv_t),
    bc_uv_b: quoteFortran(r.bc_uv_b),
    bc_s_t: "'neumann'",
    bc_s_b: "'neumann'",
    bc_lr: quoteFortran(r.bc_lr),
    bc_ns: quoteFortran(r.bc_ns),
    psolver: quoteFortran(r.psolver),
    mg_cycles: String(r.mg_cycles),
  };
  const groups = { initialization_parameters: a };
  if (r.surface_mode === "energy") {
    Object.assign(a, {
      neutral: ".F.",
      humidity: ".T.",
      pt_surface: fortranNumber(r.pt_surface),
      q_surface: fortranNumber(r.q_surface),
      bc_pt_b: "'dirichlet'",
      bc_q_b: "'dirichlet'",
      allow_roughness_limitation: ".T.",
      latitude: fortranNumber(d.origin_lat),
      longitude: fortranNumber(d.origin_lon),
      origin_date_time: quoteFortran(d.origin_time),
    });
    groups.land_surface_parameters = {
      surface_type: "'read_from_file'",
      soil_temperature: `8*${fortranNumber(r.soil_temperature)}`,
      soil_moisture: `8*${fortranNumber(r.soil_moisture)}`,
    };
    if (s.objects.some(isSolid)) groups.urban_surface_parameters = {};
    groups.radiation_parameters = {
      radiation_scheme: "'clear-sky'",
      albedo: "0.2",
    };
  } else {
    a.flux_input_mode = "'kinematic'";
    if (!r.neutral) {
      a.surface_heatflux = fortranNumber(r.surface_heatflux);
      for (let i = 0; i < 6; i++)
        a[`wall_heatflux(${i})`] = fortranNumber(r[`wall_heatflux_${i}`]);
      Object.assign(a, {
        pt_surface: fortranNumber(r.pt_surface),
        bc_pt_b: "'neumann'",
      });
    }
  }
  if (r.inflow)
    groups.turbulent_inflow_parameters = {
      recycling_width: fortranNumber(r.recycling_width),
      inflow_damping_height: fortranNumber(r.inflow_damping_height),
    };
  const canopy = s.objects.some((o) => o.type === "tree" || o.type === "hedge");
  groups.runtime_parameters = {
    end_time: fortranNumber(r.end_time),
    data_output_2d_on_each_pe: ".FALSE.",
    dt_run_control: fortranNumber(r.dt_run_control),
    dt_dots: fortranNumber(r.dt_dots),
    do3d_at_begin: ".F.",
    dt_data_output: fortranNumber(r.dt_data_output),
    data_output: [
      "'u'",
      "'v'",
      "'w'",
      "'uw_product'",
      ...(s.chemistry.enabled ? s.chemistry.selectedSpecies.map((species) => quoteFortran("kc_" + species)) : ["'s'"]),
      ...(canopy ? ["'pcm_lad'"] : []),
      ...(s.chemistry.enabled ? chemistryPhotolysisOutputs(s.chemistry).map(quoteFortran) : ["'ws_product'"]),
    ].join(", "),
  };
  if (canopy)
    groups.plant_canopy_parameters = {
      canopy_mode: "'read_from_file'",
      canopy_drag_coeff: fortranNumber(r.canopy_drag_coeff),
      cthf: fortranNumber(r.cthf),
    };
  if (s.chemistry.enabled) {
    a.passive_scalar = ".F.";
    delete a.surface_scalarflux;
    delete a.bc_s_b;
    delete a.bc_s_t;
    Object.assign(a, {
      latitude: fortranNumber(d.origin_lat),
      longitude: fortranNumber(d.origin_lon),
      origin_date_time: quoteFortran(chemistryOriginTime(d.origin_time)),
    });
    groups.chemistry_parameters = chemistryParameters(s.chemistry, hasChemistryEmissions(s));
  }
  return groups;
}
export function exportP3d(raw) {
  const s = validateScene(raw),
    groups = p3dGroups(s),
    extra = parseNamelists(s.p3dExtra);
  for (const [name, params] of Object.entries(extra)) {
    if (name === "chemistry_parameters") fail("chemistryManagedConflict");
    if (
      s.run.surface_mode === "default" &&
      [
        "land_surface_parameters",
        "urban_surface_parameters",
        "radiation_parameters",
      ].includes(name)
    )
      fail("surfaceExtraConflict");
    if (
      s.run.surface_mode === "energy" &&
      name === "initialization_parameters" &&
      Object.keys(params).some((k) =>
        /^(wall_heatflux|surface_heatflux)/.test(k),
      )
    )
      fail("heatModeConflict");
    if (
      (name === "plant_canopy_parameters" && !groups[name]) ||
      (name === "turbulent_inflow_parameters" && !groups[name])
    )
      continue;
    groups[name] = { ...params, ...groups[name] };
  }
  const modeNote = s.chemistry.enabled
    ? `! PALM 25.04 ${s.chemistry.mechanism}: the full mechanism is retained; selected species control outputs only.\n! Gas initial values: ppm (UI: ppb); particles: kg m-3 (UI: microgram m-3).\n! Passive scalar s is disabled. Chemical fluxes use the separate _emis_generic driver, when present.\n${s.chemistry.photolysisScheme === "custom_constant" ? `! Block4Palm-custom-photolysis: ${s.chemistry.mechanism}\n! Requires the matching exported chem_photolysis_mod.f90 and original project JSON.\n` : ""}`
    : `! Scalar s represents ${s.species}; passive transport only.\n! Ground flux is explicit in static:ssws; background surface_scalarflux = 0.`;
  return `! ©Han Jiao\n! Block4Palm ${APP_VERSION} | ${s.caseName}\n${modeNote}\n! Grid and managed parameters below are synchronized with the scene.\n! Review inflow, forcing, output availability and PALM version before running.\n\n${formatNamelists(groups)}`;
}
export function importP3d(raw, text) {
  const s = clone(raw),
    groups = parseNamelists(text),
    a = groups.initialization_parameters;
  if (!a) fail("invalidP3d");
  const number = (v) => {
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eEdD][+-]?\d+)?$/.test(v.trim()))
      fail("invalidP3d");
    return Number(v.replace(/[dD]/, "e"));
  };
  const string = (v) => {
    const m = v.match(/^(['"])(.*)\1$/s);
    if (!m) fail("invalidP3d");
    return m[2].replace(/''/g, "'");
  };
  const bool = (v) => {
    if (!/^\.(t|true|f|false)\.$/i.test(v)) fail("invalidP3d");
    return /^\.(t|true)\.$/i.test(v);
  };
  const strings = (value) => {
    const parts = value.match(/'(?:[^']|'')*'|"(?:[^"]|"")*"/g) || [];
    if (!parts.length || value.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"/g, "")
      .replace(/[\s,]/g, "")) fail("invalidP3d");
    return parts.map(string);
  };
  const chemistry = groups.chemistry_parameters;
  if (chemistry) {
    const reference = chemistryParameters({ enabled: true }, true);
    if (Object.keys(chemistry).some((key) => !Object.hasOwn(reference, key)))
      fail("chemistryImportUnsupported");
    if (!chemistry.chem_mechanism) fail("chemistryMechanismUnsupported");
    const mechanism = getMechanism(string(chemistry.chem_mechanism));
    if (!mechanism.available) fail("chemistryMechanismUnavailable", mechanism.id);
    const variables = mechanismSpecies(mechanism.id);
    const variableNames = variables.map((entry) => entry.name);
    for (const key of ["call_chem_at_all_substeps", "photolysis_shading", "emissions_anthropogenic",
      "emis_biogenic", "deposition_dry", "chem_wet_deposition", "chem_isorropia"])
      if (chemistry[key] !== undefined && bool(chemistry[key])) fail("chemistryImportUnsupported", key);
    for (const key of ["bc_cs_b", "bc_cs_t"])
      if (chemistry[key] === undefined || string(chemistry[key]) !== "neumann")
        fail("chemistryImportUnsupported", key);
    if (chemistry.photolysis_scheme === undefined || string(chemistry.photolysis_scheme) !== "constant")
      fail("chemistryPhotolysisUnsupported");
    for (const [key, expected] of [["icntrl(3)", 1], ["icntrl(4)", 500], ["rcntrl(3)", 0.1]])
      if (chemistry[key] === undefined || number(chemistry[key]) !== expected)
        fail("chemistryImportUnsupported", key);
    if (!chemistry.cs_name || !chemistry.cs_surface) fail("chemistryImportUnsupported");
    const names = strings(chemistry.cs_name), concentrations = chemistry.cs_surface.split(",").map(number);
    if (names.length !== concentrations.length || new Set(names).size !== names.length ||
        names.some((name) => !variableNames.includes(name)))
      fail("chemistrySpeciesInvalid");
    const initialPpb = Object.fromEntries(gasSpecies(mechanism.id).map((name) => [name, 0]));
    const initialMassUgM3 = Object.fromEntries(massSpecies(mechanism.id).map((name) => [name, 0]));
    names.forEach((name, index) => {
      if (Object.hasOwn(initialMassUgM3, name)) initialMassUgM3[name] = concentrations[index] * 1e9;
      else initialPpb[name] = concentrations[index] * 1000;
    });
    if (chemistry.surface_csflux !== undefined &&
        chemistry.surface_csflux.split(",").map(number).some((value) => value !== 0))
      fail("chemistryImportUnsupported", "surface_csflux");
    if (chemistry.surface_csflux_name !== undefined &&
        strings(chemistry.surface_csflux_name).some((name) => !variableNames.includes(name)))
      fail("chemistrySpeciesInvalid");
    const outputNames = groups.runtime_parameters?.data_output
      ? strings(groups.runtime_parameters.data_output) : variableNames.map((name) => "kc_" + name);
    const photolysisOutputs = chemistryPhotolysisOutputs(mechanism.id);
    if (outputNames.some((name) => name.startsWith("kc_") &&
        !photolysisOutputs.includes(name) && !variableNames.includes(name.slice(3))))
      fail("chemistrySpeciesInvalid");
    const selectedSpecies = variableNames.filter((name) => outputNames.includes("kc_" + name));
    if (!selectedSpecies.length) fail("chemistrySpeciesInvalid");
    const existing = normalizeChemistry(s.chemistry);
    const marker = text.match(/^\s*!\s*Block4Palm-custom-photolysis:\s*([a-zA-Z0-9_]+)\s*$/m);
    const needsCustom = mechanism.defaultPhotolysis === "custom_constant" || !!marker;
    let photolysisScheme = "constant", photolysisRates = {};
    if (needsCustom) {
      if ((marker && marker[1] !== mechanism.id) || existing.mechanism !== mechanism.id ||
          existing.photolysisScheme !== "custom_constant")
        fail("chemistryPhotolysisSourceRequired", mechanism.id);
      try { photolysisRates = validatePhotolysisRates({ ...existing, enabled: true }); }
      catch (error) { fail("chemistryPhotolysisSourceRequired", error.message); }
      photolysisScheme = "custom_constant";
    }
    s.chemistry = normalizeChemistry({ enabled: true, mechanism: mechanism.id, selectedSpecies, initialPpb,
      initialMassUgM3, photolysisScheme, photolysisRates,
      gasphaseOn: chemistry.chem_gasphase_on === undefined || bool(chemistry.chem_gasphase_on) });
    if (a.passive_scalar !== undefined && bool(a.passive_scalar)) fail("chemistryImportUnsupported", "passive_scalar");
    const generic = chemistry.emis_generic !== undefined && bool(chemistry.emis_generic);
    if (generic && !hasChemistryEmissions(s)) fail("chemistryDriverRequired");
    if (!generic && hasChemistryEmissions(s)) fail("chemistryEmissionConflict");
  } else {
    s.chemistry = normalizeChemistry({ ...normalizeChemistry(s.chemistry), enabled: false });
  }
  for (const k of ["dx", "dy", "dz", "nz"])
    if (a[k] !== undefined) s.domain[k] = number(a[k]);
  if (a.nx !== undefined) s.domain.lx = (number(a.nx) + 1) * s.domain.dx;
  if (a.ny !== undefined) s.domain.ly = (number(a.ny) + 1) * s.domain.dy;
  if (a.latitude !== undefined) s.domain.origin_lat = number(a.latitude);
  if (a.longitude !== undefined) s.domain.origin_lon = number(a.longitude);
  if (a.origin_date_time !== undefined)
    s.domain.origin_time = string(a.origin_date_time);
  s.run = { ...s.run };
  if (
    a.flux_input_mode &&
    string(a.flux_input_mode) === "dynamic" &&
    !groups.land_surface_parameters &&
    !groups.urban_surface_parameters
  )
    fail("heatUnitsUnsupported");
  s.run.surface_mode =
    groups.land_surface_parameters || groups.urban_surface_parameters
      ? "energy"
      : "default";
  if (s.run.surface_mode === "energy") {
    s.run.neutral = false;
  }
  // Omitted prescribed fluxes are zero in the imported file. Keeping values
  // from a previous scene makes neutral or energy-balance imports invalid.
  s.run.surface_heatflux = 0;
  for (let i = 0; i < 6; i++) s.run[`wall_heatflux_${i}`] = 0;
  for (let i = 0; i < 6; i++)
    if (a[`wall_heatflux(${i})`] !== undefined)
      s.run[`wall_heatflux_${i}`] = number(a[`wall_heatflux(${i})`]);
  if (a.wall_heatflux !== undefined) {
    const values = a.wall_heatflux.split(",").map(number);
    if (values.length !== 6) fail("invalidP3d");
    values.forEach((v, i) => (s.run[`wall_heatflux_${i}`] = v));
    delete a.wall_heatflux;
  }
  for (const k of ["soil_temperature", "soil_moisture"])
    if (groups.land_surface_parameters?.[k] !== undefined) {
      const value = groups.land_surface_parameters[k];
      const repeat = value.match(/^8\s*\*\s*(.+)$/);
      const values = repeat
        ? Array(8).fill(number(repeat[1]))
        : value.split(",").map(number);
      if (values.length !== 8 || values.some((v) => v !== values[0]))
        fail("soilProfileUnsupported");
      s.run[k] = values[0];
    }
  const runKeys = {
    initialization_parameters: [
      "neutral",
      "omega",
      "roughness_length",
      "bc_uv_t",
      "bc_uv_b",
      "bc_lr",
      "bc_ns",
      "psolver",
      "mg_cycles",
      "surface_heatflux",
      "pt_surface",
      "q_surface",
    ],
    runtime_parameters: [
      "end_time",
      "dt_data_output",
      "dt_run_control",
      "dt_dots",
    ],
    turbulent_inflow_parameters: ["recycling_width", "inflow_damping_height"],
    plant_canopy_parameters: ["canopy_drag_coeff", "cthf"],
  };
  for (const [name, params] of Object.entries(groups))
    for (const [k, v] of Object.entries(params)) {
      if (runKeys[name]?.includes(k))
        s.run[k] =
          typeof s.run[k] === "number"
            ? number(v)
            : typeof s.run[k] === "boolean"
              ? bool(v)
              : string(v);
    }
  s.run.inflow = !!groups.turbulent_inflow_parameters;
  // Keep non-managed fields and namelists through import/export. Managed fields always come from UI.
  const managed = p3dGroups(validateScene(s));
  const extra = {};
  for (const [name, params] of Object.entries(groups)) {
    if (name === "chemistry_parameters") continue;
    const keep = Object.fromEntries(
      Object.entries(params).filter(
        ([k]) => !Object.hasOwn(managed[name] || {}, k),
      ),
    );
    if (Object.keys(keep).length) extra[name] = keep;
  }
  s.p3dExtra = formatNamelists(extra);
  return validateScene(s);
}
