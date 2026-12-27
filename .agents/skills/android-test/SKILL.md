---
name: android-test
description: >-
  Build the web bundle, sync Capacitor Android, compile debug APK, install onto a USB-connected
  Android phone via adb (handling release/debug signature mismatches), and launch the app.
  Use whenever the user asks to install or test on their connected phone.
---

# Local Android Device Test Playbook

Run from repo root in a single chained shell command:

```bash
npm run typecheck && npm run test:ci && npm run build && (
  cd apps/web && npx cap sync android && cd android && ./gradlew assembleDebug &&
  (adb install -r app/build/outputs/apk/debug/app-debug.apk || (
    adb uninstall io.github.mehad605.twenty9 && adb install app/build/outputs/apk/debug/app-debug.apk
  )) &&
  adb shell am start -n io.github.mehad605.twenty9/.MainActivity
)
```

## Notes
- Always keep the default workspace on `local` for single-feature Android work so Gradle stays warm (~2–12s builds).
- If the user previously had a signed GitHub/Obtainium release installed, the automatic `adb uninstall` fallback cleanly swaps signatures to the debug build. Remind them to uninstall the debug app once before installing the next signed release APK.
- If verifying stale WebView cache fixes, run `adb shell pm clear io.github.mehad605.twenty9` before launching.
