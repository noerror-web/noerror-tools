# Noerror Tools

A searchable directory of **112 utility ideas** for documents, images, text, code, media, data, safety and everyday maths.

This repository contains descriptions and a directory interface only. The individual utilities are not implemented, and cards do not open working tools.

| Category | Tools |
|---|---|
| Documents | 15 |
| Images | 18 |
| Text | 15 |
| Developer | 18 |
| Media | 10 |
| Data | 12 |
| Safety | 8 |
| Everyday | 16 |

## What's here

| File | Purpose |
|---|---|
| `index.html` | The directory page — search, category filters, responsive layout, light and dark themes; tool data embedded |
| `data/tools.json` | The source of truth (id, name, category, description) |
| `data/tools.csv` | The same list as a flat CSV |
| `scripts/build.py` | Embeds `data/tools.json` into `index.html` |

## Running it

`index.html` is self-contained — open it directly in a browser, no server needed. After editing `data/tools.json`, sync the page:

```bash
python3 scripts/build.py
```

To publish, enable GitHub Pages on this repository (Settings → Pages → Deploy from branch `main`, root).

## Data schema

```json
{
  "id": "merge-pdf",
  "name": "Merge PDF",
  "category": "Documents",
  "description": "Combine several PDFs into one, in the order you choose."
}
```

`id` is the intended URL slug for the tool's page; `category` must match one of the eight categories above.

## Design notes

- One accent colour plus neutrals, all defined as CSS custom properties at the top of `index.html`; dark values follow `prefers-color-scheme`.
- Phone-first layout: single column below 480px, auto-filling grid above it.
- States covered: hover, focus-visible, active and pressed chip states, an empty search result, and a load error with retry.
- Motion is limited to a 150–180ms lift and is disabled under `prefers-reduced-motion`.
