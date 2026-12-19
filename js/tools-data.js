/* Data tools — the 12 ids from data/tools.json. */
(function () {
  const T = NT.TOOL_DEFS;
  const btn = (label, fn) => {
    const b = document.createElement('button');
    b.className = 'ghost'; b.textContent = label; b.style.marginTop = '10px';
    b.addEventListener('click', fn);
    return b;
  };
  const code = h => '<div class="out"><pre>' + NT.esc(h) + '</pre></div>';
  const csvEsc = x => {
    const s = x == null ? '' : String(x);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const toCSV = rows => rows.map(r => r.map(csvEsc).join(',')).join('\r\n');

  T.push({ id: 'csv-to-json', fields: [
      { key: 'input', label: 'CSV (paste or upload)', type: 'textarea', rows: 8, placeholder: 'name,age\nAda,36' },
      { key: 'file', label: '…or a CSV file', type: 'file', accept: '.csv,.tsv,.txt' },
      { key: 'delim', label: 'Delimiter', type: 'select', options: [['auto', 'Auto-detect'], [',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']] },
      { key: 'header', label: 'First row is a header', type: 'checkbox', value: true },
      { key: 'types', label: 'Convert numbers, booleans and null', type: 'checkbox', value: true }],
    run: async (v, out) => {
      let text = v.input || '';
      if (v.file[0]) text = await NT.readText(v.file[0]);
      if (!text.trim()) { out.innerHTML = '<p class="err">Paste CSV or choose a file.</p>'; return; }
      const rows = NT.parseCSV(text, v.delim);
      if (!rows.length) { out.innerHTML = '<p class="err">No rows found.</p>'; return; }
      const typed = s => {
        if (!v.types) return s;
        if (s === '') return null;
        if (s === 'true') return true;
        if (s === 'false') return false;
        return /^-?\d+(\.\d+)?$/.test(s) ? +s : s;
      };
      let json;
      if (v.header) {
        const [head, ...body] = rows;
        json = body.map(r => Object.fromEntries(head.map((h, i) => [h, typed(r[i] ?? '')])));
      } else json = rows.map(r => r.map(typed));
      const s = JSON.stringify(json, null, 2);
      out.innerHTML = '<p>' + (json.length) + ' records.</p>' + code(s);
      out.appendChild(btn('Download .json', () => NT.download('data.json', s, 'application/json')));
    }});

  T.push({ id: 'json-to-csv', fields: [
      { key: 'json', label: 'JSON (array of objects)', type: 'textarea', rows: 10, placeholder: '[{"name":"Ada","age":36}]' }],
    run(v, out) {
      let data;
      try { data = JSON.parse(v.json || ''); } catch (e) { out.innerHTML = '<p class="err">Invalid JSON: ' + NT.esc(e.message) + '</p>'; return; }
      if (!Array.isArray(data)) data = [data];
      const flat = obj => {
        const o = {};
        for (const [k, val] of Object.entries(obj || {})) {
          if (val && typeof val === 'object' && !Array.isArray(val)) for (const [k2, v2] of Object.entries(val)) o[k + '.' + k2] = v2;
          else o[k] = Array.isArray(val) ? val.join('|') : val;
        }
        return o;
      };
      const rows = data.map(flat);
      const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
      const csv = toCSV([cols, ...rows.map(r => cols.map(c => r[c] ?? ''))]);
      out.innerHTML = '<p>' + rows.length + ' rows, ' + cols.length + ' columns.</p>' + code(csv);
      out.appendChild(btn('Download .csv', () => NT.download('data.csv', csv, 'text/csv')));
    }});

  T.push({ id: 'yaml-json', fields: [
      { key: 'text', label: 'YAML or JSON', type: 'textarea', rows: 12, placeholder: 'name: Ada\nlanguages:\n  - en\n  - cy' },
      { key: 'dir', label: 'Direction', type: 'select', options: [['y2j', 'YAML → JSON'], ['j2y', 'JSON → YAML']] }],
    note: 'Standard block YAML is supported: mappings, sequences, scalars, quoted strings, inline [] and {}, comments. No anchors or multi-document files.',
    run(v, out) {
      const parseScalar = s => {
        const t = s.trim();
        if (/^(["']).*\1$/.test(t)) return t.slice(1, -1);
        if (t === 'null' || t === '~' || t === '') return null;
        if (t === 'true') return true;
        if (t === 'false') return false;
        if (/^-?\d+(\.\d+)?$/.test(t)) return +t;
        return t;
      };
      const yamlParse = text => {
        const lines = text.split('\n').filter(l => l.trim() && !/^\s*#/.test(l));
        let i = 0;
        const indentOf = l => l.match(/^\s*/)[0].length;
        const parseBlock = ind => {
          if (i >= lines.length) return null;
          if (/^\s*- /.test(lines[i]) || lines[i].trim() === '-') {
            const arr = [];
            while (i < lines.length && indentOf(lines[i]) === ind && /^\s*- /.test(lines[i])) {
              const rest = lines[i].trim().slice(2);
              i++;
              if (rest === '') arr.push(parseBlock(indentOf(lines[i])));
              else if (/:/.test(rest) && !/^["'\[\{]/.test(rest)) {
                // inline mapping start inside sequence item
                const obj = {};
                const [k, ...vv] = rest.split(':');
                obj[k.trim()] = parseScalar(vv.join(':'));
                while (i < lines.length && indentOf(lines[i]) > ind && !/^\s*- /.test(lines[i])) {
                  const [k2, ...v2] = lines[i].trim().split(':');
                  obj[k2.trim()] = parseScalar(v2.join(':'));
                  i++;
                }
                arr.push(obj);
              } else arr.push(parseInline(rest));
            }
            return arr;
          }
          const obj = {};
          while (i < lines.length && indentOf(lines[i]) === ind && !/^\s*- /.test(lines[i])) {
            const line = lines[i].trim();
            const m = line.match(/^([^:]+):(.*)$/);
            if (!m) throw new Error('Cannot parse line: ' + line);
            const key = m[1].trim().replace(/^["']|["']$/g, '');
            i++;
            if (m[2].trim() === '') {
              if (i < lines.length && indentOf(lines[i]) > ind) obj[key] = parseBlock(indentOf(lines[i]));
              else if (i < lines.length && /^\s*- /.test(lines[i])) obj[key] = parseBlock(indentOf(lines[i]));
              else obj[key] = null;
            } else obj[key] = parseInline(m[2].trim());
          }
          return obj;
        };
        const parseInline = s => {
          if (s.startsWith('[')) { try { return JSON.parse(s); } catch { return s; } }
          if (s.startsWith('{')) { try { return JSON.parse(s); } catch { return s; } }
          return parseScalar(s);
        };
        return parseBlock(0);
      };
      const yamlDump = (o, ind = 0) => {
        const pad = '  '.repeat(ind);
        if (Array.isArray(o)) return o.map(x => pad + '- ' + (x && typeof x === 'object' ? '\n' + yamlDump(x, ind + 1) : fmt(x))).join('\n');
        if (o && typeof o === 'object') return Object.entries(o).map(([k, x]) =>
          x && typeof x === 'object' ? pad + k + ':\n' + yamlDump(x, ind + 1) : pad + k + ': ' + fmt(x)).join('\n');
        return pad + fmt(o);
      };
      const fmt = x => x === null ? 'null' : typeof x === 'string' && /[:#\-{}\[\]&*?|>'"%@`,\n]/.test(x) ? JSON.stringify(x) : String(x);
      try {
        if (v.dir === 'y2j') {
          const parsed = yamlParse(v.text || '');
          const s = JSON.stringify(parsed, null, 2);
          out.innerHTML = code(s);
          out.appendChild(btn('Download .json', () => NT.download('data.json', s, 'application/json')));
        } else {
          const obj = JSON.parse(v.text || '');
          const s = yamlDump(obj);
          out.innerHTML = code(s);
          out.appendChild(btn('Download .yaml', () => NT.download('data.yaml', s, 'text/yaml')));
        }
      } catch (e) { out.innerHTML = '<p class="err">' + NT.esc(e.message) + '</p>'; }
    }});

  T.push({ id: 'xml-to-json', fields: [
      { key: 'text', label: 'XML', type: 'textarea', rows: 12, placeholder: '<book id="1"><title>Ada</title></book>' }],
    run(v, out) {
      let doc;
      try { doc = new DOMParser().parseFromString(v.text || '', 'text/xml'); } catch (e) { out.innerHTML = '<p class="err">' + NT.esc(e.message) + '</p>'; return; }
      if (doc.querySelector('parsererror')) { out.innerHTML = '<p class="err">Invalid XML.</p>'; return; }
      const conv = node => {
        const obj = {};
        for (const a of node.attributes || []) obj['@' + a.name] = a.value;
        const kids = [...node.children];
        if (!kids.length && !node.attributes.length) {
          const t = node.textContent.trim();
          return t === '' ? null : (t === 'true' ? true : t === 'false' ? false : /^-?\d+(\.\d+)?$/.test(t) ? +t : t);
        }
        for (const k of kids) {
          const val = conv(k);
          if (k.tagName in obj) {
            if (!Array.isArray(obj[k.tagName])) obj[k.tagName] = [obj[k.tagName]];
            obj[k.tagName].push(val);
          } else obj[k.tagName] = val;
        }
        if (!kids.length && node.textContent.trim()) obj['#text'] = node.textContent.trim();
        return obj;
      };
      const json = { [doc.documentElement.tagName]: conv(doc.documentElement) };
      const s = JSON.stringify(json, null, 2);
      out.innerHTML = code(s);
      out.appendChild(btn('Download .json', () => NT.download('data.json', s, 'application/json')));
    }});

  T.push({ id: 'excel-to-csv', fields: [
      { key: 'file', label: '.xlsx file', type: 'file', accept: '.xlsx' },
      { key: 'sheet', label: 'Sheet number (1st, 2nd…)', type: 'number', value: 1, min: 1 }],
    note: 'Works on standard .xlsx workbooks. Complex formulas export their last saved value; styles and charts are not included.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) { out.innerHTML = '<p class="err">Choose an .xlsx file.</p>'; return; }
      try {
        const u8 = new Uint8Array(await NT.readFile(f));
        // Minimal ZIP central-directory reader.
        let eo = -1;
        for (let i = u8.length - 22; i >= 0; i--) if (u8[i] === 0x50 && u8[i + 1] === 0x4B && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) { eo = i; break; }
        if (eo < 0) throw new Error('not a valid xlsx (zip) file');
        const dv = new DataView(u8.buffer);
        const n = dv.getUint16(eo + 10, true);
        let p = dv.getUint32(eo + 16, true);
        const entries = {};
        const dec = new TextDecoder();
        for (let i = 0; i < n; i++) {
          const method = dv.getUint16(p + 10, true);
          const csize = dv.getUint32(p + 20, true);
          const nlen = dv.getUint16(p + 28, true);
          const elen = dv.getUint16(p + 30, true);
          const clen = dv.getUint16(p + 32, true);
          const lho = dv.getUint32(p + 42, true);
          const name = dec.decode(u8.slice(p + 46, p + 46 + nlen));
          // local header: skip name+extra
          const lnlen = dv.getUint16(lho + 26, true), lelen = dv.getUint16(lho + 28, true);
          const start = lho + 30 + lnlen + lelen;
          const data = u8.slice(start, start + csize);
          if (method === 0) entries[name] = data;
          else if (method === 8) {
            const ds = new DecompressionStream('deflate-raw');
            const stream = new Blob([data]).stream().pipeThrough(ds);
            entries[name] = new Uint8Array(await new Response(stream).arrayBuffer());
          }
          p += 46 + nlen + elen + clen;
        }
        const xml = name => new DOMParser().parseFromString(dec.decode(entries[name]), 'text/xml');
        const wb = xml('xl/workbook.xml');
        const sheets = [...wb.getElementsByTagName('sheet')];
        const idx = Math.max(1, +v.sheet || 1) - 1;
        if (idx >= sheets.length) throw new Error('the workbook has only ' + sheets.length + ' sheet(s)');
        const sheetName = sheets[idx].getAttribute('name');
        const rels = xml('xl/_rels/workbook.xml.rels');
        const relTarget = [...rels.getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === sheets[idx].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'))?.getAttribute('Target');
        const target = relTarget ? relTarget.replace(/^\//, '') : '';
        const sheetPath = target ? (target.startsWith('xl/') ? target : 'xl/' + target) : 'xl/worksheets/sheet' + (idx + 1) + '.xml';
        const sheet = xml(sheetPath);
        const shared = entries['xl/sharedStrings.xml']
          ? [...xml('xl/sharedStrings.xml').getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join(''))
          : [];
        const colOf = ref => { let c = 0; for (const ch of ref.replace(/\d/g, '')) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; };
        const rowsOut = [];
        for (const row of sheet.getElementsByTagName('row')) {
          const cells = [];
          for (const c of row.getElementsByTagName('c')) {
            const ref = c.getAttribute('r') || '';
            const t = c.getAttribute('t');
            let val = '';
            if (t === 's') val = shared[+(c.getElementsByTagName('v')[0]?.textContent || 0)] ?? '';
            else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
            else if (t === 'b') val = c.getElementsByTagName('v')[0]?.textContent === '1' ? 'TRUE' : 'FALSE';
            else val = c.getElementsByTagName('v')[0]?.textContent ?? '';
            cells[colOf(ref)] = val;
          }
          rowsOut.push([...cells]);
        }
        const csv = toCSV(rowsOut);
        out.innerHTML = '<p>Sheet “' + NT.esc(sheetName) + '”: ' + rowsOut.length + ' rows.</p>' + code(csv);
        out.appendChild(btn('Download .csv', () => NT.download(f.name.replace(/\.xlsx$/i, '') + '-' + sheetName + '.csv', csv, 'text/csv')));
      } catch (e) { out.innerHTML = '<p class="err">' + NT.esc(e.message === 'not a valid xlsx (zip) file' ? e.message : 'Could not read this file: ' + e.message) + '</p>'; }
    }});

  T.push({ id: 'csv-viewer', fields: [
      { key: 'input', label: 'CSV (paste or upload)', type: 'textarea', rows: 8 },
      { key: 'file', label: '…or a file', type: 'file', accept: '.csv,.tsv,.txt' },
      { key: 'delim', label: 'Delimiter', type: 'select', options: [['auto', 'Auto-detect'], [',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']] },
      { key: 'size', label: 'Rows per page', type: 'select', options: [['10', '10'], ['25', '25'], ['50', '50'], ['100', '100']], value: '25' }],
    run: async (v, out, form) => {
      let text = v.input || '';
      if (v.file[0]) text = await NT.readText(v.file[0]);
      if (!text.trim()) { out.innerHTML = '<p class="err">Paste CSV or choose a file.</p>'; return; }
      const rows = NT.parseCSV(text, v.delim);
      if (!rows.length) { out.innerHTML = '<p class="err">No rows found.</p>'; return; }
      const size = +v.size;
      let page = 0;
      const pages = Math.ceil(rows.length / size);
      const draw = () => {
        const slice = rows.slice(page * size, page * size + size);
        out.innerHTML = NT.kv([['Rows', rows.length], ['Columns', Math.max(...rows.map(r => r.length))], ['Page', (page + 1) + ' / ' + pages]]) +
          '<div class="out" style="max-height:480px;overflow:auto"><table>' +
          slice.map(r => '<tr>' + r.map(c => '<td>' + NT.esc(c) + '</td>').join('') + '</tr>').join('') + '</table></div>';
        const nav = document.createElement('p');
        nav.style.marginTop = '10px';
        const prev = btn('← Prev', () => { if (page > 0) { page--; draw(); } });
        const next = btn('Next →', () => { if (page < pages - 1) { page++; draw(); } });
        nav.append(prev, next); out.appendChild(nav);
      };
      draw();
    }});

  T.push({ id: 'csv-splitter', fields: [
      { key: 'input', label: 'CSV (paste or upload)', type: 'textarea', rows: 8 },
      { key: 'file', label: '…or a file', type: 'file', accept: '.csv,.tsv,.txt' },
      { key: 'n', label: 'Rows per chunk', type: 'number', value: 500, min: 1 },
      { key: 'header', label: 'First row is a header (repeat it in each chunk)', type: 'checkbox', value: true }],
    run: async (v, out) => {
      let text = v.input || '';
      if (v.file[0]) text = await NT.readText(v.file[0]);
      if (!text.trim()) { out.innerHTML = '<p class="err">Paste CSV or choose a file.</p>'; return; }
      const rows = NT.parseCSV(text, ',');
      if (!rows.length) { out.innerHTML = '<p class="err">No rows found.</p>'; return; }
      const n = Math.max(1, +v.n);
      const body = v.header ? rows.slice(1) : rows;
      const chunks = [];
      for (let i = 0; i < body.length; i += n) chunks.push((v.header ? [rows[0]] : []).concat(body.slice(i, i + n)));
      out.innerHTML = '<p>' + chunks.length + ' chunk' + (chunks.length === 1 ? '' : 's') + ' of up to ' + n + ' rows.</p>';
      chunks.forEach((c, i) => {
        out.appendChild(btn('Download chunk ' + (i + 1) + ' (' + c.length + ' rows)', () => NT.download('chunk-' + String(i + 1).padStart(3, '0') + '.csv', toCSV(c), 'text/csv')));
      });
    }});

  T.push({ id: 'csv-dedupe', fields: [
      { key: 'input', label: 'CSV (paste or upload)', type: 'textarea', rows: 8 },
      { key: 'file', label: '…or a file', type: 'file', accept: '.csv,.tsv,.txt' },
      { key: 'key', label: 'Key column (name or 0-based index; blank = whole row)', type: 'text', placeholder: 'email' }],
    run: async (v, out) => {
      let text = v.input || '';
      if (v.file[0]) text = await NT.readText(v.file[0]);
      if (!text.trim()) { out.innerHTML = '<p class="err">Paste CSV or choose a file.</p>'; return; }
      const rows = NT.parseCSV(text, ',');
      const head = rows[0] || [];
      let keyIdx = null;
      if (v.key !== undefined && v.key !== '') {
        keyIdx = head.includes(v.key) ? head.indexOf(v.key) : +v.key;
        if (isNaN(keyIdx) || keyIdx < 0 || keyIdx >= Math.max(...rows.map(r => r.length))) { out.innerHTML = '<p class="err">Column not found: ' + NT.esc(v.key) + '</p>'; return; }
      }
      const seen = new Set();
      const kept = [];
      for (const r of rows) {
        const k = JSON.stringify(keyIdx == null ? r : r[keyIdx]);
        if (!seen.has(k)) { seen.add(k); kept.push(r); }
      }
      const removed = rows.length - kept.length;
      out.innerHTML = '<p>' + removed + ' duplicate row' + (removed === 1 ? '' : 's') + ' removed; ' + kept.length + ' remain.</p>' +
        '<div class="out" style="max-height:300px;overflow:auto"><table>' + kept.slice(0, 12).map(r => '<tr>' + r.map(c => '<td>' + NT.esc(c) + '</td>').join('') + '</tr>').join('') + '</table></div>';
      out.appendChild(btn('Download cleaned CSV', () => NT.download('deduped.csv', toCSV(kept), 'text/csv')));
    }});

  T.push({ id: 'json-validator', live: true, fields: [
      { key: 'json', label: 'JSON', type: 'textarea', rows: 12, placeholder: '{"a": 1}' }],
    run(v, out) {
      const text = v.json || '';
      if (!text.trim()) { out.innerHTML = '<p class="ok-msg">Empty input is not valid JSON — paste something.</p>'; return; }
      try {
        JSON.parse(text);
        const lines = text.split('\n').length;
        out.innerHTML = '<p class="ok-msg">Valid JSON — ' + lines + ' lines, ' + text.length.toLocaleString() + ' characters.</p>';
      } catch (e) {
        const m = /position (\d+)/.exec(e.message);
        let line = '?', col = '?', ctx = '';
        if (m) {
          const pos = +m[1];
          line = text.slice(0, pos).split('\n').length;
          col = pos - text.slice(0, pos).lastIndexOf('\n');
          ctx = text.split('\n')[line - 1] || '';
        }
        out.innerHTML = '<p class="err">' + NT.esc(e.message) + '</p>' +
          (ctx ? '<div class="out"><pre>' + NT.esc('Line ' + line + ', column ' + col + '\n' + ctx + '\n' + ' '.repeat(Math.max(0, col - 1)) + '^') + '</pre></div>' : '');
      }
    }});

  T.push({ id: 'markdown-table', live: true, fields: [
      { key: 'rows', label: 'Rows (CSV, TSV or aligned columns)', type: 'textarea', rows: 8, placeholder: 'Name, Age\nAda, 36\nAlan, 41' },
      { key: 'align', label: 'Column alignment', type: 'select', options: [['l', 'Left'], ['c', 'Centre'], ['r', 'Right']] }] ,
    run(v, out) {
      const text = v.rows || '';
      if (!text.trim()) { out.innerHTML = ''; return; }
      const rows = text.includes('\t') ? text.split('\n').map(l => l.split('\t')) : NT.parseCSV(text, 'auto');
      const w = Math.max(...rows.map(r => r.length));
      const al = v.align === 'c' ? ':-:' : v.align === 'r' ? '-:' : ':-';
      const md = [rows[0].map(c => c.trim()).join(' | '),
        Array(w).fill(al).join(' | '),
        ...rows.slice(1).map(r => Array.from({length: w}, (_, i) => (r[i] || '').trim()).join(' | '))].join('\n');
      out.innerHTML = code(md);
      out.appendChild(btn('Copy', () => navigator.clipboard.writeText(md)));
    }});

  T.push({ id: 'json-diff', fields: [
      { key: 'a', label: 'First JSON', type: 'textarea', rows: 9 },
      { key: 'b', label: 'Second JSON', type: 'textarea', rows: 9 }],
    run(v, out) {
      let A, B;
      try { A = JSON.parse(v.a || 'null'); B = JSON.parse(v.b || 'null'); }
      catch (e) { out.innerHTML = '<p class="err">Invalid JSON: ' + NT.esc(e.message) + '</p>'; return; }
      const rows = [];
      const walk = (a, b, path) => {
        const same = JSON.stringify(a) === JSON.stringify(b);
        if (same) return;
        if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) === !Array.isArray(b)) {
          const keys = [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])];
          for (const k of keys) walk(a?.[k], b?.[k], path + '.' + k);
        } else {
          if (a === undefined) rows.push(['+', path, NT.esc(JSON.stringify(b))]);
          else if (b === undefined) rows.push(['-', path, NT.esc(JSON.stringify(a))]);
          else rows.push(['~', path, NT.esc(JSON.stringify(a)) + ' → ' + NT.esc(JSON.stringify(b))]);
        }
      };
      walk(A, B, '');
      out.innerHTML = rows.length
        ? '<p>' + rows.length + ' difference' + (rows.length === 1 ? '' : 's') + ':</p><div class="out"><table><tr><th></th><th>Path</th><th>Change</th></tr>' +
          rows.map(([s, p, c]) => '<tr><td><b style="color:var(--' + (s === '+' ? 'ok' : s === '-' ? 'bad' : 'acc') + ')">' + s + '</b></td><td><code>' + NT.esc(p) + '</code></td><td>' + c + '</td></tr>').join('') + '</table></div>'
        : '<p class="ok-msg">The two documents are identical.</p>';
    }});

  T.push({ id: 'csv-column-picker', fields: [
      { key: 'input', label: 'CSV (paste or upload)', type: 'textarea', rows: 8 },
      { key: 'file', label: '…or a file', type: 'file', accept: '.csv,.tsv,.txt' },
      { key: 'cols', label: 'Columns (comma-separated names or indices)', type: 'text', placeholder: 'name, id' },
      { key: 'drop', label: 'Drop these columns instead of keeping them', type: 'checkbox' }],
    run: async (v, out) => {
      let text = v.input || '';
      if (v.file[0]) text = await NT.readText(v.file[0]);
      if (!text.trim()) { out.innerHTML = '<p class="err">Paste CSV or choose a file.</p>'; return; }
      const rows = NT.parseCSV(text, ',');
      const head = rows[0] || [];
      const wanted = (v.cols || '').split(',').map(s => s.trim()).filter(Boolean)
        .map(s => head.includes(s) ? head.indexOf(s) : +s);
      if (wanted.some(isNaN) || !wanted.length) { out.innerHTML = '<p class="err">Column list must use names from the header or numeric indices.</p>'; return; }
      const w = Math.max(...rows.map(r => r.length));
      const all = Array.from({length: w}, (_, i) => i);
      const keep = v.drop ? all.filter(i => !wanted.includes(i)) : wanted;
      const out2 = rows.map(r => keep.map(i => r[i] ?? ''));
      out.innerHTML = '<p>Keeping ' + keep.length + ' of ' + w + ' columns: ' + keep.map(i => NT.esc(head[i] ?? i)).join(', ') + '.</p>' +
        '<div class="out" style="max-height:300px;overflow:auto"><table>' + out2.slice(0, 10).map(r => '<tr>' + r.map(c => '<td>' + NT.esc(c) + '</td>').join('') + '</tr>').join('') + '</table></div>';
      out.appendChild(btn('Download CSV', () => NT.download('columns.csv', toCSV(out2), 'text/csv')));
    }});
})();
