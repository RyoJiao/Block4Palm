# Sharing and maintaining the GitHub project

- Source repository: [RyoJiao/Block4Palm](https://github.com/RyoJiao/Block4Palm).
- Entry point for published Windows downloads: [GitHub Releases](https://github.com/RyoJiao/Block4Palm/releases/latest).
- Verified Windows/Linux CI run: [46218489854](https://github.com/RyoJiao/Block4Palm/actions/runs/46218489854), for commit `cdad3b8`.

Share the repository link for an overview, documentation, source code, and access to the download page. Share the Releases link when someone only needs the Windows application.

## Using a Windows download

1. Open the Releases page and choose the Windows x64 ZIP attached to the required version.
2. Extract the complete archive.
3. Run `Block4Palm.exe` from the extracted folder. Keep the adjacent files and `resources` directory together.
4. Check the accompanying SHA-256 file when verifying a downloaded archive.

Editing and direct input export in the portable application do not require a separate Node.js, Python, or PALM installation. Running exported Python generators and performing a PALM simulation require their own environments.

## Maintaining the source repository

Work in a clone of the existing repository:

```bash
git clone https://github.com/RyoJiao/Block4Palm.git
cd Block4Palm
npm ci
npm test
```

Before pushing changes, inspect `git status --short` and `git remote -v`. Commit source files, documentation, and editable example JSON files. Keep local account stores, recovery drafts, credentials, `node_modules`, and generated Windows executables out of Git; the repository includes ignore rules for these files.

Keep mechanism definitions, their matching Fortran modules, source manifests, and license notices together. Review [the third-party notices](../THIRD_PARTY_NOTICES.md) when changing bundled PALM/KPP assets. The frontend's `UNLICENSED` designation does not replace the third-party GPL terms.

## Publishing the Windows package

Use a GitHub Release for the public Windows download. CI artifacts remain available from their workflow run as build outputs.

For version 1.4.0:

1. Verify the intended application commit and run the required local checks.
2. Open the repository's Releases section and prepare a release tagged `v1.4.0` against the intended commit.
3. Attach the complete Windows x64 ZIP, the source archive if provided, and a SHA-256 checksum file.
4. Add an English description of the changes, usage instructions, validation scope, and remaining limitations.
5. Publish the release and verify that its attachments can be downloaded from the public page.

After publication, the [latest-release link](https://github.com/RyoJiao/Block4Palm/releases/latest) provides the GitHub download entry point. The repository README should point readers there. Check that the release description and attachments match the version being shared; a green workflow alone does not record a Release upload.

The software generates PALM inputs. Release notes should preserve the distinction between application checks and actual PALM solver validation.
