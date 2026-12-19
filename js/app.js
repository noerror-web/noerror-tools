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

  let shellBound = false;

  function ensureShell() {
    if (shellBound) return;
    shellBound = true;
    window.addEventListener('hashchange', route);
    window.addEventListener('hashchange', () => window.scrollTo(0, 0));
    document.getElementById('q').addEventListener('input', () => {
      if (!NT.TOOLS.length) return;
      const view = document.getElementById('view');
      view.dataset.cat = 'All';
      if (location.hash && location.hash !== '#/') history.replaceState(null, '', '#/');
      route();
    });
  }

  function renderLoading(view) {
    view.setAttribute('aria-busy', 'true');
    view.innerHTML =
      '<div class="loading-state" role="status" aria-live="polite">' +
      '<span class="sr-only">Loading tools…</span>' +
      '<div class="sk sk-eyebrow" aria-hidden="true"></div>' +
      '<div class="sk sk-title" aria-hidden="true"></div>' +
      '<div class="sk sk-copy" aria-hidden="true"></div>' +
      '<div class="sk-grid" aria-hidden="true"><div class="sk sk-card"></div><div class="sk sk-card"></div><div class="sk sk-card"></div></div>' +
      '</div>';
  }

  function renderBootError(view) {
    view.removeAttribute('aria-busy');
    view.innerHTML =
      '<section class="state-panel" role="alert"><span class="eyebrow">Catalog unavailable</span>' +
      '<h1>Could not load the tools</h1>' +
      '<p>The tool catalog did not load. Check your connection and try again — your search and category will start fresh.</p>' +
      '<button class="cta" id="retry-boot" type="button">Try again</button></section>';
    view.querySelector('#retry-boot').addEventListener('click', boot);
  }

  function boot() {
    const view = document.getElementById('view');
    renderLoading(view);
    fetch('data/tools.json')
      .then(r => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(list => {
        if (!Array.isArray(list) || !list.length) throw new Error('Empty catalog');
        NT.TOOLS = list;
        document.getElementById('count').textContent = list.length + ' tools · run on your device';
        document.getElementById('foot').innerHTML =
          '<p><b>Noerror Tools</b> — ' + list.length + ' utilities across ' + new Set(list.map(t => t.category)).size +
          ' categories. Everything runs locally in your browser; your files never leave your device.</p>';
        ensureShell();
        view.removeAttribute('aria-busy');
        route();
      })
      .catch(() => renderBootError(view));
  }

  function defs() {
    const m = new Map();
    for (const d of TOOL_DEFS) m.set(d.id, d);
    return m;
  }

  const QUICK_UNITS = {
    length: {label: 'Length', units: {m: 1, km: 1000, cm: .01, mm: .001, mi: 1609.344, yd: .9144, ft: .3048, in: .0254, nmi: 1852}, from: 'km', to: 'mi'},
    mass: {label: 'Mass', units: {kg: 1, g: .001, mg: 1e-6, t: 1000, lb: .45359237, oz: .028349523, st: 6.35029318}, from: 'kg', to: 'lb'},
    volume: {label: 'Volume', units: {l: 1, ml: .001, 'm³': 1000, gal: 3.785411784, qt: .946352946, pt: .473176473, cup: .2365882365, 'fl oz': .0295735295625}, from: 'l', to: 'gal'},
    speed: {label: 'Speed', units: {'m/s': 1, 'km/h': .2777778, mph: .44704, kn: .5144444, 'ft/s': .3048}, from: 'km/h', to: 'mph'},
    temp: {label: 'Temperature', units: {'°C': 1, '°F': 1, K: 1}, from: '°C', to: '°F'},
    data: {label: 'Data', units: {B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776, bit: .125}, from: 'MB', to: 'GB'}
  };

  function isoDay(d) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function quickUnitOptions(cat, selected) {
    const g = QUICK_UNITS[cat];
    return Object.keys(g.units).map(u =>
      '<option value="' + esc(u) + '"' + (u === selected ? ' selected' : '') + '>' + esc(u) + '</option>').join('');
  }

  function convertQuickUnit(cat, from, to, x) {
    if (cat === 'temp') {
      const c = from === '°C' ? x : from === '°F' ? (x - 32) * 5 / 9 : x - 273.15;
      return to === '°C' ? c : to === '°F' ? c * 9 / 5 + 32 : c + 273.15;
    }
    const g = QUICK_UNITS[cat];
    return x * g.units[from] / g.units[to];
  }

  function quickNum(x, p) {
    if (!isFinite(x)) return '—';
    return x.toLocaleString(undefined, {maximumFractionDigits: p, minimumFractionDigits: 0});
  }

  function quickCardsHTML() {
    const today = new Date();
    const later = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30);
    const cat = 'length', g = QUICK_UNITS[cat];
    return '<section class="quick" id="quick-tasks" aria-labelledby="quick-title">' +
      '<div class="section-head"><div><span class="eyebrow">Quick tasks</span>' +
      '<h2 id="quick-title">Answers first, no setup</h2>' +
      '<p>Three everyday calculators, live as you type.</p></div></div>' +
      '<div class="quick-grid">' +
      '<article class="quick-card"><h3>Percentage calculator</h3>' +
      '<p class="q-desc">% of, is-what-% and change in one panel.</p>' +
      '<div class="q-fields">' +
      '<div class="q-field"><label for="q-pct-a">A — percent or first value</label>' +
      '<input id="q-pct-a" type="number" value="25" step="any" inputmode="decimal"></div>' +
      '<div class="q-field"><label for="q-pct-b">B — second value</label>' +
      '<input id="q-pct-b" type="number" value="200" step="any" inputmode="decimal"></div></div>' +
      '<div class="quick-out" id="q-pct-out" aria-live="polite"></div>' +
      '<a class="q-link" href="#/percentage-calculator">Open Percentage Calculator</a></article>' +
      '<article class="quick-card"><h3>Unit converter</h3>' +
      '<p class="q-desc">Live swap and precision control.</p>' +
      '<div class="q-fields">' +
      '<div class="q-field"><label for="q-unit-value">Value</label>' +
      '<input id="q-unit-value" type="number" value="1" step="any" inputmode="decimal"></div>' +
      '<div class="q-field"><label for="q-unit-cat">Measure</label><select id="q-unit-cat">' +
      Object.keys(QUICK_UNITS).map(k => '<option value="' + k + '"' + (k === cat ? ' selected' : '') + '>' + QUICK_UNITS[k].label + '</option>').join('') +
      '</select></div></div>' +
      '<div class="q-unit-row">' +
      '<div class="q-field"><label for="q-unit-from">From</label><select id="q-unit-from" data-cat="' + cat + '">' + quickUnitOptions(cat, g.from) + '</select></div>' +
      '<button type="button" class="swap-btn" id="q-unit-swap" aria-label="Swap units" title="Swap units">⇄</button>' +
      '<div class="q-field"><label for="q-unit-to">To</label><select id="q-unit-to" data-cat="' + cat + '">' + quickUnitOptions(cat, g.to) + '</select></div></div>' +
      '<div class="q-fields"><div class="q-field"><label for="q-unit-precision">Decimal places</label><select id="q-unit-precision">' +
      [0, 1, 2, 3, 4, 5, 6, 8].map(n => '<option value="' + n + '"' + (n === 4 ? ' selected' : '') + '>' + n + '</option>').join('') +
      '</select></div></div>' +
      '<div class="quick-out" id="q-unit-out" aria-live="polite"></div>' +
      '<a class="q-link" href="#/unit-converter">Open Unit Converter</a></article>' +
      '<article class="quick-card"><h3>Date difference</h3>' +
      '<p class="q-desc">Days apart with working-days count.</p>' +
      '<div class="q-fields">' +
      '<div class="q-field"><label for="q-date-a">From</label><input id="q-date-a" type="date" value="' + isoDay(today) + '"></div>' +
      '<div class="q-field"><label for="q-date-b">To</label><input id="q-date-b" type="date" value="' + isoDay(later) + '"></div></div>' +
      '<div class="quick-out" id="q-date-out" aria-live="polite"></div>' +
      '<a class="q-link" href="#/date-difference">Open Date Difference</a></article>' +
      '</div></section>';
  }

  function updateQuickPercent(view) {
    const a = parseFloat(view.querySelector('#q-pct-a').value);
    const b = parseFloat(view.querySelector('#q-pct-b').value);
    const out = view.querySelector('#q-pct-out');
    if (!isFinite(a) || !isFinite(b)) {
      out.innerHTML = '<div class="q-main">Enter two values</div>';
      return;
    }
    const pctOf = a / 100 * b;
    const isWhat = b !== 0 ? a / b * 100 : null;
    const change = a !== 0 ? (b - a) / Math.abs(a) * 100 : null;
    const changeTxt = change == null ? '—' : (change >= 0 ? '+' : '') + change.toFixed(2) + '%';
    out.innerHTML = '<div class="q-main">' + esc(a) + '% of ' + esc(b) + ' = ' +
      esc(quickNum(pctOf, 4)) + '</div>' +
      '<div class="q-sub">' + esc(a) + ' is ' + (isWhat == null ? '—' : isWhat.toFixed(2) + '%') +
      ' of ' + esc(b) + ' · change ' + esc(a) + ' → ' + esc(b) + ': ' + esc(changeTxt) + '</div>';
  }

  function updateQuickUnit(view) {
    const catEl = view.querySelector('#q-unit-cat');
    const fromEl = view.querySelector('#q-unit-from');
    const toEl = view.querySelector('#q-unit-to');
    const valEl = view.querySelector('#q-unit-value');
    const precEl = view.querySelector('#q-unit-precision');
    const out = view.querySelector('#q-unit-out');
    const cat = catEl.value, g = QUICK_UNITS[cat];
    if (fromEl.dataset.cat !== cat) {
      fromEl.dataset.cat = cat;
      fromEl.innerHTML = quickUnitOptions(cat, g.from);
      toEl.innerHTML = quickUnitOptions(cat, g.to);
    }
    const x = parseFloat(valEl.value), p = parseInt(precEl.value, 10) || 0;
    if (!isFinite(x)) {
      out.innerHTML = '<div class="q-main">Enter a value</div>';
      return;
    }
    const from = fromEl.value, to = toEl.value;
    const r = convertQuickUnit(cat, from, to, x);
    out.innerHTML = '<div class="q-main">' + esc(quickNum(x, p)) + ' ' + esc(from) + ' = ' +
      esc(quickNum(r, p)) + ' ' + esc(to) + '</div>' +
      '<div class="q-sub">Precision: ' + p + ' decimal place' + (p === 1 ? '' : 's') + '</div>';
  }

  function updateQuickDate(view) {
    const aEl = view.querySelector('#q-date-a');
    const bEl = view.querySelector('#q-date-b');
    const out = view.querySelector('#q-date-out');
    if (!aEl.value || !bEl.value) {
      out.innerHTML = '<div class="q-main">Pick two dates</div>';
      return;
    }
    const a = new Date(aEl.value + 'T00:00'), b = new Date(bEl.value + 'T00:00');
    if (isNaN(a) || isNaN(b)) {
      out.innerHTML = '<div class="q-main">Pick two valid dates</div>';
      return;
    }
    const days = Math.round(Math.abs(b - a) / 864e5);
    let work = 0;
    const cur = new Date(Math.min(a, b)), end = new Date(Math.max(a, b));
    while (cur < end) {
      const wd = cur.getDay();
      if (wd !== 0 && wd !== 6) work++;
      cur.setDate(cur.getDate() + 1);
    }
    out.innerHTML = '<div class="q-main">' + days.toLocaleString() + (days === 1 ? ' day' : ' days') + ' apart</div>' +
      '<div class="q-sub">' + work.toLocaleString() + ' working days (Mon–Fri) · ' +
      (days / 7).toFixed(1) + ' weeks</div>';
  }

  function bindQuickCards(view) {
    const pctA = view.querySelector('#q-pct-a');
    if (pctA) {
      const run = () => updateQuickPercent(view);
      for (const id of ['#q-pct-a', '#q-pct-b']) view.querySelector(id).addEventListener('input', run);
      run();
    }
    const unitVal = view.querySelector('#q-unit-value');
    if (unitVal) {
      const run = () => updateQuickUnit(view);
      for (const id of ['#q-unit-value', '#q-unit-precision']) view.querySelector(id).addEventListener('input', run);
      for (const id of ['#q-unit-cat', '#q-unit-from', '#q-unit-to']) view.querySelector(id).addEventListener('change', run);
      view.querySelector('#q-unit-swap').addEventListener('click', () => {
        const fromEl = view.querySelector('#q-unit-from'), toEl = view.querySelector('#q-unit-to');
        const tmp = fromEl.value;
        fromEl.value = toEl.value;
        toEl.value = tmp;
        run();
      });
      run();
    }
    const dateA = view.querySelector('#q-date-a');
    if (dateA) {
      const run = () => updateQuickDate(view);
      for (const id of ['#q-date-a', '#q-date-b']) view.querySelector(id).addEventListener('input', run);
      run();
    }
  }

  function route() {
    const view = document.getElementById('view');
    const hash = location.hash.replace(/^#\/?/, '');
    if (!hash) { view.dataset.cat = 'All'; return renderList(view); }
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
    const showQuick = active === 'All' && !q;
    view.innerHTML =
      '<section class="hero"><span class="eyebrow">Noerror Tools</span>' +
      '<h1>' + (NT.TOOLS || []).length + ' utility ideas, now working</h1>' +
      '<p>Pick a tool, type a value, get an answer instantly — everything runs locally in your browser, no accounts, no uploads.</p>' +
      '<div class="hero-actions"><button class="cta" id="hero-cta" type="button">Open a tool</button>' +
      '<span class="hero-meta">' + (NT.TOOLS || []).length + ' tools that run in your browser</span></div></section>' +
      (showQuick ? quickCardsHTML() : '') +
      '<div class="section-head" id="all-tools" style="padding-top:10px"><div><span class="eyebrow">All tools</span>' +
      '<h2>Browse all ' + (NT.TOOLS || []).length + ' tools</h2><p>Search or filter by category.</p></div></div>' +
      '<div class="chips" id="chips">' + cats.map(c =>
        '<button class="chip" aria-pressed="' + (c === active) + '" data-c="' + esc(c) + '">' + esc(c === 'All' ? 'All' : c) +
        ' ' + (c === 'All' ? (NT.TOOLS || []).length : counts[c]) + '</button>').join('') + '</div>' +
      (tools.length
        ? '<p style="color:var(--mut);margin:14px 0 0">' + tools.length + ' of ' + (NT.TOOLS || []).length + ' tools' + (q ? ' matching “' + esc(q) + '”' : '') + '</p><div class="grid">' + tools.map(t =>
            '<a class="card" href="#/' + t.id + '"><span class="cat">' + esc(t.category) + '</span>' +
            '<h3>' + esc(t.name) + '</h3><p>' + esc(t.description) + '</p></a>').join('') + '</div>'
        : '<div class="empty"><p>No tools match' + (q ? ' “' + esc(q) + '”' : '') + '. Try a shorter word or browse every category.</p>' +
          '<button type="button" class="ghost" id="empty-clear">Show all tools</button></div>');
    view.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
      document.getElementById('q').value = '';
      view.dataset.cat = b.dataset.c; renderList(view);
    }));
    const emptyClear = view.querySelector('#empty-clear');
    if (emptyClear) emptyClear.addEventListener('click', () => {
      document.getElementById('q').value = '';
      view.dataset.cat = 'All';
      renderList(view);
      document.getElementById('q').focus();
    });
    const cta = view.querySelector('#hero-cta');
    if (cta) cta.addEventListener('click', () => {
      const quick = view.querySelector('#quick-tasks');
      if (quick) {
        const first = quick.querySelector('input,select');
        if (first) first.focus();
      } else {
        document.getElementById('q').value = '';
        view.dataset.cat = 'All';
        renderList(view);
        const first = view.querySelector('#quick-tasks input, #quick-tasks select');
        if (first) first.focus();
      }
    });
    if (!showQuick && window.scrollY > 0) {
      const all = view.querySelector('#all-tools');
      if (all) all.scrollIntoView({block: 'start'});
    }
    if (showQuick) bindQuickCards(view);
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
    if (f.type === 'number') el.addEventListener('focus', () => el.select());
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
        : '<div class="tool-head"><span class="cat">Noerror Tools</span><h1>Tool not found</h1>' +
          '<p class="desc">That tool is not in the catalog. <a href="#/">Browse all ' + (NT.TOOLS || []).length + ' tools</a>.</p></div>');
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
      if (def.live) {
        form.addEventListener('input', go);
        form.addEventListener('change', e => { if (e.target && e.target.tagName === 'SELECT') go(); });
      }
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
