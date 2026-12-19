#!/usr/bin/env node
/* Build or verify data/tools.json + data/tools.csv from the registered tool modules. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODULES = [
  'js/search.js',
  'js/app.js',
  'js/tools-kit.js',
  'js/tools-text.js', 'js/tools-everyday.js', 'js/tools-safety.js', 'js/tools-data.js',
  'js/tools-dev.js', 'js/tools-image.js', 'js/tools-pdf.js', 'js/tools-media.js',
  'js/tools-text-more.js', 'js/tools-everyday-more.js', 'js/tools-safety-more.js',
  'js/tools-data-more.js', 'js/tools-dev-more.js', 'js/tools-design.js', 'js/tools-business.js'
].filter(f => fs.existsSync(path.join(root, f)));

const sandbox = {
  console, setTimeout, clearTimeout, URL, TextEncoder, TextDecoder, atob, btoa,
  crypto: globalThis.crypto
};
sandbox.window = sandbox;
sandbox.self = sandbox;
sandbox.document = {
  createElement: () => ({ style: {}, dataset: {}, appendChild() {}, querySelectorAll: () => [], addEventListener() {} }),
  getElementById: () => ({})
};
sandbox.NT = { TOOL_DEFS: [], esc: s => String(s), kv: () => '', download() {}, readFile() {}, readText() {}, parseCSV() {}, msg() {} };
vm.createContext(sandbox);
for (const rel of MODULES) vm.runInContext(fs.readFileSync(path.join(root, rel), 'utf8'), sandbox, { filename: rel });

const oldPath = path.join(root, 'data', 'tools.json');
const oldList = fs.existsSync(oldPath) ? JSON.parse(fs.readFileSync(oldPath, 'utf8')) : [];
const oldById = new Map(oldList.map(t => [t.id, t]));
const defs = sandbox.NT.TOOL_DEFS;

const seen = new Set();
const problems = [];
const catalog = [];
for (const def of defs) {
  if (seen.has(def.id)) { problems.push('duplicate implementation id: ' + def.id); continue; }
  seen.add(def.id);
  const old = oldById.get(def.id);
  if (old) { catalog.push({ id: old.id, name: old.name, category: old.category, description: old.description }); continue; }
  if (!def.name || !def.category || !def.description) {
    problems.push('missing metadata for implementation: ' + def.id);
    continue;
  }
  catalog.push({ id: def.id, name: def.name, category: def.category, description: def.description });
}
for (const old of oldList) if (!seen.has(old.id)) problems.push('catalog id without an implementation: ' + old.id);
const ids = catalog.map(t => t.id);
if (new Set(ids).size !== ids.length) problems.push('duplicate ids in catalog');
const badId = ids.find(id => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id));
if (badId) problems.push('invalid id: ' + badId);

function csvCell(v) {
  const s = String(v == null ? '' : v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
const jsonText = JSON.stringify(catalog, null, 2) + '\n';
const csvText = ['id,name,category,description', ...catalog.map(t => [t.id, t.name, t.category, t.description].map(csvCell).join(','))].join('\n') + '\n';

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const write = process.argv.includes('--write');
if (write) {
  fs.writeFileSync(oldPath, jsonText);
  fs.writeFileSync(path.join(root, 'data', 'tools.csv'), csvText);
}

const csvPath = path.join(root, 'data', 'tools.csv');
if (!write) {
  if (fs.readFileSync(oldPath, 'utf8') !== jsonText) {
    console.error('data/tools.json is out of sync with the tool modules; run: node scripts/sync-catalog.mjs --write');
    process.exit(1);
  }
  if (!fs.existsSync(csvPath) || fs.readFileSync(csvPath, 'utf8') !== csvText) {
    console.error('data/tools.csv is out of sync with the tool modules; run: node scripts/sync-catalog.mjs --write');
    process.exit(1);
  }
}

const counts = {};
for (const t of catalog) counts[t.category] = (counts[t.category] || 0) + 1;
console.log(`OK: ${catalog.length} tools across ${Object.keys(counts).length} categories (${Object.entries(counts).map(([k, v]) => k + ' ' + v).join(', ')})`);
