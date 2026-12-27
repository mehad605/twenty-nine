---
name: release
description: >-
  End-to-end SemVer release playbook for Twenty-Nine (29) Web PWA & signed Android APK.
  Use whenever the user asks to release, bump version, tag, or publish a new version.
---

# Twenty-Nine (29) Release Playbook

Follow these exact steps for every release. **Never overwrite or re-tag an already-published `vX.Y.Z` tag** — always bump the patch/minor/major version so Obtainium (`versionCode`) and `SHA256SUMS.txt` stay valid.

## 1. Determine Next SemVer (`X.Y.Z`)
Check the latest tag:
```bash
git tag --sort=-v:refname | head -n 5
```
Bump `PATCH` for bug fixes/polish, `MINOR` for new features.

## 2. Sync Versions & Update `CHANGELOG.md`
1. Update `"version": "X.Y.Z"` in both:
   - `package.json`
   - `apps/web/package.json`
2. Add a new top section to `CHANGELOG.md`:
   ```markdown
   ## [X.Y.Z] - YYYY-MM-DD

   ### Added
   - ...

   ### Improved & Fixed
   - ...
   ```
   *(GitHub Actions automatically extracts this exact section to populate the GitHub Release body — no manual `gh release edit` needed.)*

## 3. Run Full Verification Gate
From repo root:
```bash
npm run typecheck && npm run test:ci && npm run build && (cd apps/web && npx cap sync android)
```
If `packages/engine` was modified, also run `npm run soak`.

## 4. Commit, Push `main`, and Push Annotated Tag
```bash
git add -A
git commit -m "vX.Y.Z: <concise summary>"
git push origin main
git tag -a vX.Y.Z -m "Release vX.Y.Z"
git push origin vX.Y.Z
```

## 5. Verify GitHub Actions & Published Release
Wait ~2.5 minutes (using the `schedule` tool, never shell `sleep`), then verify:
```bash
gh run list --limit 6 && gh release view vX.Y.Z --json url,name,assets --jq '{url, name, assets: [.assets[].name]}'
```
Confirm:
- `CI`, `Deploy Web PWA`, and `Build & Release Signed Android APK` are all green (`✓`).
- Assets include `twenty-nine-vX.Y.Z.apk` and `SHA256SUMS.txt`.
- Report the GitHub Release URL and Web PWA URL (`https://mehad605.github.io/twenty-nine/`).
