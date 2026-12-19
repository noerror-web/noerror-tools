#!/usr/bin/env node
/* Relevance check: ranked search vs the old substring matcher on a judged query set. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const NTSearch = require(path.join(root, 'js', 'search.js'));
const tools = JSON.parse(fs.readFileSync(path.join(root, 'data', 'tools.json'), 'utf8'));
const judged = JSON.parse(fs.readFileSync(path.join(root, 'data', 'search-judged.json'), 'utf8'));

const K = 5;
const oldSearch = (q, category) => {
  const query = q.trim().toLowerCase();
  return tools
    .filter(t => !category || category === 'All' || t.category === category)
    .filter(t => !query || (t.name + ' ' + t.description + ' ' + t.category).toLowerCase().includes(query));
};

function metrics(run) {
  let recallSum = 0, ndcgSum = 0, zero = 0;
  const rows = [];
  for (const item of judged) {
    const got = run(item.query, 'All').slice(0, K);
    const grades = Object.values(item.relevant);
    const ideal = grades.sort((a, b) => b - a);
    let dcg = 0, found = 0;
    got.forEach((t, i) => {
      const g = item.relevant[t.id] || 0;
      if (g) found++;
      dcg += g / Math.log2(i + 2);
    });
    let idcg = 0;
    ideal.forEach((g, i) => idcg += g / Math.log2(i + 2));
    const recall = found / grades.length;
    const ndcg = idcg ? dcg / idcg : 0;
    if (!got.length) zero++;
    recallSum += recall;
    ndcgSum += ndcg;
    rows.push({query: item.query, recall, ndcg, top: got.map(t => t.id)});
  }
  return {
    recall: recallSum / judged.length,
    ndcg: ndcgSum / judged.length,
    zeroRate: zero / judged.length,
    rows
  };
}

const before = metrics((q, cat) => oldSearch(q, cat));
const after = metrics((q, cat) => NTSearch.searchTools(tools, q, cat));
const pct = n => (n * 100).toFixed(1) + '%';

console.log(`Search relevance (judged set: ${judged.length} queries, k=${K})`);
console.log(`  before (substring): recall@${K} ${pct(before.recall)}, nDCG@${K} ${before.ndcg.toFixed(3)}, zero-result ${pct(before.zeroRate)}`);
console.log(`  after  (ranked):    recall@${K} ${pct(after.recall)}, nDCG@${K} ${after.ndcg.toFixed(3)}, zero-result ${pct(after.zeroRate)}`);

const problems = [];
for (const row of after.rows) {
  if (!row.top.length) problems.push(`no results for "${row.query}"`);
}
const imageHits = NTSearch.searchTools(tools, 'image', 'Images');
if (imageHits.some(t => t.category !== 'Images')) problems.push('category filter leaked non-Images results');
if (!imageHits.length) problems.push('category filter returned no Images results');
if (after.recall < 0.9) problems.push(`recall@${K} below 0.90: ${after.recall.toFixed(3)}`);
if (after.ndcg < 0.85) problems.push(`nDCG@${K} below 0.85: ${after.ndcg.toFixed(3)}`);
if (after.zeroRate > 0) problems.push(`zero-result rate above 0: ${after.zeroRate.toFixed(3)}`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`OK: judged queries pass (recall@${K} >= 90%, nDCG@${K} >= 0.85, no zero-result queries)`);
