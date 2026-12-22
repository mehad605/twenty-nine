# Creating & Importing Themes

Themes in Twenty-Nine (29) are **100% local and data-only** (JSON manifest + color/font tokens, with zero executable code). Two players at the same table can use completely different themes without anything crossing the network.

## Built-in Themes
1. **Clean Classic** (`clean-classic`) — Emerald felt table, ivory cards (MIT)
2. **Dark on Silver** (`dark-on-silver`) — Brushed silver-slate table, obsidian-edged cards (MIT)
3. **Nordic Vampire** (`nordic-vampire`) — Deep obsidian-crimson velvet table, bone cards with runic backs (MIT)

All themes support the global **4-Color Suits** toggle (Spades black, Hearts red, Diamonds blue, Clubs green) for colorblind-friendly instant readability.

## Theme Manifest Format
```json
{
  "id": "royal-indigo",
  "name": "Royal Indigo",
  "nameBn": "রয়্যাল ইন্ডিগো",
  "version": "1.0.0",
  "author": "Your Name",
  "license": "CC0-1.0",
  "description": "Deep indigo felt with gold accents.",
  "cardBackStyle": "lattice",
  "fontDisplay": "Georgia, serif",
  "fontBody": "system-ui, sans-serif",
  "colors": {
    "tableBg": "#11183b",
    "tableRadial": "#1e2a63",
    "tableBorder": "#4355a6",
    "surface": "#0d132e",
    "surfaceMuted": "#18214d",
    "text": "#f8fafc",
    "textMuted": "#a5b4fc",
    "accent": "#fbbf24",
    "accentText": "#111827",
    "danger": "#ef4444",
    "cardFace": "#fffdf8",
    "cardBorder": "#cbd5e1",
    "cardBackBg": "#1e1b4b",
    "cardBackPattern": "#4338ca",
    "cardBackAccent": "#fbbf24",
    "suitBlack": "#0f172a",
    "suitRed": "#dc2626"
  }
}
```

## Importing a Theme
1. Open the app → **Themes** → **Import Custom Theme JSON**.
2. Paste your JSON manifest and tap **Import Theme**.
3. Any missing or invalid color/field automatically falls back to **Clean Classic** so a broken theme can never break the table.
