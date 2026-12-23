# Contributing to Twenty-Nine (29)

Thanks for wanting to improve Twenty-Nine! Whether you're writing code by hand or using an AI coding assistant (Claude Code, Codex, Cursor, Antigravity, Copilot, etc.), please follow this short workflow so your contribution can be merged smoothly.

## 1. Read the Rules First
- All repository rules, architecture boundaries, UI craft standards, and security rules live in **[`AGENTS.md`](AGENTS.md)**.
- Most AI coding tools read `AGENTS.md` (or its pointers in `CLAUDE.md`, `.cursor/rules/`, `.github/copilot-instructions.md`) automatically. If you're using another AI tool, start your prompt with: *"Read `AGENTS.md` first and follow every rule in it."*

## 2. Local Setup
- **Required:** Node.js `20+` and `npm` → run `npm ci` from the repo root.
- **Run locally:** `npm run dev` (starts the Web PWA at `http://localhost:5173`).
- **Optional (Android builds):** JDK `17+`, Android SDK (`ANDROID_HOME`), and `adb`.
- **Optional (Cloud sync testing):** Copy `apps/web/.env.example` to `apps/web/.env` and follow [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md). Never commit `.env` or any secrets.

## 3. Branch, Test & Open a Pull Request
1. Fork or create a feature branch off `main` (never push directly to `main`).
2. Run the full verification suite before opening your PR:
   ```bash
   npm run typecheck
   npm run test:ci
   npm run build
   ```
   *(If you modified `packages/engine`, also run `npm run soak`.)*
3. Open a Pull Request using the PR template and include **Before & After visual proof**:
   - **Video (MP4/GIF)** for animations, layout jumps, interactions, or gameplay fixes.
   - **Before/After screenshots** when static images clearly show the change.
4. Keep changes focused — do not modify release tags, signing configs, or unrelated files.
