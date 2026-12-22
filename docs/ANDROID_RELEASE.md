# Android Signing Key & Developer Verification (2026–2027)

## 1. Generating & Backing Up Your Release Signing Key

Generate a dedicated PKCS12 keystore locally (never commit this file to git):

```bash
keytool -genkeypair -v \
  -keystore twenty9-release.keystore \
  -storetype PKCS12 \
  -alias twenty9 \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

### Adding to GitHub Actions Secrets
Encode the keystore to Base64 and store these 4 secrets in your repository (**Settings → Secrets and variables → Actions**):

```bash
base64 -w 0 twenty9-release.keystore
```

- `ANDROID_KEYSTORE_BASE64`: the Base64 output above
- `ANDROID_KEYSTORE_PASSWORD`: your keystore password
- `ANDROID_KEY_ALIAS`: `twenty9`
- `ANDROID_KEY_PASSWORD`: your key password

### Backing Up the Signing Key
- Store `twenty9-release.keystore` and its passwords in **two separate offline/encrypted locations** (e.g., an encrypted password manager + an offline USB drive).
- If you lose the signing key, existing Android users will have to uninstall and reinstall to update the app (losing their local player ID unless they exported their profile JSON).

---

## 2. Current Android Developer Verification Requirements (2026–2027)

Google's **Android Developer Verification** policy links APKs installed on certified Android devices to a registered developer identity:

- **Live since September 30, 2026** in initial rollout regions (Brazil, Indonesia, Singapore, Thailand).
- **Expanding globally in 2027** to all certified Android devices, including direct sideloaded APKs from GitHub Releases.

### Your Options for Sharing the APK
1. **Free Limited Distribution Account ($0, no government ID required):**
   - Available in the Android Developer Console for hobbyists, friends, and family.
   - Register your package name (`io.github.twenty9.app`) and your signing key's SHA-256 fingerprint (`keytool -list -v -keystore twenty9-release.keystore`).
   - Allows seamless installation on a limited pool of authorized devices (~20–50 devices) without Google Play.
2. **Standard Android Developer Account ($25 one-time fee + ID verification):**
   - Required if you want unlimited public sideloading on certified devices without users needing the Advanced Flow.
3. **Unregistered APK ("Advanced Flow" / ADB):**
   - On certified devices where verification is enforced, unregistered APKs are blocked by default. Users can still install them via Google's one-time **Advanced Flow** (acknowledging security warnings in system settings) or via `adb install`.
- **Zero-friction fallback:** Anyone can always play immediately via the **GitHub Pages PWA** (installable to home screen, works offline) with no APK verification needed.
