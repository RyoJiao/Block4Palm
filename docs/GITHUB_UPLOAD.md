# 上传和分享

这份源码已经按 Git 仓库整理。运行包和源码分开放：仓库中放源码、说明和示例 JSON；Windows ZIP 放到 GitHub Release 的附件中。

## 创建仓库

登录自己的 GitHub 账号，新建 `Block4Palm` 仓库。希望任何人拿到链接都能下载时，选择公开仓库。仓库可以先保持为空，避免和本地已有 README 重复。

目前没有指定开源许可证。公开仓库允许别人查看源码，但不等于授予开源许可。决定许可后，再把相应 LICENSE 文件加进仓库，并同步 package.json。

## 上传源码

在这份源码目录中打开终端。把下面的 `YOUR_ACCOUNT` 换成自己的 GitHub 用户名。

```bash
git add .
git commit -m "Prepare Block4Palm 1.4.0"
git branch -M main
git remote add origin https://github.com/YOUR_ACCOUNT/Block4Palm.git
git push -u origin main
```

若文件夹尚未初始化 Git，先运行 `git init -b main`。如果已经存在 origin，先检查 `git remote -v`，不要直接添加第二个或推到不认识的仓库。

上传前可运行 `git status --short` 查看内容。不要提交本机账号、草稿、node_modules 或 Windows EXE；这些路径已加入忽略规则。

## 发布运行包

源码上传后，可在 GitHub 的 Releases 中创建 `v1.4.0` 发布，附上 `Block4Palm-1.4.0-Windows-x64.zip`、校验值文件和更新说明。不要将 Windows 运行包作为普通源码文件提交。首次登录使用分发时提供的账号；密码不放入公开仓库说明。

给别人分享仓库主页即可。README 介绍软件，Releases 提供可以直接打开的 Windows 包；有开发需要的人再下载源码。
