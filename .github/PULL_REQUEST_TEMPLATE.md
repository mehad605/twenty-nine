## Summary
<!-- Briefly describe what you changed and why -->

## Before & After Visual Proof (Required for UI, Layout, or Bug Fixes)
<!-- Attach an MP4/GIF video for animations, layout jumps, interactions, or gameplay bugs; or before/after screenshots for static UI fixes. -->
- [ ] Attached Before & After video (MP4/GIF) or screenshots
- [ ] Not applicable (non-visual backend/engine/docs change only)

### Before
<!-- Paste screenshot or video here -->

### After
<!-- Paste screenshot or video here -->

## Contributor Verification Checklist
- [ ] Branched off `main` (not pushing directly to `main`)
- [ ] Followed all rules in [`AGENTS.md`](../AGENTS.md) (Web & Android parity, isolated portrait/landscape CSS, pure `packages/engine`, no committed secrets)
- [ ] `npm run typecheck` passes
- [ ] `npm run test:ci` passes
- [ ] `npm run build` passes
- [ ] *(If touching `packages/engine`)* `npm run soak` passes
- [ ] *(If touching Android/UI)* Tested in both portrait and landscape and ran `cd apps/web && npx cap sync android`
