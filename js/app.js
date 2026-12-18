/* Noerror Tools — app shell: router, form engine, shared helpers. */
window.NT = (function () {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const TOOL_DEFS = [];

  function download(name, data, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], {type: mime || 'application/octet-stream'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  const readFile = file => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error('Could not read ' + file.name));
    r.readAsArrayBuffer(file);
  });
  const readText = file => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error('Could not read ' + file.name));
    r.readAsText(file);
  });

  // RFC 4180 CSV parse: returns array of rows (arrays of strings).
  function parseCSV(text, delim) {
    const rows = [[]];
    let cur = '', inQ = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQ) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; }
        else cur += c;
      } else if (c === '"') inQ = true;
      else if (c === delim || delim === 'auto' && (c === ',' || c === ';' || c === '\t')) {
        if (delim === 'auto') { return parseCSV(text, c); }
        rows[rows.length - 1].push(cur); cur = '';
      }
      else if (c === '\n') { rows[rows.length - 1].push(cur); cur = ''; rows.push([]); }
      else if (c !== '\r') cur += c;
    }
    rows[rows.length - 1].push(cur);
    while (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') rows.pop();
    return rows;
  }

  function msg(out, text, cls) { out.innerHTML = '<p class="' + (cls || '') + '">' + esc(text) + '</p>'; }

  // Pure-JS SHA-256 fallback for origins where SubtleCrypto is unavailable (plain http).
  function sha256Hex(bytes) {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    const l = bytes.length;
    const withPad = new Uint8Array(((l + 8) >> 6) * 64 + 64);
    withPad.set(bytes);
    withPad[l] = 0x80;
    const bitLen = l * 8;
    const dv = new DataView(withPad.buffer);
    dv.setUint32(withPad.length - 8, Math.floor(bitLen / 4294967296));
    dv.setUint32(withPad.length - 4, bitLen >>> 0);
    const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const W = new Int32Array(64);
    for (let off = 0; off < withPad.length; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getInt32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  async function digestHex(algo, bytes) {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest(algo, bytes);
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    if (algo === 'SHA-256') return sha256Hex(bytes);
    throw new Error(algo + ' needs a secure (https) connection in this browser; SHA-256 works everywhere.');
  }
  function md5(data) {
    const rl = (x, c) => (x << c) | (x >>> (32 - c));
    const S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
    const K = Array.from({length: 64}, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0);
    const wl = (((data.length + 8) >> 6) + 1) * 16;
    const M = new Int32Array(wl);
    for (let i = 0; i < data.length; i++) M[i >> 2] |= data[i] << ((i % 4) * 8);
    M[data.length >> 2] |= 0x80 << ((data.length % 4) * 8);
    M[wl - 2] = data.length * 8;
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let i = 0; i < wl; i += 16) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let j = 0; j < 64; j++) {
        let F, g;
        if (j < 16) { F = (B & C) | (~B & D); g = j; }
        else if (j < 32) { F = (D & B) | (~D & C); g = (5 * j + 1) % 16; }
        else if (j < 48) { F = B ^ C ^ D; g = (3 * j + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * j) % 16; }
        const tmp = D;
        D = C; C = B;
        B = (B + rl((A + F + K[j] + M[i + g]) | 0, S[j])) | 0;
        A = tmp;
      }
      a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
    }
    const bytes = [];
    for (const x of [a0, b0, c0, d0]) for (let i = 0; i < 4; i++) bytes.push((x >>> (i * 8)) & 255);
    return bytes.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function kv(rows) {
    return '<div class="out">' + rows.map(([k, v]) =>
      '<div class="kv"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>').join('') + '</div>';
  }

  function boot() {
    fetch('data/tools.json').then(r => r.json()).then(list => {
      NT.TOOLS = list;
      document.getElementById('count').textContent = list.length + ' tools · run on your device';
      document.getElementById('foot').innerHTML =
        '<p><b>Noerror Tools</b> — ' + list.length + ' utilities across ' + new Set(list.map(t => t.category)).size +
        ' categories. Everything runs locally in your browser; your files never leave your device.</p>';
      window.addEventListener('hashchange', route);
      route();
    });
    window.addEventListener('hashchange', () => window.scrollTo(0, 0));
    document.getElementById('q').addEventListener('input', () => {
      if (!location.hash || location.hash === '#/') route();
    });
  }

  function defs() {
    const m = new Map();
    for (const d of TOOL_DEFS) m.set(d.id, d);
    return m;
  }

  function route() {
    const view = document.getElementById('view');
    const hash = location.hash.replace(/^#\/?/, '');
    if (!hash) return renderList(view);
    const id = hash.split('/')[0];
    renderTool(view, id);
  }

  function renderList(view) {
    const q = document.getElementById('q').value.trim().toLowerCase();
    const active = view.dataset.cat || 'All';
    const tools = (NT.TOOLS || []).filter(t =>
      (active === 'All' || t.category === active) &&
      (!q || (t.name + ' ' + t.description + ' ' + t.category).toLowerCase().includes(q)));
    const cats = ['All', ...new Set((NT.TOOLS || []).map(t => t.category))];
    const counts = {}; (NT.TOOLS || []).forEach(t => counts[t.category] = (counts[t.category] || 0) + 1);
    view.innerHTML =
      '<section class="hero"><h1>112 tools that run in your browser</h1>' +
      '<p>Free utilities for documents, images, text, code, media, data and everyday maths. No uploads, no accounts — your files never leave your device.</p></section>' +
      '<div class="chips" id="chips">' + cats.map(c =>
        '<button class="chip" aria-pressed="' + (c === active) + '" data-c="' + esc(c) + '">' + esc(c === 'All' ? 'All' : c) +
        ' ' + (c === 'All' ? (NT.TOOLS || []).length : counts[c]) + '</button>').join('') + '</div>' +
      (tools.length
        ? '<p style="color:var(--mut);margin:14px 0 0">' + tools.length + ' of ' + (NT.TOOLS || []).length + ' tools' + (q ? ' matching “' + esc(q) + '”' : '') + '</p><div class="grid">' + tools.map(t =>
            '<a class="card" href="#/' + t.id + '"><span class="cat">' + esc(t.category) + '</span>' +
            '<h3>' + esc(t.name) + '</h3><p>' + esc(t.description) + '</p></a>').join('') + '</div>'
        : '<p class="empty">No tools match. <a href="#/">Show all</a></p>');
    view.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
      document.getElementById('q').value = '';
      view.dataset.cat = b.dataset.c; renderList(view);
    }));
  }

  function fieldEl(f, v) {
    const wrap = document.createElement('div');
    wrap.className = 'field' + (['textarea', 'file'].includes(f.type) ? ' wide' : '');
    const lab = document.createElement('label');
    lab.textContent = f.label + (f.type === 'file' && f.multiple ? ' (multiple allowed)' : '');
    lab.htmlFor = 'f-' + f.key;
    wrap.appendChild(lab);
    let el;
    if (f.type === 'textarea') {
      el = document.createElement('textarea');
      el.rows = f.rows || 8;
      el.placeholder = f.placeholder || '';
      el.value = v != null ? v : (f.value || '');
    } else if (f.type === 'select') {
      el = document.createElement('select');
      for (const o of f.options) {
        const [val, lab2] = Array.isArray(o) ? o : [o, o];
        const op = document.createElement('option');
        op.value = val; op.textContent = lab2;
        if (String(val) === String(f.value != null ? f.value : v)) op.selected = true;
        el.appendChild(op);
      }
    } else if (f.type === 'checkbox') {
      el = document.createElement('input');
      el.type = 'checkbox';
      el.checked = v != null ? !!v : !!f.value;
      el.style.width = 'auto'; el.style.alignSelf = 'flex-start';
    } else if (f.type === 'file') {
      el = document.createElement('input');
      el.type = 'file';
      if (f.accept) el.accept = f.accept;
      if (f.multiple) el.multiple = true;
      el.dataset.multi = f.multiple ? '1' : '';
    } else {
      el = document.createElement('input');
      el.type = f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'color' ? 'color' : f.type;
      if (f.placeholder) el.placeholder = f.placeholder;
      if (f.min != null) el.min = f.min;
      if (f.max != null) el.max = f.max;
      if (f.step != null) el.step = f.step;
      if (v != null) el.value = v; else if (f.value != null) el.value = f.value;
    }
    el.id = 'f-' + f.key;
    el.dataset.key = f.key;
    wrap.appendChild(el);
    if (f.help) {
      const h = document.createElement('span');
      h.className = 'help'; h.textContent = f.help;
      wrap.appendChild(h);
    }
    return wrap;
  }

  function collect(form) {
    const v = {};
    for (const el of form.querySelectorAll('[data-key]')) {
      const k = el.dataset.key;
      if (el.type === 'file') {
        v[k] = Array.from(el.files || []);
      } else if (el.type === 'checkbox') v[k] = el.checked;
      else v[k] = el.value;
    }
    return v;
  }

  function renderTool(view, id) {
    const meta = (NT.TOOLS || []).find(t => t.id === id);
    const def = defs().get(id);
    view.innerHTML =
      '<nav class="crumbs"><a href="#/">All tools</a> / ' + esc(meta ? meta.category : 'Tool') + '</nav>' +
      (meta
        ? '<div class="tool-head"><span class="cat">' + esc(meta.category) + '</span><h1>' + esc(meta.name) + '</h1>' +
          '<p class="desc">' + esc(meta.description) + '</p></div>'
        : '<div class="tool-head"><h1>Not found</h1></div>');
    if (!meta) return;
    const panel = document.createElement('div');
    panel.className = 'panel';
    if (def && def.fields) {
      const form = document.createElement('form');
      form.className = 'fields';
      form.onsubmit = e => e.preventDefault();
      for (const f of def.fields) form.appendChild(fieldEl(f, undefined));
      panel.appendChild(form);
      const actions = document.createElement('div');
      actions.className = 'actions';
      const run = document.createElement('button');
      run.type = 'button'; run.className = 'run'; run.textContent = def.button || 'Run';
      actions.appendChild(run);
      panel.appendChild(actions);
      const out = document.createElement('div');
      out.className = 'result';
      panel.appendChild(out);
      let running = false;
      const go = async () => {
        if (running) return; running = true;
        run.disabled = true; run.textContent = 'Working…';
        try {
          out.innerHTML = '';
          await def.run(collect(form), out, form);
        } catch (e) {
          out.innerHTML = '<p class="err">' + esc(e && e.message ? e.message : String(e)) + '</p>';
        }
        run.disabled = false; run.textContent = def.button || 'Run';
        running = false;
      };
      run.addEventListener('click', go);
      if (def.live) form.addEventListener('input', go);
      view.appendChild(panel);
      if (def.live) go();
      if (def.note) {
        const n = document.createElement('p');
        n.className = 'note'; n.textContent = def.note;
        panel.appendChild(n);
      }
    } else {
      panel.innerHTML = '<p class="err">This tool is coming soon.</p>';
      view.appendChild(panel);
    }
  }

  return {TOOL_DEFS, TOOLS: [], esc, download, readFile, readText, parseCSV, kv, msg, md5, digestHex, sha256Hex, boot};
})();
