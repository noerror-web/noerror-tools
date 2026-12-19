# Noerror Tools

**Live site:** [https://noerror-tools.mominurislam.workers.dev/](https://noerror-tools.mominurislam.workers.dev/)

**517 working utilities** across 10 categories — documents, images, text, code, media, data, design, business, safety and everyday maths — all in the browser, with no uploads and no accounts. Every file you open stays on your device.

The home page opens with a task-first dashboard: live percentage, unit-conversion (with swap and precision controls) and date-difference (with working-days count) cards above the searchable catalog.

| Category | Tools | Examples |
|---|---|---|
| Text | 111 | case converters, counters, ciphers, ROT13, Morse, Unicode styling, line tools, extraction |
| Developer | 102 | encoders, JSON/YAML/XML/SQL helpers, HTML boilerplate, KSUID/ULID, subnet, regex, cron |
| Everyday | 81 | unit and base converters, date maths, finance, health, geometry, fractions, primes |
| Data | 56 | CSV/TSV/SQL/JSONL/INI/properties conversion, statistics, regression, sample data |
| Design | 46 | palettes, contrast checker, gradients, shadows, glassmorphism, SVG generators, CSS layout |
| Business | 45 | invoice, receipt, quote, PO, vCard, signatures, profit, ROI, CAGR, payroll, coupons |
| Safety | 32 | TOTP 2FA, HMAC/PBKDF2, secure tokens, Luhn/IBAN/ISBN checks, phishing checks, masking |
| Images | 19 | resize, crop, compress, watermark, background remover, palette, collage, favicon, meme |
| Documents | 15 | merge, split, watermark, number pages, PDF→text, images→PDF, Word→PDF |
| Media | 10 | video→GIF, GIF maker, audio trim → WAV, video resize/compress, subtitle shift |

## What's here

| Path | Purpose |
|---|---|
| `index.html` | The app shell: routing, search, category filters, responsive layout |
| `js/app.js` | Engine: hash router, form builder, download/file helpers, MD5 + SHA-256 fallbacks |
| `js/tools-kit.js` | Shared registration helper (`TK.reg`) and output/field helpers for the expanded modules |
| `js/tools-*.js` | Tool modules registering each tool's fields and `run()` |
| `data/tools.json` | Catalog (id, name, category, description) — the source of truth |
| `data/tools.csv` | The same catalog as CSV |
| `vendor/` | Vendored pdf-lib, pdf.js and qrcode builds (no CDN at runtime) |
| `scripts/sync-catalog.mjs` | Regenerates or verifies `data/tools.json` and `data/tools.csv` from the modules |
| `scripts/build.py` | Runs the catalog check and `node --check` on every JS module (`npm test` runs it) |

## Running it

Any static server works; there is no build step:

```bash
python3 -m http.server 3000
# open http://127.0.0.1:3000
```

Serve over **https** (or localhost) for the tools that use the Web Crypto API — SHA-1/384/512, AES encryption, HMAC, PBKDF2 and JWT signing. SHA-256 and MD5 have in-page fallbacks.

## Checks

```bash
npm test                          # catalog ↔ implementation sync + syntax check of every module
node scripts/sync-catalog.mjs     # catalog sync check only
node scripts/sync-catalog.mjs --write  # refresh data/tools.json and data/tools.csv after adding tools
```

## Adding a tool

1. Register the tool in the matching `js/tools-<category>.js` (or a `-more` module):

```js
const add = TK.reg('Text');
add('my-tool', 'My Tool', 'Short description of what the tool does.', {
  fields: [{ key: 'text', label: 'Text', type: 'textarea', value: 'hello' }],
  run(v, out) { out.innerHTML = NT.kv([['Length', v.text.length]]); }
});
```

2. Add its `<script src="...">` tag to `index.html` if you created a new module file.
3. Run `node scripts/sync-catalog.mjs --write` to update the catalog.

`id` must be unique. Fields support `text, number, textarea, select, checkbox, file (multiple), color, date`. Helpers: `NT.esc`, `NT.download`, `NT.readFile`, `NT.readText`, `NT.parseCSV`, `NT.kv`, `NT.md5`, `NT.digestHex`, plus `TK.reg`, `TK.code`, `TK.err`, `TK.copyBtn`, `TK.table`, `TK.esc`.

## Deployment

Static hosting only. The live copy is published at [https://noerror-tools.mominurislam.workers.dev/](https://noerror-tools.mominurislam.workers.dev/). To redeploy on Cloudflare Workers assets, run `wrangler deploy --assets . --name noerror-tools`; `.assetsignore` keeps `.git`, `node_modules`, `.mlai`, `harness.html`, `scripts` and package metadata out of the uploaded assets.
