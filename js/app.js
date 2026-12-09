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

  return {TOOL_DEFS, TOOLS: [], esc, download, readFile, readText, parseCSV, kv, msg, boot};
})();
