import { validateScene, exportStatic } from "./core.mjs";
import { exportP3d } from "./p3d.mjs";
import { exportPython } from "./python-export.mjs";
import { APP_VERSION } from "./version.mjs";
import { MECHANISM_ASSETS, CHEMISTRY_COMMON_ASSETS } from "./chemistry-assets.mjs";
import { exportChemistryEmissions, chemistryEmissionPython } from "./chem-emissions.mjs";
import { customPhotolysisSource } from "./chem-photolysis.mjs";

// Synchronous generation keeps all files tied to one validated scene snapshot.
export function createCaseExport(raw) {
  const snapshot = validateScene(raw);
  const nc = exportStatic(snapshot);
  const name = snapshot.caseName;
  const emissions = exportChemistryEmissions(snapshot);
  const photolysisSource = customPhotolysisSource(snapshot.chemistry);
  const report = {
    app: `Block4Palm ${APP_VERSION}`,
    case: name,
    scene_schema: snapshot.version,
    domain: snapshot.domain,
    species: snapshot.species,
    chemistry: snapshot.chemistry,
    chemical_emission_cells: emissions?.sourceCells || 0,
    chemical_source_input_units: { gas: "micromol m-2 s-1", particle: "microgram m-2 s-1" },
    grid: { x: nc.nx, y: nc.ny, z: nc.nz, zlad: nc.nzlad },
    variables: nc.variables.map((variable) => ({
      name: variable.name, dimensions: variable.dims,
    })),
    warnings: nc.warnings,
    palm_run_verified: false,
    scope: "Input validation only. Review warnings and test with your target PALM version.",
  };
  const files = [
    { name: `${name}.json`, type: "application/json", data: JSON.stringify(snapshot, null, 2) },
    { name: `${name}_static`, type: "application/x-netcdf", data: nc.bytes },
    { name: `${name}_p3d`, type: "text/x-fortran", data: exportP3d(snapshot) },
    { name: `create_${name}.py`, type: "text/x-python", data: exportPython(snapshot) },
    { name: `${name}_report.json`, type: "application/json", data: JSON.stringify(report, null, 2) },
    { name: "README.txt", type: "text/plain", data: [
      `Block4Palm ${APP_VERSION} / ${name}`,
      "",
      "本目录包含同一场景生成的工程、PALM 输入和检查报告。",
      "The project, PALM inputs and report describe the same scene snapshot.",
      `${name}.json: 在 Block4Palm 中重新打开 / editable project.`,
      `${name}_static: NetCDF classic 静态驱动 / static driver.`,
      `${name}_p3d: Fortran namelist.`,
      `create_${name}.py: 可修改的 Python 生成程序 / editable generator.`,
      "Python dependencies: numpy and scipy (or netCDF4).",
      "manifest.json: 文件大小及 SHA-256 / file sizes and SHA-256 hashes.",
      ...(snapshot.chemistry.enabled ? [
        "",
        `化学机制：${snapshot.chemistry.mechanism}。气体初值ppb换算ppm；颗粒初值µg/m3换算kg/m3。`,
        "目标输出物种可选择；完整机制仍保留相互反应物种。固定物种由机制处理。",
        "chem_gasphase_mod.f90: 匹配机制的原始PALM25.04代码，按目标PALM用户源码流程编译。",
        `不能仅修改P3D中的机制名称；运行前确认编译的机制为${snapshot.chemistry.mechanism}。`,
        "KPP机制定义和第三方许可一并附带；本软件未附带完整KPP编译器。",
        ...(photolysisSource ? [
          "chem_photolysis_mod.f90: 按本工程明确填写的实际J(s^-1)生成；须与化学模块一起编译。",
          "自定义常量光解直接使用所填J，不乘stock cosz。不代表实测或自动昼夜变化。",
        ] : ["constant光解沿用PALM25.04固定设置，不是根据当前太阳位置计算的实测光解率。"]),
        ...(emissions ? [
          `${name}_emis_generic: 化学源线的LOD2排放驱动，和P3D/static一同放入案例INPUT。`,
          `create_${name}_emissions.py: 可重新生成相同排放驱动，需要numpy和scipy。`,
          "气体源µmol m-2 s-1换算mol m-3 s-1；颗粒源µg m-2 s-1换算kg m-3 s-1。时间保持常量。",
        ] : ["本案例没有非零化学排放；只配置化学初始浓度与反应。"]),
      ] : []),
      "",
      "导出成功只代表输入生成完成。请核对报告中的提示，并在目标 PALM 版本上测试。",
      "Input generation does not verify a PALM solver run. Review the report before simulation.",
      "",
    ].join("\r\n") },
  ];
  if (snapshot.chemistry.enabled) files.push(...[
    ...MECHANISM_ASSETS[snapshot.chemistry.mechanism], ...CHEMISTRY_COMMON_ASSETS,
  ].map((file) => ({ ...file })));
  if (photolysisSource) files.push({ name: "chem_photolysis_mod.f90", type: "text/x-fortran", data: photolysisSource });
  if (emissions) files.push(
    { name: `${name}_emis_generic`, type: "application/x-netcdf", data: emissions.bytes },
    { name: `create_${name}_emissions.py`, type: "text/x-python", data: chemistryEmissionPython(snapshot) },
  );
  return { caseName: name, files };
}
