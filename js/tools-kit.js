/* Shared helpers for the expanded tool modules. */
window.TK = (function () {
  const T = NT.TOOL_DEFS;
  const esc = NT.esc;

  function reg(category) {
    return (id, name, description, def) => {
      if (T.some(d => d.id === id)) throw new Error('duplicate tool id: ' + id);
      T.push(Object.assign({ id, name, category, description }, def || {}));
    };
  }

  const code = s => '<div class="out"><pre>' + esc(s) + '</pre></div>';
  const msg = (text, cls) => '<p class="' + (cls || '') + '">' + esc(text) + '</p>';
  const err = text => '<p class="err">' + esc(text) + '</p>';

  function btn(label, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ghost';
    b.textContent = label;
    b.style.marginTop = '10px';
    b.addEventListener('click', fn);
    return b;
  }

  function copyBtn(out, text, label) {
    out.appendChild(btn(label || 'Copy', () => {
      try { navigator.clipboard.writeText(typeof text === 'function' ? text() : text); } catch (e) {}
    }));
  }

  function dlBtn(out, name, data, mime) {
    out.appendChild(btn('Download ' + name, () => NT.download(name, typeof data === 'function' ? data() : data, mime || 'text/plain')));
  }

  function table(head, rows) {
    return '<div class="out"><table>' +
      (head ? '<tr>' + head.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr>' : '') +
      rows.map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') +
      '</table></div>';
  }

  function num(x, p) {
    if (!isFinite(x)) return '—';
    const d = p == null ? 4 : p;
    return Number(x.toFixed(d)).toLocaleString(undefined, { maximumFractionDigits: d });
  }

  function nums(text) {
    return (String(text || '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  }

  function lines(text) {
    return String(text == null ? '' : text).split(/\r?\n/);
  }

  function slugWords(text) {
    return String(text || '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean);
  }

  function downloadLink(name, mime, text) {
    return 'data:' + mime + ';charset=utf-8,' + encodeURIComponent(text);
  }

  return { reg, code, msg, err, btn, copyBtn, dlBtn, table, num, nums, lines, slugWords, esc };
})();
