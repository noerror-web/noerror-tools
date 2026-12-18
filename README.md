# Noerror Tools

**112 working utilities** for documents, images, text, code, media, data, safety and everyday maths — all in the browser, with no uploads and no accounts. Every file you open stays on your device.

| Category | Tools | Examples |
|---|---|---|
| Documents | 15 | merge, split, watermark, number pages, PDF→text, images→PDF, Word→PDF |
| Images | 18 | resize, crop, compress, watermark, palette, collage, favicon, meme |
| Text | 15 | word counter, case and slug conversion, diff, Markdown↔HTML |
| Developer | 18 | JSON formatter, JWT decoder, cron explainer, QR, Code 128/EAN-13, hash |
| Media | 10 | video→GIF, GIF maker, audio trim → WAV, video resize/compress, subtitle shift |
| Data | 12 | CSV↔JSON, YAML↔JSON, XML→JSON, xlsx→CSV, dedupe, JSON diff |
| Safety | 8 | password/passphrase generators, strength check, AES-GCM encryption, PINs |
| Everyday | 16 | percentages, unit and base conversion, dates, loans, VAT, BMI, tips |

## What's here

| Path | Purpose |
|---|---|
| `index.html` | The app shell: routing, search, category filters, responsive layout |
| `js/app.js` | Engine: hash router, form builder, download/file helpers, MD5 + SHA-256 fallbacks |
| `js/tools-*.js` | One module per category, registering each tool's fields and `run()` |
| `data/tools.json` | Catalog (id, name, category, description) — the source of truth |
| `data/tools.csv` | The same catalog as CSV |
| `vendor/` | Vendored pdf-lib, pdf.js and qrcode builds (no CDN at runtime) |
| `scripts/build.py` | Verifies every catalog id has an implementation (`npm test` runs it) |

## Running it

Any static server works; there is no build step:

```bash
python3 -m http.server 3000
# open http://127.0.0.1:3000
```

Serve over **https** (or localhost) for the tools that use the Web Crypto API — SHA-1/384/512, and AES encryption. SHA-256 and MD5 have in-page fallbacks.

## Checks

```bash
npm test    # catalog ↔ implementation sync + syntax check of every module
```

## Adding a tool

1. Add `{id, name, category, description}` to `data/tools.json` (and `tools.csv`).
2. Register it in the matching `js/tools-<category>.js`:

```js
NT.TOOL_DEFS.push({
  id: 'my-tool',
  fields: [{key: 'text', label: 'Text', type: 'textarea'}],
  run(v, out) { out.innerHTML = NT.kv([['Length', v.text.length]]); }
});
```

`id` must match the catalog. Fields support `text, number, textarea, select, checkbox, file (multiple), color, date`. Helpers: `NT.esc`, `NT.download`, `NT.readFile`, `NT.readText`, `NT.parseCSV`, `NT.kv`, `NT.md5`, `NT.digestHex`.

## Deployment

Static hosting only. This copy is published on Cloudflare Workers assets; `wrangler deploy` with the repository root as the assets directory is enough.
