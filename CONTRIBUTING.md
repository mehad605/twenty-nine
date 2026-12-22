# Contributing to Twenty-Nine (29)

Thanks for helping improve Twenty-Nine (29)!

## Workflow
1. Fork the repository and create a topic branch from `main`.
2. Make focused changes and keep `packages/engine` pure (no DOM, browser, or network dependencies).
3. Run all checks before opening a pull request:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```
4. Never commit keystores (`*.keystore`, `*.jks`), API keys, or TURN credentials.
5. For new themes, keep them strictly data-only (no executable scripts) and record art/font licenses in `LICENSES.md`.
