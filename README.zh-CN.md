# Block4Palm

[English](README.md)

用积木方式搭建城市三维场景，生成 PALM 模型输入文件。

[下载 Windows 版](https://github.com/RyoJiao/Block4Palm/releases/latest) · [全部版本](https://github.com/RyoJiao/Block4Palm/releases)

Block4Palm 用于城市微气象和污染物输运研究的前处理。可以绘制建筑、架空结构、植物冠层、地表和地面源，查看三向网格剖面，配置运行参数，再导出静态驱动、P3D 和 Python 生成程序。1.4 版增加多机制化学配置，可按机制设置气体、被动颗粒、初值、源通量和输出，并附上匹配的化学代码。界面支持中文、英语、日语、德语、西班牙语和法语。

![Block4Palm Windows 界面](docs/screenshots/editor.png)

上图为 1.4.0 登录后的空白场景。

## 使用 Windows 版

完整解压 `Block4Palm-1.4.0-Windows-x64.zip`，双击 `Block4Palm.exe`。请保留旁边的文件和 `resources` 文件夹。编辑和导出不需要另外安装 Node.js、Python 或 PALM。

本次 Windows 包提供 `kyoto` 本地账号，密码由发布者另行提供。账号和草稿保存在本机。登录后从空白场景开始，不会自动载入示例；需要时可打开自己的 JSON，或手动恢复草稿。

浏览器预览与 Windows 版分开。预览无需登录，编辑和恢复草稿只保留在当前页面内存中，刷新或关闭页面会清空；点击保存可主动下载 JSON，整套算例则下载为 ZIP。

开始使用：

1. 从“场景展厅”载入示例，或新建空白场景并设置网格。
2. 绘制对象，调整位置、底部高程、顶部高度和物理参数。
3. 查看 XY、XZ、YZ 网格剖面，检查建筑、LAD 和源的占用情况。
4. 打开“化学设置”，选择机制，分别填写气体和颗粒的初值、源通量。CBM4 还需要明确填写全部 9 个光解率。
5. 点击“导出”，检查提示后选择“导出整套算例”。

完整导出包含工程 JSON、`_static`、`_p3d`、Python 程序、检查报告、说明和 SHA-256 清单。化学模式另附所选机制的完整定义、匹配的 Fortran 模块和第三方许可；有非零化学源时附 `_emis_generic` 驱动。自定义光解还附 `chem_photolysis_mod.f90`，需要与化学模块一起编译。

## 化学机制

官方 PALM 25.04 目录中的 **12 套机制原始文件均已保留**，当前接入 **8 套可配置机制**：

| 机制 | 当前用途 |
| --- | --- |
| `phstat` / `phstatp` | NO–NO₂–O₃ 反应；phstatp 另含被动 PM10 |
| `simple` / `simplep` | 简化光化学；simplep 另含被动 PM10 |
| `smog` | 光化学烟雾，包括 CO 和简化有机物分量 |
| `cbm4` | 碳键化学机制，包括 CO 和多种 VOC 分量；要求完整自定义光解率 |
| `passive` / `passive1` | PM10、PM25 或单独 PM10 的被动输运 |

`empol1.0`、`salsa+phstat`、`salsa+simple`、`salsagas` 也列在目录中，但花粉／SALSA 额外模块未接入，因此不能在当前界面中导出完整算例。颗粒分量采用质量单位，当前不代表已经实现颗粒复杂化学或 SALSA 气溶胶过程。

勾选物种只决定输出，不删除机制中其他反应物。气体初值为 **ppb**，源通量为 **µmol m⁻² s⁻¹**；PM 初值为 **µg m⁻³**，源通量为 **µg m⁻² s⁻¹**。两类参数分别保存和换算。

详细方法见 [化学模式说明](docs/CHEMISTRY.md)和[操作说明](docs/USER_GUIDE.md)，本次变化见 [更新记录](CHANGELOG.md)，检查范围见 [验证记录](docs/VALIDATION.md)。

## 从源码运行

需要 Node.js 24 和 npm。Windows x64 是桌面程序的目标平台。

```bash
npm ci
npm test
npm start
```

`npm test` 会先构建界面，再运行自动化检查。源文件位于 `src/`，生成文件位于 `ui/`。账号、草稿和生成的运行包不进入 Git 仓库。

```bash
npm run examples
npm run test:python
npm run test:native
```

Python 比对检查需要安装 `tests/python-requirements.txt` 中的依赖；原生检查需要可启动窗口的桌面会话。如需自行构建 Windows 包，可在 Windows 环境运行 `npm run package:win`，产物位于 `release/`。GitHub Actions 会运行自动化检查、Python 比对并生成 Windows 构建附件；供用户下载的 ZIP 放在 GitHub Release 中。

## 模型范围

- 当前输入面向 PALM 25.04 的对应字段，目标程序必须编译与工程匹配的机制。仅改变 P3D 中的名称不会更换已编译的化学代码。
- 被动标量模式使用一个标量，物种名称作为标签。化学模式按所选机制保存完整反应体系，固定物种由机制代码处理。
- 普通机制默认使用 PALM 原有的 constant 光解。CBM4 使用明确填写的实际 J 值及生成的自定义常量光解代码；它不随太阳位置或建筑阴影自动变化。
- 支持规则网格、建筑体素和 LAD 冠层。`base` 是底部高程，`h` 是顶部高程；`k=0` 是边界样本，没有实体厚度。
- 建筑和冠层不能占用同一体素。当前地表分类和地面源不能放在建筑投影列内，包含架空桥面的投影。
- 当前化学排放是恒定地面源。随时间变化的排放、空中源、沉降、额外花粉／SALSA 模块、地形和 cut-cell 未接入。
- 地表能量平衡、朝向热通量和建筑材料有各自的配置范围。任意单栋建筑的独立壁面加热需要另外编写 PALM 用户代码。
- 软件生成和检查输入，不执行 PALM 求解。本轮已做自动化、独立 Python 输出比对和原生窗口检查，**没有新增 PALM 求解验证**。

## 目录

| 路径 | 内容 |
| --- | --- |
| `src/` | 建模、渲染、物理参数与输出代码 |
| `main.cjs` / `preload.cjs` | Electron 窗口和文件接口 |
| `accounts.cjs` / `recovery.cjs` | 桌面版的本地账号与草稿 |
| `case-files.cjs` | 文件替换保护与整套算例写入 |
| `third_party/palm25.04/` | 官方机制原始文件、目录、来源哈希与许可 |
| `examples/` | 可编辑的示例工程 |
| `tests/` | 自动化检查与回归用例 |
| `scripts/` | 构建、示例生成和 Windows 打包 |

## 作者与许可

© Han Jiao（焦涵）。作者自编前端保留 `UNLICENSED`，尚未指定开源许可证。第三方 PALM/KPP 文件及其光解代码派生文件适用附带的 GPL 许可，保留原作者署名；详见 [第三方说明](THIRD_PARTY_NOTICES.md)。桌面运行时还包含 Electron 与 Chromium 各自的许可和声明。

PALM 字段参考：[PALM static driver 文档](https://docs.palm-model.com/25.04/Reference/LES_Model/IO-Files/Drivers/static/)。

## English

Block4Palm edits urban geometry and generates PALM inputs. Extract the complete `Block4Palm-1.4.0-Windows-x64.zip` and run `Block4Palm.exe`. The Windows package provides the local account `kyoto`; its password is supplied separately by the publisher. Login opens an empty scene. Existing JSON projects and recovery drafts can be loaded explicitly. The separate browser preview uses temporary page memory and requires no account.

The source catalog retains all 12 PALM 25.04 mechanisms. Eight are configurable: cbm4, passive, passive1, phstat, phstatp, simple, simplep and smog. Four pollen/SALSA definitions remain unavailable because their additional modules are not integrated. Gas inputs use ppb and µmol m⁻² s⁻¹; PM inputs use µg m⁻³ and µg m⁻² s⁻¹. CBM4 requires all nine actual J values and exports a modified constant-photolysis module for compilation with the matching chemical source. Output selection does not remove reacting species.

Use Node.js 24, then `npm ci`, `npm test` and `npm start` for desktop development. The application does not execute PALM, and this release has no new solver validation. The frontend is UNLICENSED; third-party sources and generated derivatives retain their applicable GPL terms.
