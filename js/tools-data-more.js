/* Extra data tools: CSV and table utilities, JSON/YAML/INI/SQL converters, statistics. */
(function () {
  const add = TK.reg('Data');
  const code = TK.code, err = TK.err, copyBtn = TK.copyBtn;
  const outText = (out, text) => { out.innerHTML = code(text); if (text) copyBtn(out, text); };
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 7, value: value == null ? '' : value });
  const IN = (value, key, label) => ({ key: key || 'text', label: label || 'Text', type: 'text', value: value == null ? '' : value });
  const SEL = (value, key, label, options) => ({ key: key || 'mode', label: label || 'Mode', type: 'select', value: value, options: options.map(o => Array.isArray(o) ? o : [o, o]) });
  const CHK = (value, key, label) => ({ key: key || 'header', label: label || 'First row is a header', type: 'checkbox', value: value !== false });
  const csvEsc = x => { const s = x == null ? '' : String(x); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const toCSV = rows => rows.map(r => r.map(csvEsc).join(',')).join('\n');
  const parseRows = (text, delim, header) => {
    const rows = NT.parseCSV(String(text || ''), delim || ',').filter(r => r.length && !(r.length === 1 && r[0] === ''));
    if (!rows.length) throw new Error('No rows found.');
    return header ? { head: rows[0], body: rows.slice(1) } : { head: rows[0].map((_, i) => String(i + 1)), body: rows, nohead: true };
  };
  const colIndex = (head, key) => {
    const k = String(key || '').trim(); const i = head.findIndex(h => h.trim().toLowerCase() === k.toLowerCase());
    if (i >= 0) return i; const n = parseInt(k, 10); return /^\d+$/.test(k) && n >= 1 && n <= head.length ? n - 1 : -1;
  };
  const SAMPLE = 'name,role,amount\nAda,admin,120\nAlan,editor,80\nMira,admin,150';
  const SAMPLE2 = 'product,units,price\nNotebook,12,4.5\nPen,40,1.2\nFolder,8,3.0';

  add('csv-to-tsv', 'CSV to TSV', 'Convert comma-separated data to tab-separated values.', {
    fields: [TA(SAMPLE), CHK(true)],
    run(v, out) { try { const rows = NT.parseCSV(String(v.text || ''), ','); outText(out, rows.map(r => r.join('\t')).join('\n')); } catch (e) { out.innerHTML = err(e.message); } }
  });
  add('tsv-to-csv', 'TSV to CSV', 'Convert tab-separated values to CSV.', {
    fields: [TA('name\tage\nAda\t36\nAlan\t41')],
    run(v, out) { const rows = NT.parseCSV(String(v.text || ''), '\t'); outText(out, toCSV(rows)); }
  });
  add('csv-to-sql', 'CSV to SQL INSERT', 'Turn CSV rows into SQL INSERT statements.', {
    fields: [TA(SAMPLE), IN('people', 'table', 'Table name'), CHK(true)],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', v.header); const table = /^[A-Za-z_][A-Za-z0-9_]*$/.test(v.table || '') ? v.table : 'data';
        const cols = head.map(h => /^[A-Za-z_][A-Za-z0-9_]*$/.test(h.trim()) ? h.trim() : h.trim().replace(/[^A-Za-z0-9_]/g, '_') || 'col');
        const q = x => { const s = String(x == null ? '' : x).trim(); if (s === '') return 'NULL'; if (/^-?\d+(\.\d+)?$/.test(s)) return s; return "'" + s.replace(/'/g, "''") + "'"; };
        outText(out, body.map(r => 'INSERT INTO ' + table + ' (' + cols.join(', ') + ') VALUES (' + cols.map((_, i) => q(r[i])).join(', ') + ');').join('\n'));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-sort', 'CSV Sorter', 'Sort CSV rows by any column, numerically when possible.', {
    fields: [TA(SAMPLE), IN('amount', 'col', 'Column name or number'), SEL('asc', 'order', 'Order', [['asc', 'Ascending'], ['desc', 'Descending']]), CHK(true)],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', v.header), ci = colIndex(head, v.col), key = ci >= 0 ? ci : 0;
        const num = s => /^-?\d+(\.\d+)?$/.test(String(s).trim()) ? parseFloat(s) : null;
        const sorted = [...body].sort((a, b) => { const x = num(a[key] || ''), y = num(b[key] || ''); const r = x !== null && y !== null ? x - y : String(a[key] || '').localeCompare(String(b[key] || '')); return v.order === 'desc' ? -r : r; });
        outText(out, toCSV([...v.header ? [head] : [], ...sorted]));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-filter', 'CSV Filter', 'Keep only rows where a column matches a value.', {
    fields: [TA(SAMPLE), IN('role', 'col', 'Column'), IN('admin', 'val', 'Value'), SEL('contains', 'mode', 'Match', [['contains', 'Contains'], ['equals', 'Equals'], ['not', 'Does not contain']]), CHK(true)],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', v.header), ci = colIndex(head, v.col); if (ci < 0) { out.innerHTML = err('Column not found: ' + v.col); return; }
        const needle = String(v.val || '').toLowerCase(), f = body.filter(r => { const s = String(r[ci] || '').toLowerCase(); return v.mode === 'equals' ? s === needle : v.mode === 'not' ? !s.includes(needle) : s.includes(needle); });
        outText(out, toCSV([...v.header ? [head] : [], ...f]));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-transpose', 'CSV Transposer', 'Swap rows and columns of a CSV table.', {
    fields: [TA(SAMPLE), CHK(true)],
    run(v, out) {
      try {
        const rows = NT.parseCSV(String(v.text || ''), ','); const w = Math.max(...rows.map(r => r.length));
        const t = Array.from({ length: w }, (_, i) => rows.map(r => r[i] == null ? '' : r[i]));
        outText(out, toCSV(t));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-add-column', 'CSV Add Column', 'Append a new column with a fixed value to every row.', {
    fields: [TA(SAMPLE), IN('status', 'name', 'New column name'), IN('active', 'value', 'Value'), CHK(true)],
    run(v, out) {
      try { const { head, body } = parseRows(v.text, ',', v.header); outText(out, toCSV([[...head, v.name || 'new'], ...body.map(r => { const c = [...r]; while (c.length < head.length) c.push(''); c.push(v.value == null ? '' : v.value); return c; })])); } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-find-replace', 'CSV Find & Replace', 'Find and replace text across every cell of a CSV.', {
    fields: [TA(SAMPLE), IN('admin', 'find', 'Find'), IN('manager', 'repl', 'Replace with')],
    run(v, out) { const rows = NT.parseCSV(String(v.text || ''), ','); outText(out, toCSV(rows.map(r => r.map(c => String(c).split(v.find || '').join(v.repl || ''))))); }
  });
  add('csv-stats', 'CSV Column Statistics', 'Summarise each column: filled cells, unique values, min and max.', {
    fields: [TA(SAMPLE), CHK(true)],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', v.header), rows = head.map((h, i) => {
          const vals = body.map(r => (r[i] || '').trim()).filter(x => x !== ''), nums = vals.map(parseFloat).filter(x => isFinite(x));
          return [h, body.length, vals.length, new Set(vals).size, nums.length ? TK.num(Math.min(...nums), 4) : '—', nums.length ? TK.num(Math.max(...nums), 4) : '—'];
        });
        out.innerHTML = TK.table(['Column', 'Rows', 'Filled', 'Unique', 'Min (numeric)', 'Max (numeric)'], rows);
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-sum-column', 'CSV Column Sum & Average', 'Sum, average, min and max of a numeric CSV column.', {
    fields: [TA(SAMPLE), IN('amount', 'col', 'Column name or number'), CHK(true)],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', v.header), ci = colIndex(head, v.col); if (ci < 0) { out.innerHTML = err('Column not found: ' + v.col); return; }
        const nums = body.map(r => parseFloat(r[ci])).filter(x => isFinite(x));
        if (!nums.length) { out.innerHTML = err('No numeric values in that column.'); return; }
        const sum = nums.reduce((a, b) => a + b, 0), sorted = [...nums].sort((a, b) => a - b), med = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
        out.innerHTML = NT.kv([['Column', head[ci]], ['Numeric cells', nums.length], ['Sum', TK.num(sum, 6)], ['Average', TK.num(sum / nums.length, 6)], ['Median', TK.num(med, 6)], ['Min', TK.num(sorted[0], 6)], ['Max', TK.num(sorted[sorted.length - 1], 6)]]);
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-sample', 'CSV Sample Rows', 'Take the first N rows of a CSV table.', {
    fields: [TA(SAMPLE), { key: 'n', label: 'Rows', type: 'number', value: 2, min: 1, max: 10000 }, CHK(true)],
    run(v, out) { try { const { head, body } = parseRows(v.text, ',', v.header); const n = Math.max(1, Math.floor(+v.n || 5)); outText(out, toCSV([...v.header ? [head] : [], ...body.slice(0, n)])); } catch (e) { out.innerHTML = err(e.message); } }
  });
  add('csv-to-html-table', 'CSV to HTML Table', 'Convert CSV data into a clean HTML table.', {
    fields: [TA(SAMPLE), CHK(true)],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', v.header); const e = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const html = '<table>\n' + (v.header ? '  <thead>\n    <tr>' + head.map(h => '<th>' + e(h) + '</th>').join('') + '</tr>\n  </thead>\n' : '') + '  <tbody>\n' + body.map(r => '    <tr>' + head.map((_, i) => '<td>' + e(r[i] || '') + '</td>').join('') + '</tr>').join('\n') + '\n  </tbody>\n</table>';
        outText(out, html);
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-to-jsonl', 'CSV to JSON Lines', 'Convert each CSV row into a JSON object on its own line.', {
    fields: [TA(SAMPLE), CHK(true)],
    run(v, out) {
      try { const { head, body } = parseRows(v.text, ',', v.header); outText(out, body.map(r => JSON.stringify(Object.fromEntries(head.map((h, i) => [h, r[i] == null ? '' : r[i]])))).join('\n')); } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('jsonl-to-json', 'JSON Lines to JSON Array', 'Convert newline-delimited JSON objects into a JSON array.', {
    fields: [TA('{"name":"Ada","age":36}\n{"name":"Alan","age":41}')],
    run(v, out) { try { const arr = String(v.text || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).map((l, i) => { try { return JSON.parse(l); } catch (e) { throw new Error('Line ' + (i + 1) + ': ' + e.message); } }); outText(out, JSON.stringify(arr, null, 2)); } catch (e) { out.innerHTML = err(e.message); } }
  });
  add('json-to-jsonl', 'JSON Array to JSON Lines', 'Convert a JSON array into newline-delimited JSON.', {
    fields: [TA('[{"name":"Ada","age":36},{"name":"Alan","age":41}]')],
    run(v, out) { try { const a = JSON.parse(String(v.text || '')); if (!Array.isArray(a)) throw new Error('Enter a JSON array.'); outText(out, a.map(x => JSON.stringify(x)).join('\n')); } catch (e) { out.innerHTML = err(e.message); } }
  });
  add('jsonl-validator', 'JSON Lines Validator', 'Check each line of a JSON Lines file and report errors.', {
    fields: [TA('{"name":"Ada"}\n{"name":}\n{"name":"Mira"}')],
    run(v, out) {
      const lines = String(v.text || '').split(/\r?\n/); let ok = 0; const issues = [];
      lines.forEach((l, i) => { if (!l.trim()) return; try { JSON.parse(l); ok++; } catch (e) { issues.push([i + 1, e.message]); } });
      out.innerHTML = NT.kv([['Valid lines', ok], ['Invalid lines', issues.length]]) + (issues.length ? TK.table(['Line', 'Error'], issues) : '<p>All lines are valid JSON.</p>');
    }
  });
  add('csv-join-columns', 'CSV Merge Columns', 'Join several columns into one combined column.', {
    fields: [TA('first,last,role\nAda,Lovelace,admin\nAlan,Turing,editor'), IN('first,last', 'cols', 'Columns to join (comma separated)'), IN(' ', 'sep', 'Separator'), IN('full_name', 'name', 'New column name')],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', true), idx = String(v.cols || '').split(',').map(x => colIndex(head, x)); if (idx.some(i => i < 0)) { out.innerHTML = err('One or more columns were not found.'); return; }
        const sep = v.sep == null ? ' ' : v.sep, keep = head.map((_, i) => i).filter(i => !idx.includes(i));
        const newHead = [...keep.map(i => head[i]), v.name || 'joined'];
        const newBody = body.map(r => [...keep.map(i => r[i] || ''), idx.map(i => r[i] || '').join(sep)]);
        outText(out, toCSV([newHead, ...newBody]));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-split-column', 'CSV Split Column', 'Split one column into several by a delimiter.', {
    fields: [TA('id,full\n1,Ada Lovelace\n2,Alan Turing'), IN('full', 'col', 'Column to split'), IN(' ', 'sep', 'Delimiter'), IN('part', 'prefix', 'New column prefix')],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', true), ci = colIndex(head, v.col); if (ci < 0) { out.innerHTML = err('Column not found: ' + v.col); return; }
        const sep = v.sep == null ? ' ' : v.sep, parts = body.map(r => String(r[ci] || '').split(sep)), max = Math.max(1, ...parts.map(p => p.length));
        const newHead = [...head.slice(0, ci + 1), ...Array.from({ length: max }, (_, i) => (v.prefix || 'part') + '_' + (i + 1)), ...head.slice(ci + 1)];
        const newBody = body.map((r, k) => [...r.slice(0, ci + 1), ...Array.from({ length: max }, (_, i) => parts[k][i] || ''), ...r.slice(ci + 1)]);
        outText(out, toCSV([newHead, ...newBody]));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-row-number', 'CSV Add Row Numbers', 'Add a numbered column to every row.', {
    fields: [TA(SAMPLE), CHK(true)],
    run(v, out) { try { const { head, body } = parseRows(v.text, ',', v.header); outText(out, toCSV([['row', ...head], ...body.map((r, i) => [i + 1, ...r])])); } catch (e) { out.innerHTML = err(e.message); } }
  });
  add('csv-rename-columns', 'CSV Rename Columns', 'Rename CSV headers using old:new pairs.', {
    fields: [TA(SAMPLE), TA('name:full_name\namount:total', 'map', 'Renames (old:new per line)', 3)],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', true); const mp = {};
        for (const line of String(v.map || '').split(/\r?\n/)) { const i = line.indexOf(':'); if (i > 0) mp[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim(); }
        outText(out, toCSV([head.map(h => mp[h.trim().toLowerCase()] || h), ...body]));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('csv-validate', 'CSV Validator', 'Check a CSV for ragged rows, blank headers and duplicate column names.', {
    fields: [TA(SAMPLE), CHK(true)],
    run(v, out) {
      const rows = NT.parseCSV(String(v.text || ''), ','); if (!rows.length) { out.innerHTML = err('No rows found.'); return; }
      const head = rows[0], issues = []; const seen = new Map();
      head.forEach((h, i) => { if (!h.trim()) issues.push([1, i + 1, 'Empty column name']); const k = h.trim().toLowerCase(); if (seen.has(k)) issues.push([1, i + 1, 'Duplicate column name: ' + h]); seen.set(k, 1); });
      rows.slice(1).forEach((r, i) => { if (r.length !== head.length) issues.push([i + 2, '—', 'Row has ' + r.length + ' cells, expected ' + head.length]); });
      out.innerHTML = NT.kv([['Rows', rows.length - 1], ['Columns', head.length], ['Issues', issues.length]]) + (issues.length ? TK.table(['Row', 'Column', 'Issue'], issues.slice(0, 100)) : '<p>Valid: all rows have the same number of columns.</p>');
    }
  });
  add('csv-duplicate-finder', 'CSV Duplicate Finder', 'Find rows that repeat in a CSV, optionally by one column.', {
    fields: [TA('name,role\nAda,admin\nAlan,editor\nMira,admin\nAda,admin'), IN('', 'col', 'Column to check (blank = whole row)')],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', true); const ci = v.col && v.col.trim() ? colIndex(head, v.col) : -1;
        if (v.col && v.col.trim() && ci < 0) { out.innerHTML = err('Column not found: ' + v.col); return; }
        const m = new Map(); body.forEach(r => { const k = ci >= 0 ? (r[ci] || '') : r.join('\u0001'); m.set(k, (m.get(k) || 0) + 1); });
        const rows = [...m.entries()].filter(([, n]) => n > 1).map(([k, n]) => [ci >= 0 ? k : k.split('\u0001').join(', '), n]);
        out.innerHTML = rows.length ? TK.table(['Duplicate', 'Times'], rows) : '<p>No duplicates found.</p>';
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('html-table-to-csv', 'HTML Table to CSV', 'Extract the rows of an HTML table into CSV.', {
    fields: [TA('<table><tr><th>Name</th><th>Age</th></tr><tr><td>Ada</td><td>36</td></tr><tr><td>Alan</td><td>41</td></tr></table>', 'text', 'HTML table', 5)],
    run(v, out) {
      const doc = new DOMParser().parseFromString(String(v.text || ''), 'text/html'); const trs = [...doc.querySelectorAll('table tr')];
      if (!trs.length) { out.innerHTML = err('No <table> rows found.'); return; }
      outText(out, toCSV(trs.map(tr => [...tr.querySelectorAll('th,td')].map(c => c.textContent.trim()))));
    }
  });
  add('markdown-table-to-csv', 'Markdown Table to CSV', 'Convert a Markdown table into CSV.', {
    fields: [TA('| Name | Role |\n|---|---|\n| Ada | Admin |\n| Alan | Editor |', 'text', 'Markdown table', 5)],
    run(v, out) {
      const lines = String(v.text || '').split(/\r?\n/).map(l => l.trim()).filter(l => l.includes('|') && !/^\|?[\s:|-]+\|?$/.test(l));
      if (!lines.length) { out.innerHTML = err('No Markdown table rows found.'); return; }
      outText(out, toCSV(lines.map(l => l.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim()))));
    }
  });
  add('markdown-table-to-json', 'Markdown Table to JSON', 'Convert a Markdown table into a JSON array of objects.', {
    fields: [TA('| Name | Role |\n|---|---|\n| Ada | Admin |\n| Alan | Editor |', 'text', 'Markdown table', 5)],
    run(v, out) {
      const lines = String(v.text || '').split(/\r?\n/).map(l => l.trim()).filter(l => l.includes('|') && !/^\|?[\s:|-]+\|?$/.test(l));
      if (lines.length < 2) { out.innerHTML = err('Need a header row and at least one data row.'); return; }
      const rows = lines.map(l => l.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim()));
      outText(out, JSON.stringify(rows.slice(1).map(r => Object.fromEntries(rows[0].map((h, i) => [h, r[i] || '']))), null, 2));
    }
  });
  add('csv-to-xml', 'CSV to XML', 'Convert CSV rows into simple XML records.', {
    fields: [TA(SAMPLE), IN('rows', 'root', 'Root element'), IN('row', 'item', 'Row element'), CHK(true)],
    run(v, out) {
      try {
        const { head, body } = parseRows(v.text, ',', v.header), e = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const tag = s => String(s).trim().replace(/[^A-Za-z0-9_.-]/g, '_').replace(/^[^A-Za-z_]/, '_$&') || 'field';
        const root = tag(v.root || 'rows'), item = tag(v.item || 'row');
        outText(out, '<' + root + '>\n' + body.map(r => '  <' + item + '>\n' + head.map((h, i) => '    <' + tag(h) + '>' + e(r[i]) + '</' + tag(h) + '>').join('\n') + '\n  </' + item + '>').join('\n') + '\n</' + root + '>');
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('xml-to-csv', 'XML to CSV', 'Convert repeated XML record elements into a CSV table.', {
    fields: [TA('<rows><row><name>Ada</name><age>36</age></row><row><name>Alan</name><age>41</age></row></rows>', 'text', 'XML records', 5)],
    run(v, out) {
      const doc = new DOMParser().parseFromString(String(v.text || '').trim(), 'application/xml');
      if (doc.querySelector('parsererror')) { out.innerHTML = err('Invalid XML.'); return; }
      const root = doc.documentElement, kids = [...root.children]; if (!kids.length) { out.innerHTML = err('No record elements found.'); return; }
      const cols = [...new Set(kids.flatMap(k => [...[...k.children].map(c => c.tagName), ...[...k.attributes].map(a => '@' + a.name)]))];
      const rows = kids.map(k => cols.map(c => c.startsWith('@') ? (k.getAttribute(c.slice(1)) || '') : (k.querySelector(c) ? k.querySelector(c).textContent : '')));
      outText(out, toCSV([cols, ...rows]));
    }
  });
})();

(function () {
  const add = TK.reg('Data');
  const code = TK.code, err = TK.err, copyBtn = TK.copyBtn;
  const outText = (out, text) => { out.innerHTML = code(text); if (text) copyBtn(out, text); };
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 7, value: value == null ? '' : value });
  const IN = (value, key, label) => ({ key: key || 'text', label: label || 'Text', type: 'text', value: value == null ? '' : value });
  const SEL = (value, key, label, options) => ({ key: key || 'mode', label: label || 'Mode', type: 'select', value: value, options: options.map(o => Array.isArray(o) ? o : [o, o]) });
  const CHK = (value, key, label) => ({ key: key || 'flag', label: label || 'Option', type: 'checkbox', value: value !== false });
  const parseNums = s => (String(s || '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  const nice = x => TK.num(x, 6);
  const coerce = s => { const t = String(s).trim(); if (/^(true|false)$/i.test(t)) return /^true$/i.test(t); if (/^-?\d+(\.\d+)?$/.test(t)) return parseFloat(t); return t.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1'); };

  add('ini-to-json', 'INI to JSON', 'Convert INI or config sections into JSON.', {
    fields: [TA('[server]\nhost = localhost\nport = 8080\ndebug = true\n\n[database]\nname = app\ntimeout = 30')],
    run(v, out) {
      const root = {}; let cur = root; let any = false;
      for (const raw of String(v.text || '').split(/\r?\n/)) {
        const line = raw.trim(); if (!line || line.startsWith(';') || line.startsWith('#')) continue;
        if (line.startsWith('[') && line.endsWith(']')) { const name = line.slice(1, -1).trim(); cur = root[name] = root[name] || {}; any = true; continue; }
        const i = line.search(/[=:]/); if (i < 1) continue; cur[line.slice(0, i).trim()] = coerce(line.slice(i + 1)); any = true;
      }
      if (!any) { out.innerHTML = err('No INI keys found.'); return; }
      outText(out, JSON.stringify(root, null, 2));
    }
  });
  add('json-to-ini', 'JSON to INI', 'Convert a JSON object into INI sections and keys.', {
    fields: [TA('{"server":{"host":"localhost","port":8080,"debug":true},"database":{"name":"app","timeout":30}}')],
    run(v, out) {
      try {
        const o = JSON.parse(String(v.text || '')), lines = [];
        if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('Enter a JSON object.');
        const val = x => x !== null && typeof x === 'object' ? JSON.stringify(x) : String(x);
        for (const k of Object.keys(o)) if (o[k] === null || typeof o[k] !== 'object') lines.push(k + ' = ' + val(o[k]));
        for (const sec of Object.keys(o)) if (o[sec] && typeof o[sec] === 'object' && !Array.isArray(o[sec])) { if (lines.length) lines.push(''); lines.push('[' + sec + ']'); for (const k of Object.keys(o[sec])) lines.push(k + ' = ' + val(o[sec][k])); }
        outText(out, lines.join('\n'));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
  add('properties-to-json', 'Properties to JSON', 'Convert key=value .properties lines into a JSON object.', {
    fields: [TA('app.name = Noerror Tools\napp.port = 8080\napp.debug = true')],
    run(v, out) {
      const o = {};
      for (const raw of String(v.text || '').split(/\r?\n/)) { const l = raw.trim(); if (!l || l.startsWith('#') || l.startsWith('!')) continue; const i = l.search(/[=:]/); if (i > 0) o[l.slice(0, i).trim()] = coerce(l.slice(i + 1)); }
      outText(out, JSON.stringify(o, null, 2));
    }
  });
  add('json-to-properties', 'JSON to Properties', 'Flatten JSON into key=value properties lines.', {
    fields: [TA('{"app":{"name":"Noerror Tools","port":8080,"debug":true},"users":["Ada","Alan"]}')],
    run(v, out) {
      try {
        const o = JSON.parse(String(v.text || '')), lines = [];
        const go = (x, p) => {
          if (x !== null && typeof x === 'object') { if (Array.isArray(x)) x.forEach((y, i) => go(y, p + '[' + i + ']')); else for (const k of Object.keys(x)) go(x[k], p ? p + '.' + k : k); }
          else lines.push(p + ' = ' + x);
        };
        go(o, ''); outText(out, lines.join('\n'));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
  add('sql-to-json', 'SQL INSERT to JSON', 'Extract rows from SQL INSERT statements into JSON.', {
    fields: [TA("INSERT INTO users (id, name, active) VALUES (1, 'Ada', true), (2, 'O''Brien', false);")],
    run(v, out) {
      const sql = String(v.text || ''), rows = []; const re = /INSERT\s+INTO\s+[`"\w.]+\s*\(([^)]*)\)\s*VALUES\s*([\s\S]*?);/gi; let m;
      while ((m = re.exec(sql))) {
        const cols = m[1].split(',').map(s => s.trim().replace(/^[`"]|[`"]$/g, '')), body = m[2]; const tuples = [];
        let cur = '', q = false, depth = 0, tup = '', started = false;
        for (let i = 0; i < body.length; i++) {
          const c = body[i];
          if (q) { tup += c; if (c === "'") { if (body[i + 1] === "'") { tup += body[++i]; } else q = false; } continue; }
          if (c === "'") { q = true; tup += c; continue; }
          if (c === '(') { depth++; if (depth === 1) { tup = ''; started = true; } else tup += c; continue; }
          if (c === ')') { depth--; if (depth === 0 && started) { tuples.push(tup); started = false; } else tup += c; continue; }
          if (started) tup += c;
        }
        for (const t of tuples) {
          const vals = []; let cell = '', cq = false;
          const flush = () => { let s = cell.trim(); if (cq) { cell = ''; cq = false; } if (/^'.*'$/s.test(s)) s = s.slice(1, -1).replace(/''/g, "'"); else if (/^null$/i.test(s)) s = null; else if (/^(true|false)$/i.test(s)) s = /^true$/i.test(s); else if (/^-?\d+(\.\d+)?$/.test(s)) s = parseFloat(s); vals.push(s); cell = ''; };
          for (let i = 0; i < t.length; i++) {
            const c = t[i];
            if (cq) { cell += c; if (c === "'") { if (t[i + 1] === "'") cell += t[++i]; else cq = false; } continue; }
            if (c === "'") { cq = true; cell += c; continue; }
            if (c === ',') { flush(); continue; }
            cell += c;
          }
          if (cell.trim() !== '') flush();
          rows.push(Object.fromEntries(cols.map((k, i) => [k, vals[i] === undefined ? null : vals[i]])));
        }
      }
      if (!rows.length) { out.innerHTML = err('No INSERT INTO … VALUES … statements found.'); return; }
      outText(out, JSON.stringify(rows, null, 2));
    }
  });

  const ystr = s => {
    const t = String(s);
    if (t === '' || /^(true|false|null|yes|no|on|off|~)$/i.test(t) || /^[-+]?\d+(\.\d+)?$/.test(t) || /^[\s]|[\s]$/.test(t) || /[:#{}[\],&*!|>'"%@`]/.test(t) || t.includes('\n')) return JSON.stringify(t);
    return t;
  };
  const yaml = (x, ind) => {
    const pad = '  '.repeat(ind);
    if (x === null || x === undefined) return 'null';
    if (typeof x === 'string') return ystr(x);
    if (typeof x === 'number' || typeof x === 'boolean') return String(x);
    if (Array.isArray(x)) {
      if (!x.length) return '[]';
      return x.map(v => {
        if (v !== null && typeof v === 'object' && (Array.isArray(v) ? v.length : Object.keys(v).length)) {
          const body = yaml(v, ind + 1).split('\n'); body[0] = pad + '- ' + body[0].trimStart(); return body.join('\n');
        }
        return pad + '- ' + yaml(v, ind + 1);
      }).join('\n');
    }
    const ks = Object.keys(x); if (!ks.length) return '{}';
    return ks.map(k => {
      const v = x[k];
      if (v !== null && typeof v === 'object' && (Array.isArray(v) ? v.length : Object.keys(v).length)) return pad + ystr(k) + ':\n' + yaml(v, ind + 1);
      return pad + ystr(k) + ': ' + yaml(v, ind + 1);
    }).join('\n');
  };
  add('json-to-yaml', 'JSON to YAML', 'Convert JSON into readable YAML.', {
    fields: [TA('{"name":"Noerror Tools","version":"1.0","tags":["tools","browser"],"config":{"port":3000,"debug":true}}')],
    run(v, out) { try { outText(out, yaml(JSON.parse(String(v.text || '')), 0) + '\n'); } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); } }
  });
  add('delimited-to-csv', 'Delimited Text to CSV', 'Convert semicolon, pipe or tab-separated text into proper CSV.', {
    fields: [TA('Ada;admin;120\nAlan;editor;80\nMira;admin;150'), SEL(';', 'delim', 'Input delimiter', [[';', 'Semicolon (;)'], ['\t', 'Tab'], ['|', 'Pipe (|)']])],
    run(v, out) {
      const rows = NT.parseCSV(String(v.text || ''), v.delim === '\t' ? '\t' : v.delim || ';');
      const e = x => { const s = String(x == null ? '' : x); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      outText(out, rows.map(r => r.map(e).join(',')).join('\n'));
    }
  });

  const pct = (sorted, p) => { if (!sorted.length) return NaN; const i = (sorted.length - 1) * p / 100, lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); };
  add('statistics-calculator', 'Statistics Calculator', 'Calculate mean, median, mode, range, variance and standard deviation.', {
    fields: [TA('12, 15, 11, 18, 15, 20, 14, 15, 16, 19')],
    run(v, out) {
      const nums = parseNums(v.text); if (!nums.length) { out.innerHTML = err('Enter numbers separated by spaces or commas.'); return; }
      const s = [...nums].sort((a, b) => a - b), n = nums.length, sum = nums.reduce((a, b) => a + b, 0), mean = sum / n;
      const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
      const varr = n > 1 ? nums.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1) : 0;
      const m = new Map(); nums.forEach(x => m.set(x, (m.get(x) || 0) + 1)); const mx = Math.max(...m.values()); const mode = mx > 1 ? [...m.entries()].filter(([, c]) => c === mx).map(([x]) => x).join(', ') : 'None';
      out.innerHTML = NT.kv([['Count', n], ['Sum', nice(sum)], ['Mean', nice(mean)], ['Median', nice(med)], ['Mode', mode], ['Min', nice(s[0])], ['Max', nice(s[n - 1])], ['Range', nice(s[n - 1] - s[0])], ['Sample variance', nice(varr)], ['Sample std dev', nice(Math.sqrt(varr))], ['Q1 / Q3', nice(pct(s, 25)) + ' / ' + nice(pct(s, 75))], ['IQR', nice(pct(s, 75) - pct(s, 25))]]);
    }
  });
  add('percentile-calculator', 'Percentile Calculator', 'Find the value at a chosen percentile in a data set.', {
    fields: [TA('12, 15, 11, 18, 15, 20, 14, 15, 16, 19'), { key: 'p', label: 'Percentile (0–100)', type: 'number', value: 90, min: 0, max: 100 }],
    run(v, out) {
      const nums = parseNums(v.text).sort((a, b) => a - b), p = Math.max(0, Math.min(100, +v.p || 0)); if (!nums.length) { out.innerHTML = err('Enter numbers.'); return; }
      out.innerHTML = NT.kv([['Values', nums.length], ['Percentile', p + 'th'], ['Value', nice(pct(nums, p))], ['Min', nice(nums[0])], ['Max', nice(nums[nums.length - 1])], ['Median (P50)', nice(pct(nums, 50))]]);
    }
  });
  add('frequency-table', 'Frequency Table', 'Count how often each value appears in a list.', {
    fields: [TA('red, blue, red, green, blue, red, yellow')],
    run(v, out) {
      const vals = String(v.text || '').split(/[\s,;]+/).map(x => x.trim()).filter(Boolean); if (!vals.length) { out.innerHTML = err('Enter values separated by spaces or commas.'); return; }
      const m = new Map(); vals.forEach(x => m.set(x, (m.get(x) || 0) + 1));
      const rows = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([x, c]) => [x, c, (c / vals.length * 100).toFixed(1) + '%']);
      out.innerHTML = TK.table(['Value', 'Count', 'Share'], rows.slice(0, 200)) + NT.kv([['Total values', vals.length]]);
    }
  });
  add('moving-average-calculator', 'Moving Average Calculator', 'Calculate a simple moving average for a number series.', {
    fields: [TA('10, 12, 14, 13, 16, 18, 17, 20'), { key: 'w', label: 'Window size', type: 'number', value: 3, min: 2, max: 50 }],
    run(v, out) {
      const nums = parseNums(v.text), w = Math.max(2, Math.floor(+v.w || 3)); if (nums.length < w) { out.innerHTML = err('Need at least ' + w + ' numbers.'); return; }
      const rows = nums.map((x, i) => [i + 1, x, i >= w - 1 ? nice(nums.slice(i - w + 1, i + 1).reduce((a, b) => a + b, 0) / w) : '—']);
      out.innerHTML = TK.table(['#', 'Value', 'Moving average (' + w + ')'], rows);
    }
  });
  add('linear-regression', 'Linear Regression Calculator', 'Fit y = mx + b to paired x and y values.', {
    fields: [TA('1, 2, 3, 4, 5', 'x', 'X values'), TA('2, 4, 5, 4, 5', 'y', 'Y values')],
    run(v, out) {
      const x = parseNums(v.x), y = parseNums(v.y); if (x.length !== y.length || x.length < 2) { out.innerHTML = err('Enter two lists of numbers with the same length (at least 2).'); return; }
      const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
      let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
      if (!sxx) { out.innerHTML = err('X values must not all be the same.'); return; }
      const m = sxy / sxx, b = my - m * mx, r = syy ? sxy / Math.sqrt(sxx * syy) : 0;
      out.innerHTML = NT.kv([['Points', n], ['Slope (m)', nice(m)], ['Intercept (b)', nice(b)], ['Equation', 'y = ' + nice(m) + 'x ' + (b >= 0 ? '+ ' : '− ') + nice(Math.abs(b))], ['Correlation (r)', nice(r)], ['R²', nice(r * r)]]);
    }
  });
  add('correlation-calculator', 'Correlation Calculator', 'Measure the Pearson correlation between two lists of numbers.', {
    fields: [TA('1, 2, 3, 4, 5, 6', 'x', 'X values'), TA('2, 3, 5, 4, 6, 8', 'y', 'Y values')],
    run(v, out) {
      const x = parseNums(v.x), y = parseNums(v.y); if (x.length !== y.length || x.length < 2) { out.innerHTML = err('Enter two lists of numbers with the same length (at least 2).'); return; }
      const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
      let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
      if (!sxx || !syy) { out.innerHTML = err('Both lists need variation.'); return; }
      const r = sxy / Math.sqrt(sxx * syy), a = Math.abs(r);
      const strength = a < 0.2 ? 'Very weak' : a < 0.4 ? 'Weak' : a < 0.6 ? 'Moderate' : a < 0.8 ? 'Strong' : 'Very strong';
      out.innerHTML = NT.kv([['Correlation (r)', nice(r)], ['R²', nice(r * r)], ['Strength', strength + (r >= 0 ? ' positive' : ' negative')], ['Pairs', n]]);
    }
  });
  add('z-score-calculator', 'Z-Score Calculator', 'Measure how many standard deviations a value is from the mean.', {
    fields: [{ key: 'value', label: 'Value', type: 'number', value: 85, step: 'any' }, { key: 'mean', label: 'Mean', type: 'number', value: 70, step: 'any' }, { key: 'sd', label: 'Standard deviation', type: 'number', value: 10, min: 0, step: 'any' }],
    run(v, out) {
      const x = +v.value, mean = +v.mean, sd = +v.sd; if (!isFinite(x) || !isFinite(mean) || !(sd > 0)) { out.innerHTML = err('Standard deviation must be greater than zero.'); return; }
      const z = (x - mean) / sd; const cdf = t => 0.5 * (1 + (2 / Math.sqrt(Math.PI)) * (t - t ** 3 / 3 + t ** 5 / 10 - t ** 7 / 42 + t ** 9 / 216));
      out.innerHTML = NT.kv([['Z-score', nice(z)], ['Approx. percentile', (Math.min(1, Math.max(0, cdf(Math.abs(z) / Math.SQRT2))) * 100 * (z >= 0 ? 1 : 0) + (z < 0 ? Math.max(0, 50 - (cdf(Math.abs(z) / Math.SQRT2) - 0.5) * 100) : 0)).toFixed(1) + '%'], ['Position', z > 0 ? z.toFixed(2) + ' SD above mean' : z < 0 ? Math.abs(z).toFixed(2) + ' SD below mean' : 'At the mean']]);
    }
  });
  add('number-list-sorter', 'Number List Sorter', 'Sort a list of numbers ascending or descending, optionally removing duplicates.', {
    fields: [TA('42, 7, 19, 3, 42, 15, 8'), SEL('asc', 'order', 'Order', [['asc', 'Ascending'], ['desc', 'Descending']]), CHK(false, 'dedupe', 'Remove duplicates')],
    run(v, out) {
      let nums = parseNums(v.text); if (!nums.length) { out.innerHTML = err('Enter numbers.'); return; }
      if (v.dedupe) nums = [...new Set(nums)]; nums.sort((a, b) => v.order === 'desc' ? b - a : a - b);
      out.innerHTML = code(nums.join(', ')) + NT.kv([['Count', nums.length], ['Min', nums[0]], ['Max', nums[nums.length - 1]], ['Sum', nice(nums.reduce((a, b) => a + b, 0))]]);
      copyBtn(out, nums.join(', '));
    }
  });
  add('histogram-generator', 'Histogram Generator', 'Build a text histogram and bin counts from a list of numbers.', {
    fields: [TA('12, 15, 11, 18, 15, 20, 14, 15, 16, 19, 25, 22, 27, 30, 18, 9'), { key: 'bins', label: 'Number of bins', type: 'number', value: 5, min: 2, max: 20 }],
    run(v, out) {
      const nums = parseNums(v.text), b = Math.max(2, Math.min(20, Math.floor(+v.bins || 5))); if (!nums.length) { out.innerHTML = err('Enter numbers.'); return; }
      const min = Math.min(...nums), max = Math.max(...nums), width = (max - min) / b || 1, counts = Array(b).fill(0);
      nums.forEach(x => { const i = Math.min(b - 1, Math.floor((x - min) / width)); counts[i]++; });
      const peak = Math.max(...counts) || 1, rows = counts.map((c, i) => { const lo = min + i * width, hi = lo + width; return ['[' + nice(lo) + ', ' + nice(hi) + ')', c, '█'.repeat(Math.max(c ? 1 : 0, Math.round(c / peak * 24)))]; });
      out.innerHTML = '<div class="out"><pre>' + TK.esc(rows.map(r => r[0].padEnd(16) + ' ' + String(r[1]).padStart(3) + ' ' + r[2]).join('\n')) + '</pre></div>' + TK.table(['Bin', 'Count', 'Distribution'], rows);
    }
  });
  const FW = ['Ada', 'Alan', 'Mira', 'Linus', 'Grace', 'Ken', 'Margaret', 'Dennis', 'Barbara', 'Tim', 'Radia', 'Vint', 'Hedy', 'Alan', 'Katherine', 'Guido', 'Yukihiro', 'James', 'Sophie', 'Bjarne'];
  const LW = ['Lovelace', 'Turing', 'Patel', 'Torvalds', 'Hopper', 'Thompson', 'Hamilton', 'Ritchie', 'Liskov', 'Berners-Lee', 'Perlman', 'Cerf', 'Lamarr', 'Kay', 'Johnson', 'van Rossum', 'Matsumoto', 'Gosling', 'Wilson', 'Stroustrup'];
  const CITY = ['London', 'Paris', 'Berlin', 'Tokyo', 'New York', 'Toronto', 'Sydney', 'Mumbai', 'Nairobi', 'Lisbon', 'Seoul', 'Madrid', 'Rome', 'Dublin', 'Austin', 'Oslo'];
  const PROD = ['Notebook', 'Pen', 'Folder', 'Backpack', 'Desk Lamp', 'Mug', 'Water Bottle', 'Keyboard', 'Mouse', 'Monitor Stand', 'Planner', 'Sticky Notes'];
  add('sample-data-generator', 'Sample Data Generator', 'Generate realistic placeholder rows as CSV for testing.', {
    fields: [{ key: 'rows', label: 'Rows', type: 'number', value: 8, min: 1, max: 500 }, SEL('people', 'kind', 'Data type', [['people', 'People'], ['products', 'Products'], ['orders', 'Orders']])],
    run(v, out) {
      const n = Math.max(1, Math.min(500, Math.floor(+v.rows || 8))); const rows = []; let seed = 1234567;
      const rnd = k => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % k; };
      if (v.kind === 'products') { rows.push(['sku', 'product', 'category', 'price', 'stock']); const cats = ['Office', 'Electronics', 'Home', 'Travel']; for (let i = 0; i < n; i++) rows.push(['SKU-' + String(1001 + i), PROD[rnd(PROD.length)], cats[rnd(cats.length)], (5 + rnd(9500) / 100).toFixed(2), 10 + rnd(500)]); }
      else if (v.kind === 'orders') { rows.push(['order_id', 'customer', 'city', 'items', 'total']); for (let i = 0; i < n; i++) rows.push(['ORD-' + String(5001 + i), FW[rnd(FW.length)] + ' ' + LW[rnd(LW.length)], CITY[rnd(CITY.length)], 1 + rnd(6), (10 + rnd(49000) / 100).toFixed(2)]); }
      else { rows.push(['name', 'email', 'city', 'age', 'joined']); for (let i = 0; i < n; i++) { const f = FW[rnd(FW.length)], l = LW[rnd(LW.length)]; rows.push([f + ' ' + l, (f + '.' + l).toLowerCase().replace(/[^a-z.]/g, '') + '@example.com', CITY[rnd(CITY.length)], 21 + rnd(45), '202' + (0 + rnd(7)) + '-' + String(1 + rnd(12)).padStart(2, '0') + '-' + String(1 + rnd(28)).padStart(2, '0')]); } }
      outText(out, rows.map(r => r.map(x => /[",\n]/.test(String(x)) ? '"' + String(x).replace(/"/g, '""') + '"' : x).join(',')).join('\n'));
    }
  });
})();
