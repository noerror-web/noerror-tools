/* Text tools — the 15 ids from data/tools.json. */
(function () {
  const T = NT.TOOL_DEFS;
  const code = h => '<div class="out"><pre>' + NT.esc(h) + '</pre></div>';
  const btn = (label, fn) => {
    const b = document.createElement('button');
    b.className = 'ghost'; b.textContent = label; b.style.marginTop = '10px';
    b.addEventListener('click', fn);
    return b;
  };

  T.push({ id: 'word-counter', live: true, fields: [
      { key: 'text', label: 'Text', type: 'textarea', placeholder: 'Paste your text…', rows: 10 }],
    run(v, out) {
      const t = v.text || '';
      const words = t.trim() ? t.trim().split(/\s+/).length : 0;
      const sent = (t.match(/[.!?]+(\s|$)/g) || []).length;
      const para = t.trim() ? t.trim().split(/\n\s*\n/).filter(p => p.trim()).length : 0;
      out.innerHTML = NT.kv([
        ['Words', words], ['Characters', t.length],
        ['Characters (no spaces)', t.replace(/\s/g, '').length],
        ['Sentences', sent], ['Paragraphs', para],
        ['Reading time', Math.max(1, Math.ceil(words / 200)) + ' min'],
        ['Speaking time', Math.max(1, Math.ceil(words / 130)) + ' min']]);
    }});

  T.push({ id: 'case-converter', live: true, fields: [
      { key: 'text', label: 'Text', type: 'textarea', rows: 6 }],
    run(v, out) {
      const t = v.text || '';
      const cases = {
        'UPPERCASE': t.toUpperCase(),
        'lowercase': t.toLowerCase(),
        'Title Case': t.replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase()),
        'Sentence case': t.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, m => m.toUpperCase()),
        'camelCase': t.toLowerCase().replace(/[^a-z0-9]+(.)/g, (_, c) => c.toUpperCase()),
        'snake_case': t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
        'kebab-case': t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')};
      out.innerHTML = '<div class="out">' + Object.entries(cases).map(([k, val]) =>
        '<div class="kv"><span>' + NT.esc(k) + '</span><b style="max-width:60%;word-break:break-all">' + NT.esc(val || '—') + '</b></div>').join('') + '</div>';
    }});

  T.push({ id: 'remove-duplicate-lines', live: true, fields: [
      { key: 'text', label: 'Lines', type: 'textarea', rows: 10 },
      { key: 'ci', label: 'Ignore case', type: 'checkbox' },
      { key: 'trim', label: 'Ignore leading/trailing spaces', type: 'checkbox', value: true }],
    run(v, out) {
      const lines = (v.text || '').split('\n');
      const seen = new Set();
      let removed = 0;
      const kept = lines.filter(l => {
        const k = v.trim ? l.trim() : l;
        const key = v.ci ? k.toLowerCase() : k;
        if (key && seen.has(key)) { removed++; return false; }
        seen.add(key); return true;
      });
      out.innerHTML = '<p>' + removed + ' duplicate line' + (removed === 1 ? '' : 's') + ' removed.</p>' + code(kept.join('\n'));
      out.appendChild(btn('Download', () => NT.download('deduped.txt', kept.join('\n'), 'text/plain')));
    }});

  T.push({ id: 'sort-lines', live: true, fields: [
      { key: 'text', label: 'Lines', type: 'textarea', rows: 10, placeholder: 'One item per line…' },
      { key: 'mode', label: 'Sort', type: 'select', options: ['A→Z', 'Z→A', 'Length (short→long)', 'Length (long→short)', 'Numeric', 'Shuffle'] },
      { key: 'dedupe', label: 'Remove duplicates', type: 'checkbox' },
      { key: 'blank', label: 'Remove empty lines', type: 'checkbox' }],
    run(v, out) {
      let lines = (v.text || '').split('\n');
      if (v.blank) lines = lines.filter(l => l.trim());
      if (v.dedupe) lines = [...new Set(lines)];
      const m = v.mode;
      if (m === 'A→Z') lines.sort((a, b) => a.localeCompare(b));
      else if (m === 'Z→A') lines.sort((a, b) => b.localeCompare(a));
      else if (m === 'Length (short→long)') lines.sort((a, b) => a.length - b.length);
      else if (m === 'Length (long→short)') lines.sort((a, b) => b.length - a.length);
      else if (m === 'Numeric') lines.sort((a, b) => parseFloat(a) - parseFloat(b));
      else lines = lines.sort(() => Math.random() - .5);
      out.innerHTML = '<p>' + lines.length + ' lines.</p>' + code(lines.join('\n'));
    }});

  T.push({ id: 'text-diff', fields: [
      { key: 'a', label: 'Original text', type: 'textarea', rows: 9 },
      { key: 'b', label: 'Changed text', type: 'textarea', rows: 9 }],
    button: undefined, run(v, out) {
      const A = (v.a || '').split('\n'), B = (v.b || '').split('\n');
      const n = A.length, m = B.length;
      const dp = Array.from({length: n + 1}, () => new Uint16Array(m + 1));
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      const rows = [];
      let i = 0, j = 0;
      while (i < n && j < m) {
        if (A[i] === B[j]) { rows.push(['=', A[i]]); i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) rows.push(['-', A[i++]]);
        else rows.push(['+', B[j++]]);
      }
      while (i < n) rows.push(['-', A[i++]]);
      while (j < m) rows.push(['+', B[j++]]);
      const add = rows.filter(r => r[0] === '+').length, rem = rows.filter(r => r[0] === '-').length;
      out.innerHTML = '<p><b style="color:var(--ok)">+' + add + '</b> added, <b style="color:var(--bad)">−' + rem + '</b> removed.</p>' +
        '<div class="out"><pre>' + rows.map(([s, l]) => NT.esc((s === '=' ? '  ' : s + ' ') + l)).join('\n') + '</pre></div>';
    }});

  T.push({ id: 'find-replace', fields: [
      { key: 'text', label: 'Text', type: 'textarea', rows: 8 },
      { key: 'find', label: 'Find', type: 'text', placeholder: 'text or pattern' },
      { key: 'repl', label: 'Replace with', type: 'text' },
      { key: 'regex', label: 'Treat find as regex', type: 'checkbox' },
      { key: 'ci', label: 'Case-insensitive', type: 'checkbox', value: true }],
    run(v, out, form) {
      const live = () => {
        const t = form.querySelector('[data-key=text]').value;
        const find = form.querySelector('[data-key=find]').value;
        const repl = form.querySelector('[data-key=repl]').value;
        const rx = form.querySelector('[data-key=regex]').checked;
        const ci = form.querySelector('[data-key=ci]').checked;
        let n = 0, res = t;
        try {
          if (find) {
            if (rx) { res = t.replace(new RegExp(find, 'g' + (ci ? 'i' : '')), () => { n++; return repl; }); }
            else { const parts = t.split(find); n = parts.length - 1; res = parts.join(repl); }
          }
        } catch (e) { out.innerHTML = '<p class="err">' + NT.esc(e.message) + '</p>'; return; }
        out.innerHTML = '<p>' + n + ' replacement' + (n === 1 ? '' : 's') + '.</p>' + code(res);
      };
      form.addEventListener('input', live); live();
    }});

  T.push({ id: 'lorem-ipsum', fields: [
      { key: 'count', label: 'How many', type: 'number', value: 3, min: 1, max: 100 },
      { key: 'unit', label: 'Unit', type: 'select', options: ['paragraphs', 'sentences', 'words'], value: 'paragraphs' },
      { key: 'classic', label: 'Start with "Lorem ipsum dolor sit amet…"', type: 'checkbox', value: true }],
    run(v, out) {
      const W = ['lorem','ipsum','dolor','sit','amet','consectetur','adipiscing','elit','sed','do','eiusmod','tempor','incididunt','ut','labore','et','dolore','magna','aliqua','enim','ad','minim','veniam','quis','nostrud','exercitation','ullamco','laboris','nisi','aliquip','ex','ea','commodo','consequat'];
      const rnd = n => Math.floor(Math.random() * n);
      const sentence = () => { const n = 8 + rnd(12); const w = Array.from({length: n}, () => W[rnd(W.length)]); w[0] = w[0][0].toUpperCase() + w[0].slice(1); return w.join(' ') + '.'; };
      let res = '';
      if (v.unit === 'words') res = Array.from({length: +v.count}, () => W[rnd(W.length)]).join(' ');
      else if (v.unit === 'sentences') res = Array.from({length: +v.count}, sentence).join(' ');
      else res = Array.from({length: +v.count}, () => Array.from({length: 3 + rnd(3)}, sentence).join(' ')).join('\n\n');
      if (v.classic) res = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. ' + res;
      out.innerHTML = code(res);
      out.appendChild(btn('Copy', () => navigator.clipboard.writeText(res)));
      out.appendChild(btn('Download', () => NT.download('lorem.txt', res, 'text/plain')));
    }});

  T.push({ id: 'slugify', live: true, fields: [
      { key: 'text', label: 'Title', type: 'text', placeholder: '10 Blog Post Ideas You’ll Love!' },
      { key: 'sep', label: 'Separator', type: 'select', options: [['-', 'Hyphen (-)'], ['_', 'Underscore (_)']] }],
    run(v, out) {
      const map = {'à':'a','á':'a','â':'a','ä':'a','è':'e','é':'e','ê':'e','ë':'e','ì':'i','í':'i','î':'i','ï':'i','ò':'o','ó':'o','ô':'o','ö':'o','ù':'u','ú':'u','û':'u','ü':'u','ñ':'n','ç':'c','œ':'oe','æ':'ae'};
      const s = (v.text || '').toLowerCase().replace(/[à-üœæ]/g, c => map[c] || c)
        .replace(/[^a-z0-9]+/g, v.sep).replace(new RegExp('^\\' + v.sep + '+|\\' + v.sep + '+$', 'g'), '');
      out.innerHTML = NT.kv([['Slug', s || '—'], ['Length', s.length + ' characters']]);
    }});

  T.push({ id: 'markdown-to-html', live: true, fields: [
      { key: 'md', label: 'Markdown', type: 'textarea', rows: 12, placeholder: '# Heading\n\n**bold** and *italic* and [a link](https://example.com)' }],
    run(v, out) {
      let html = NT.esc(v.md || '');
      html = html.replace(/```([\s\S]*?)```/g, (_, c) => '\x01PRE' + btoa(unescape(encodeURIComponent(c))) + 'PRE\x01');
      html = html.replace(/^###### (.*)$/gm, '<h6>$1</h6>').replace(/^##### (.*)$/gm, '<h5>$1</h5>')
        .replace(/^#### (.*)$/gm, '<h4>$1</h4>').replace(/^### (.*)$/gm, '<h3>$1</h3>')
        .replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>');
      html = html.replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>');
      html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
      html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
      html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
      html = html.replace(/^[-*] (.*)$/gm, '<li>$1</li>').replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, '<ul>$1</ul>');
      html = html.replace(/^(?!<[hbuo|])(.*\S.*)$/gm, p => '<p>' + p.trim() + '</p>');
      html = html.replace(/\x01PRE(.*?)PRE\x01/g, (_, b) => '<pre>' + decodeURIComponent(escape(atob(b))) + '</pre>');
      const preview = document.createElement('div');
      preview.className = 'out'; preview.innerHTML = html;
      out.innerHTML = code(html);
      const head = document.createElement('p'); head.innerHTML = '<b>Rendered:</b>';
      out.prepend(preview); out.prepend(head);
      out.appendChild(btn('Download HTML', () => NT.download('page.html',
        '<!doctype html><meta charset="utf-8"><title>Export</title>' + html, 'text/html')));
    }});

  T.push({ id: 'html-to-markdown', live: true, fields: [
      { key: 'html', label: 'HTML', type: 'textarea', rows: 12, placeholder: '<h1>Title</h1><p>Hello <b>world</b></p>' }],
    run(v, out) {
      const doc = new DOMParser().parseFromString(v.html || '', 'text/html');
      const walk = node => {
        if (node.nodeType === 3) return node.textContent.replace(/\s+/g, ' ');
        if (node.nodeType !== 1) return '';
        const kids = Array.from(node.childNodes).map(walk).join('');
        switch (node.tagName) {
          case 'H1': return '# ' + kids + '\n\n';
          case 'H2': return '## ' + kids + '\n\n';
          case 'H3': return '### ' + kids + '\n\n';
          case 'H4': return '#### ' + kids + '\n\n';
          case 'P': case 'DIV': return kids.trim() + '\n\n';
          case 'B': case 'STRONG': return kids.trim() ? '**' + kids.trim() + '**' : '';
          case 'I': case 'EM': return kids.trim() ? '*' + kids.trim() + '*' : '';
          case 'CODE': return '`' + kids + '`';
          case 'PRE': return '```\n' + node.textContent + '\n```\n\n';
          case 'BR': return '\n';
          case 'A': return '[' + kids.trim() + '](' + node.getAttribute('href') + ')';
          case 'IMG': return '![](' + node.getAttribute('src') + ')';
          case 'LI': return '- ' + kids.trim() + '\n';
          case 'UL': case 'OL': return kids + '\n';
          case 'BLOCKQUOTE': return '> ' + kids.trim() + '\n\n';
          default: return kids;
        }
      };
      const md = walk(doc.body).replace(/\n{3,}/g, '\n\n').trim();
      out.innerHTML = code(md);
      out.appendChild(btn('Copy', () => navigator.clipboard.writeText(md)));
    }});

  T.push({ id: 'strip-line-breaks', live: true, fields: [
      { key: 'text', label: 'Wrapped text', type: 'textarea', rows: 10, placeholder: 'Paste text with hard line breaks…' },
      { key: 'paras', label: 'Keep paragraph breaks (blank lines)', type: 'checkbox', value: true }],
    run(v, out) {
      const t = v.text || '';
      const res = v.paras
        ? t.split(/\n[ \t]*\n/).map(p => p.replace(/\n[ \t]*/g, ' ')).join('\n\n')
        : t.replace(/\n[ \t]*/g, ' ');
      out.innerHTML = code(res);
      out.appendChild(btn('Copy', () => navigator.clipboard.writeText(res)));
    }});

  T.push({ id: 'reverse-text', live: true, fields: [
      { key: 'text', label: 'Text', type: 'textarea', rows: 5 },
      { key: 'mode', label: 'Reverse', type: 'select', options: ['Characters', 'Word order', 'Each word', 'Line order'] }],
    run(v, out) {
      const t = v.text || '';
      const res = v.mode === 'Word order' ? t.split(/\s+/).reverse().join(' ')
        : v.mode === 'Each word' ? t.split(/(\s+)/).map(w => [...w].reverse().join('')).join('')
        : v.mode === 'Line order' ? t.split('\n').reverse().join('\n')
        : [...t].reverse().join('');
      out.innerHTML = code(res);
      out.appendChild(btn('Copy', () => navigator.clipboard.writeText(res)));
    }});

  T.push({ id: 'number-to-words', live: true, fields: [
      { key: 'n', label: 'Number (up to trillions)', type: 'number', placeholder: '1234567' },
      { key: 'cur', label: 'As currency (…dollars and cents)', type: 'checkbox' },
      { key: 'case', label: 'Case', type: 'select', options: ['Title Case', 'lowercase', 'UPPERCASE'] }],
    run(v, out) {
      const ones = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
      const tens = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
      const under1000 = n => {
        let s = '';
        if (n >= 100) { s += ones[Math.floor(n / 100)] + ' hundred'; n %= 100; if (n) s += ' and '; }
        if (n >= 20) { s += tens[Math.floor(n / 10)]; if (n % 10) s += '-' + ones[n % 10]; }
        else if (n) s += ones[n];
        return s;
      };
      const words = num => {
        if (num < 0) return 'negative ' + words(-num);
        if (!isFinite(num) || num >= 1e15) throw new Error('Number out of range (up to 999,999,999,999,999).');
        const groups = [[1e12,'trillion'],[1e9,'billion'],[1e6,'million'],[1e3,'thousand']];
        let s = '';
        for (const [g, name] of groups) {
          if (num >= g) { s += (s ? ' ' : '') + words(Math.floor(num / g)) + ' ' + name; num %= g; }
        }
        if (num || !s) s += (s ? ' ' : '') + under1000(num);
        return s;
      };
      let txt = '';
      if (v.cur) {
        const amt = parseFloat(v.n || 0);
        const d = Math.floor(Math.abs(amt)), c = Math.round(Math.abs(amt) * 100) % 100;
        txt = words(d) + ' dollar' + (d === 1 ? '' : 's') + ' and ' + words(c) + ' cent' + (c === 1 ? '' : 's');
        if (amt < 0) txt = 'minus ' + txt;
      } else txt = words(parseInt(v.n || 0, 10));
      txt = v.case === 'lowercase' ? txt : v.case === 'UPPERCASE' ? txt.toUpperCase() :
        txt.replace(/\b\w/g, m => m.toUpperCase());
      out.innerHTML = code(txt);
      out.appendChild(btn('Copy', () => navigator.clipboard.writeText(txt)));
    }});

  T.push({ id: 'text-stats', live: true, fields: [
      { key: 'text', label: 'Text', type: 'textarea', rows: 10 },
      { key: 'stop', label: 'Ignore common words (the, a, of…)', type: 'checkbox', value: true }],
    run(v, out) {
      const STOP = new Set('the a an and or but of to in on at for with by from as is are was were be been it its this that i you he she they we not no do did so if then than'.split(' '));
      const words = (v.text || '').toLowerCase().match(/[a-z0-9']+/g) || [];
      const kept = v.stop ? words.filter(w => !STOP.has(w)) : words;
      const freq = new Map();
      kept.forEach(w => freq.set(w, (freq.get(w) || 0) + 1));
      const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
      const uniq = freq.size;
      out.innerHTML = NT.kv([
        ['Total words', words.length], ['Unique words', uniq],
        ['Lexical variety', words.length ? Math.round(uniq / words.length * 100) + '%' : '—'],
        ['Average word length', kept.length ? (kept.join('').length / kept.length).toFixed(1) : '—']]) +
        '<p style="margin:14px 0 6px"><b>Most frequent:</b></p><div class="out"><table><tr><th>Word</th><th>Count</th></tr>' +
        top.map(([w, c]) => '<tr><td>' + NT.esc(w) + '</td><td>' + c + '</td></tr>').join('') + '</table></div>';
    }});

  T.push({ id: 'invisible-chars', live: true, fields: [
      { key: 'text', label: 'Text', type: 'textarea', rows: 8, placeholder: 'Paste text that misbehaves in searches…' }],
    run(v, out) {
      const NAMES = {'\u200B':'Zero-width space','\u200C':'Zero-width non-joiner','\u200D':'Zero-width joiner','\uFEFF':'Byte-order mark','\u00A0':'Non-breaking space','\u200E':'Left-to-right mark','\u200F':'Right-to-left mark','\u202A':'LRE embed','\u202C':'PDF pop','\u2060':'Word joiner','\t':'Tab','\u00AD':'Soft hyphen'};
      const found = [];
      let i = 0;
      for (const ch of (v.text || '')) {
        if (NAMES[ch]) found.push([NAMES[ch], 'position ' + (i + 1), 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')]);
        i++;
      }
      out.innerHTML = found.length
        ? '<p>' + found.length + ' invisible or tricky character' + (found.length === 1 ? '' : 's') + ' found:</p>' +
          '<div class="out"><table><tr><th>Character</th><th>Where</th><th>Code point</th></tr>' +
          found.map(f => '<tr><td>' + f[0] + '</td><td>' + f[1] + '</td><td>' + f[2] + '</td></tr>').join('') + '</table></div>' +
          btn('Copy text with them stripped', () => navigator.clipboard.writeText((v.text || '').replace(/[\u200B\u200C\u200D\uFEFF\u2060\u00AD]/g, '')))
        : '<p class="ok-msg">No zero-width or invisible characters found.</p>';
    }});
})();
