# Security & Privacy Policy

## Threat Model & Honest Boundaries
- **Host Authority:** The host device runs the authoritative rules engine and sends each guest a redacted `PlayerView`. A modified host client could inspect hidden state; this app is built for friends and does not claim to be cheat-proof against a malicious host.
- **P2P IP Exposure:** WebRTC connects peers directly and can expose IP addresses to other participants at the same table.
- **Untrusted Inputs:** All peer wire messages are validated via `parseWireMessage`, and all imported theme JSON files are validated/sanitized via `sanitizeThemeManifest` with safe color/font allowlists and default fallbacks.
- **Zero Client Secrets:** No API keys or TURN credentials are shipped in client bundles.

## Reporting a Vulnerability
Please open a GitHub Security Advisory (or private issue report) on this repository with steps to reproduce.
