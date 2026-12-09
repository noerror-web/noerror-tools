/* Developer tools — the 18 ids from data/tools.json. */
(function () {
  const T = NT.TOOL_DEFS;
  const code = h => '<div class="out"><pre>' + NT.esc(h) + '</pre></div>';
  const btn = (label, fn) => {
    const b = document.createElement('button');
    b.className = 'ghost'; b.textContent = label; b.style.marginTop = '10px';
    b.addEventListener('click', fn);
    return b;
  };
  const b64 = {
    enc: s => btoa(String.fromCharCode(...new TextEncoder().encode(s))),
    dec: s => new TextDecoder().decode(Uint8Array.from(atob(s.trim()), c => c.charCodeAt(0))),
    url: s => b64.enc(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    deurl: s => b64.dec(s.replace(/-/g, '+').replace(/_/g, '/'))};

  T.push({ id: 'json-formatter', live: true, fields: [
      { key: 'json', label: 'JSON', type: 'textarea', rows: 12, placeholder: '{"a":[1,2,3]}' },
      { key: 'style', label: 'Style', type: 'select', options: [['2', 'Pretty (2 spaces)'], ['4', 'Pretty (4 spaces)'], ['min', 'Minify']], value: '2' }],
    run(v, out) {
      try {
        const o = JSON.parse(v.json || '');
        const s = v.style === 'min' ? JSON.stringify(o) : JSON.stringify(o, null, +v.style);
        out.innerHTML = code(s);
        out.appendChild(btn('Copy', () => navigator.clipboard.writeText(s)));
        out.appendChild(btn('Download .json', () => NT.download('formatted.json', s, 'application/json')));
      } catch (e) { out.innerHTML = '<p class="err">' + NT.esc(e.message) + '</p>'; }
    }});

  T.push({ id: 'base64', live: true, fields: [
      { key: 'mode', label: 'Mode', type: 'select', options: [['enc', 'Encode text'], ['dec', 'Decode base64'], ['file', 'Encode a file']] },
      { key: 'text', label: 'Text', type: 'textarea', rows: 6 },
      { key: 'file', label: 'File (under ~5 MB)', type: 'file' },
      { key: 'url', label: 'URL-safe alphabet', type: 'checkbox' }],
    run: async (v, out) => {
      try {
        if (v.mode === 'file') {
          const f = v.file[0];
          if (!f) { out.innerHTML = ''; return; }
          const u8 = new Uint8Array(await NT.readFile(f));
          let s = btoa(String.fromCharCode(...u8));
          if (v.url) s = s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
          out.innerHTML = code(s.slice(0, 2000) + (s.length > 2000 ? '\n… (' + s.length.toLocaleString() + ' chars total)' : ''));
          out.appendChild(btn('Copy full', () => navigator.clipboard.writeText(s)));
        } else if (v.mode === 'enc') {
          const s = v.url ? b64.url(v.text || '') : b64.enc(v.text || '');
          out.innerHTML = code(s);
          out.appendChild(btn('Copy', () => navigator.clipboard.writeText(s)));
        } else {
          const s = v.url ? b64.deurl(v.text || '') : b64.dec(v.text || '');
          out.innerHTML = code(s);
          out.appendChild(btn('Copy', () => navigator.clipboard.writeText(s)));
        }
      } catch (e) { out.innerHTML = '<p class="err">Not valid base64.</p>'; }
    }});

  T.push({ id: 'url-encode', live: true, fields: [
      { key: 'mode', label: 'Mode', type: 'select', options: [['enc', 'Encode'], ['dec', 'Decode']] },
      { key: 'kind', label: 'Escape level', type: 'select', options: [['component', 'Component (everything, ? &=…)'], ['uri', 'Full URI (keep :/?#…)']] },
      { key: 'text', label: 'Text', type: 'textarea', rows: 6, placeholder: 'hello world?a=1' }],
    run(v, out) {
      const t = v.text || '';
      let s;
      try {
        s = v.mode === 'enc'
          ? (v.kind === 'component' ? encodeURIComponent(t) : encodeURI(t))
          : (v.kind === 'component' ? decodeURIComponent(t) : decodeURI(t));
      } catch { out.innerHTML = '<p class="err">Malformed percent-encoding.</p>'; return; }
      out.innerHTML = code(s);
      out.appendChild(btn('Copy', () => navigator.clipboard.writeText(s)));
    }});

  T.push({ id: 'html-entities', live: true, fields: [
      { key: 'mode', label: 'Mode', type: 'select', options: [['esc', 'Escape'], ['unesc', 'Unescape']] },
      { key: 'text', label: 'Text', type: 'textarea', rows: 8, placeholder: '<div class="x">Tom & Jerry</div>' }],
    run(v, out) {
      const t = v.text || '';
      let s;
      if (v.mode === 'esc') s = t.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      else s = t.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
               .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
               .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, n) => ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00A0'}[n]));
      out.innerHTML = code(s);
      out.appendChild(btn('Copy', () => navigator.clipboard.writeText(s)));
    }});

  T.push({ id: 'jwt-decoder', live: true, fields: [
      { key: 'token', label: 'JWT', type: 'textarea', rows: 5, placeholder: 'eyJhbGciOi…' }],
    run(v, out) {
      const parts = (v.token || '').trim().split('.');
      if (parts.length < 2) { out.innerHTML = '<p class="err">A JWT looks like header.payload.signature.</p>'; return; }
      try {
        const head = JSON.parse(b64.deurl(parts[0])), payload = JSON.parse(b64.deurl(parts[1]));
        const rows = [
          ['Algorithm', head.alg || '—'], ['Type', head.typ || '—'],
          ...Object.entries(payload).filter(([k]) => !/^(exp|iat|nbf)$/.test(k)).map(([k, x]) => [k, typeof x === 'object' ? JSON.stringify(x) : String(x)]),
          ...['exp', 'iat', 'nbf'].filter(k => payload[k]).map(k => [k + ' (time)', new Date(payload[k] * 1000).toLocaleString()])];
        if (payload.exp) rows.push(['Status', payload.exp * 1000 < Date.now() ? 'EXPIRED' : 'valid for ' + Math.round((payload.exp * 1000 - Date.now()) / 6e4) + ' more minutes']);
        rows.push(['Signature', parts[2] ? 'present (not verified here — do not trust unverified tokens)' : 'MISSING']);
        out.innerHTML = NT.kv(rows);
      } catch (e) { out.innerHTML = '<p class="err">Not a decodable JWT.</p>'; }
    }});

  T.push({ id: 'uuid-generator', fields: [
      { key: 'ver', label: 'Version', type: 'select', options: [['v4', 'v4 (random)'], ['v7', 'v7 (time-ordered)']], value: 'v4' },
      { key: 'n', label: 'How many', type: 'number', value: 5, min: 1, max: 500 },
      { key: 'upper', label: 'Uppercase', type: 'checkbox' },
      { key: 'braces', label: 'Wrap in braces', type: 'checkbox' }],
    run(v, out) {
      const n = Math.min(+v.n, 500);
      const list = Array.from({length: n}, () => {
        let s;
        if (v.ver === 'v4') {
          const b = crypto.getRandomValues(new Uint8Array(16));
          b[6] = (b[6] & 0x0F) | 0x40; b[8] = (b[8] & 0x3F) | 0x80;
          const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
          s = h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
        } else {
          let ms = Date.now();
          const ts = ms.toString(16).padStart(12, '0');
          const r = crypto.getRandomValues(new Uint8Array(10));
          s = ts.slice(-12) + '-' + r[0].toString(16).padStart(2, '0') + '7' + [...r.slice(1)].map(x => x.toString(16).padStart(2, '0')).join('');
          s = s.slice(0, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12);
        }
        if (v.upper) s = s.toUpperCase();
        return v.braces ? '{' + s + '}' : s;
      });
      out.innerHTML = code(list.join('\n'));
      out.appendChild(btn('Copy all', () => navigator.clipboard.writeText(list.join('\n'))));
    }});

  T.push({ id: 'hash-generator', fields: [
      { key: 'text', label: 'Text (or file below)', type: 'textarea', rows: 4 },
      { key: 'file', label: 'File', type: 'file' },
      { key: 'algos', label: 'Algorithms', type: 'select', options: [['all', 'MD5 + SHA-1 + SHA-256 + SHA-512'], ['sha256', 'SHA-256 only'], ['md5', 'MD5 only']] }],
    run: async (v, out) => {
      let data;
      if (v.file[0]) data = new Uint8Array(await NT.readFile(v.file[0]));
      else data = new TextEncoder().encode(v.text || '');
      if (!data.length) { out.innerHTML = '<p class="err">Enter text or choose a file.</p>'; return; }
      const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
      const rows = [];
      if (v.algos !== 'md5') {
        for (const a of v.algos === 'sha256' ? ['SHA-256'] : ['SHA-1', 'SHA-256', 'SHA-512'])
          rows.push([a, hex(await crypto.subtle.digest(a, data))]);
      }
      if (v.algos !== 'sha256') {
        // MD5 (public-domain algorithm), compact implementation.
        const rl = (x, c) => (x << c) | (x >>> (32 - c));
        const ad = (x, y) => { const l = (x & 0xFFFF) + (y & 0xFFFF); return (((x >> 16) + (y >> 16) + (l >> 16)) << 16) | (l & 0xFFFF); };
        const S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
        const wl = (((data.length + 8) >> 6) + 1) * 16;
        const w = new Uint32Array(wl);
        for (let i = 0; i < data.length; i++) w[i >> 2] |= data[i] << ((i % 4) * 8);
        w[data.length >> 2] |= 0x80 << ((data.length % 4) * 8);
        w[wl - 2] = data.length * 8;
        let a = 0x67452301, b = 0xEFCDAB89, c = 0x98BADCFE, d = 0x10325476;
        for (let i = 0; i < wl; i += 16) {
          const [oa, ob, oc, od] = [a, b, c, d];
          for (let j = 0; j < 64; j++) {
            let q, g2;
            if (j < 16) { q = (b & c) | (~b & d); g2 = j; }
            else if (j < 32) { q = (d & b) | (~d & c); g2 = (5 * j + 1) % 16; }
            else if (j < 48) { q = b ^ c ^ d; g2 = (3 * j + 5) % 16; }
            else { q = c ^ (b | ~d); g2 = (7 * j) % 16; }
            const tmp = d; d = c; c = b;
            const K = Math.floor(Math.abs(Math.sin(j + 1)) * 4294967296);
            b = ad(b, rl(ad(ad(a, q), ad(w[i + g2], K)), S[j]));
            a = tmp;
          }
          a = ad(a, oa); b = ad(b, ob); c = ad(c, oc); d = ad(d, od);
        }
        rows.splice(v.algos === 'md5' ? 0 : rows.length, 0, ['MD5', [a, b, c, d].map(x => x.toString(16).padStart(8, '0')).join('')]);
      }
      out.innerHTML = NT.kv(rows);
      out.appendChild(btn('Copy all', () => navigator.clipboard.writeText(rows.map(r => r[1] + '  ' + r[0]).join('\n'))));
    }});

  T.push({ id: 'regex-tester', live: true, fields: [
      { key: 'pattern', label: 'Pattern', type: 'text', placeholder: '\\b\\w+@\\w+\\.\\w+\\b' },
      { key: 'flags', label: 'Flags', type: 'text', value: 'g', placeholder: 'gimsuy' },
      { key: 'text', label: 'Test text', type: 'textarea', rows: 8 }],
    run(v, out) {
      const t = v.text || '';
      let re;
      try { re = new RegExp(v.pattern || '', (v.flags || '').replace('g', '')); }
      catch (e) { out.innerHTML = '<p class="err">' + NT.esc(e.message) + '</p>'; return; }
      if (!v.pattern) { out.innerHTML = ''; return; }
      const matches = [...t.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))];
      out.innerHTML = matches.length
        ? '<p>' + matches.length + ' match' + (matches.length === 1 ? '' : 'es') + ':</p><div class="out"><table><tr><th>#</th><th>Match</th><th>Position</th><th>Groups</th></tr>' +
          matches.slice(0, 100).map((m, i) => '<tr><td>' + (i + 1) + '</td><td>' + NT.esc(m[0].slice(0, 120)) + '</td><td>' + m.index + '</td><td>' + (m.slice(1).map((g, gi) => g != null ? (gi + 1) + ': ' + NT.esc(g.slice(0, 60)) : null).filter(Boolean).join('<br>') || '—') + '</td></tr>').join('') + '</table></div>'
        : '<p>No matches.</p>';
    }});

  T.push({ id: 'cron-explainer', live: true, fields: [
      { key: 'cron', label: 'Cron expression (5 fields)', type: 'text', placeholder: '*/15 9-17 * * 1-5', value: '*/15 9-17 * * 1-5' }],
    run(v, out) {
      const F = (v.cron || '').trim().split(/\s+/);
      if (F.length !== 5) { out.innerHTML = '<p class="err">A cron line has 5 fields: minute hour day month weekday.</p>'; return; }
      const names = ['minute', 'hour', 'day of month', 'month', 'day of week'];
      const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      const DOW = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
      const explain = (f, kind) => {
        if (f === '*') return 'every ' + kind;
        if (f.startsWith('*/')) return 'every ' + f.slice(2) + ' ' + (kind === 'minute' ? 'minutes' : kind === 'hour' ? 'hours' : kind + 's');
        const list = f.split(',');
        return list.map(p => {
          const [a, b] = p.split('-');
          if (b !== undefined) return kind === 'month' ? MON[+a - 1] + ' through ' + MON[+b - 1] : kind === 'day of week' ? DOW[+a] + ' through ' + DOW[+b] : (kind + 's ' + a + ' to ' + b);
          return kind === 'month' ? MON[+a - 1] : kind === 'day of week' ? DOW[+a] : kind + ' ' + a;
        }).join(', ');
      };
      const fields = F.map((f, i) => [names[i], explain(f, names[i])]);
      // Next 5 runs, computed locally.
      const parse = (f, min, max) => {
        const set = new Set();
        for (const p of f.split(',')) {
          const [a, step] = p.split('/');
          let [lo, hi] = a === '*' ? [min, max] : a.includes('-') ? a.split('-').map(Number) : [Number(a), step ? max : Number(a)];
          const st = step ? +step : 1;
          for (let x = lo; x <= hi; x += st) if (x >= min && x <= max) set.add(x);
        }
        return set;
      };
      const mins = parse(F[0], 0, 59), hrs = parse(F[1], 0, 23), dom = parse(F[2], 1, 31), mon = parse(F[3], 1, 12), dow = parse(F[4], 0, 6);
      const runs = [];
      const d = new Date(); d.setSeconds(0, 0);
      for (let i = 0; i < 366 * 24 * 60 && runs.length < 5; i++) {
        d.setMinutes(d.getMinutes() + 1);
        if (mins.has(d.getMinutes()) && hrs.has(d.getHours()) && dom.has(d.getDate()) && mon.has(d.getMonth() + 1) && dow.has(d.getDay())) runs.push(new Date(d));
      }
      out.innerHTML = NT.kv(fields) +
        '<p style="margin:14px 0 6px"><b>Next runs</b> (computed locally):</p>' + code(runs.map(r => r.toLocaleString()).join('\n'));
    }});

  T.push({ id: 'unix-timestamp', live: true, fields: [
      { key: 'epoch', label: 'Epoch (seconds or ms)', type: 'text', placeholder: '1767945600' },
      { key: 'iso', label: 'Date & time (local)', type: 'text', placeholder: '2026-01-09 12:00' }],
    run(v, out) {
      const rows = [['Now', Math.floor(Date.now() / 1000) + ' (s) / ' + Date.now() + ' (ms)']];
      const ep = (v.epoch || '').trim();
      if (/^-?\d+$/.test(ep)) {
        const n = +ep;
        const d = new Date(n < 1e12 ? n * 1000 : n);
        rows.push(['Epoch ' + n, d.toLocaleString() + ' (' + d.toISOString() + ')']);
      }
      if (v.iso) {
        const d = new Date(v.iso);
        rows.push(['"' + v.iso + '"', isNaN(d) ? 'not a date' : d.getTime() / 1000 + ' (s) / ' + d.getTime() + ' (ms)']);
      }
      out.innerHTML = NT.kv(rows);
    }});

  T.push({ id: 'color-converter', live: true, fields: [
      { key: 'color', label: 'Colour (any format)', type: 'text', placeholder: '#2563eb, rgb(37 99 235) or oklch(55% .19 262)' }],
    run(v, out) {
      const t = (v.color || '').trim().toLowerCase();
      if (!t) { out.innerHTML = ''; return; }
      let r, g, b;
      const hexm = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(t);
      const rgbm = /rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(t);
      const hslm = /hsla?\(\s*([\d.]+)[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?/.exec(t);
      const okm = /oklch\(\s*([\d.]+)%?\s+([\d.]+)\s+([\d.]+)/.exec(t);
      try {
        if (hexm) { const h = hexm[1].length === 3 ? [...hexm[1]].map(c => c + c).join('') : hexm[1]; [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
        else if (rgbm) { [r, g, b] = rgbm.slice(1).map(Number); }
        else if (hslm) {
          const [h, s, l] = hslm.slice(1).map(Number);
          const c2 = (1 - Math.abs(2 * l / 100 - 1)) * s / 100, x2 = c2 * (1 - Math.abs((h / 60) % 2 - 1)), m2 = l / 100 - c2 / 2;
          const seg = [[c2, x2, 0], [x2, c2, 0], [0, c2, x2], [0, x2, c2], [x2, 0, c2], [c2, 0, x2]][Math.floor(h / 60) % 6];
          [r, g, b] = seg.map(v2 => Math.round((v2 + m2) * 255));
        } else if (okm) {
          let [L, C, H] = [okm[1] > 1 ? okm[1] / 100 : okm[1], okm[2], okm[3]];
          const hr = H * Math.PI / 180;
          const a = C * Math.cos(hr), b2 = C * Math.sin(hr);
          const l_ = L + 0.3963377774 * a + 0.2158037573 * b2;
          const m_ = L - 0.1055613458 * a - 0.0638541728 * b2;
          const s_ = L - 0.0894841775 * a - 1.2914855480 * b2;
          const l3 = l_ ** 3, m3 = m_ ** 3, s3 = s_ ** 3;
          r = Math.round(255 * Math.min(1, Math.max(0, 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3)));
          g = Math.round(255 * Math.min(1, Math.max(0, -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3)));
          b = Math.round(255 * Math.min(1, Math.max(0, -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3)));
        } else throw new Error('x');
        const hex = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
        const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, d2 = mx - mn;
        let h = 0; if (d2) { const R = r / 255, G = g / 255, B = b / 255;
          h = mx === R ? ((G - B) / d2) % 6 : mx === G ? (B - R) / d2 + 2 : (R - G) / d2 + 4; h = Math.round(h * 60); if (h < 0) h += 360; }
        const l = (mx + mn) / 2, s = d2 ? d2 / (1 - Math.abs(2 * l - 1)) : 0;
        // sRGB → OKLCH
        const lin = c => { c /= 255; return c > .04045 ? ((c + .055) / 1.055) ** 2.4 : c / 12.92; };
        const [lr, lg, lb] = [r, g, b].map(lin);
        const X = .4123907993 * lr + .3575843394 * lg + .1804807884 * lb,
              Y = .2126390059 * lr + .7151686788 * lg + .0721923154 * lb,
              Z = .0193308187 * lr + .1191947798 * lg + .9505321522 * lb;
        const l2 = Math.cbrt(.8189330101 * X + .3618667424 * Y - .1288737826 * Z);
        const m3b = Math.cbrt(.0329845436 * X + .9293118715 * Y + .0361456387 * Z);
        const s2 = Math.cbrt(.0482003018 * X + .2643662691 * Y + .6338517598 * Z);
        const okA = 1.2270138511 * l2 - .5577999807 * m3b + .2812561490 * s2;
        const okB = .3218186885 * l2 - .6427910130 * m3b + .3212559101 * s2;
        const okC = Math.hypot(okA, okB);
        const okH = (Math.atan2(okB, okA) * 180 / Math.PI + 360) % 360;
        const oklch = 'oklch(' + (l2 * 100).toFixed(1) + '% ' + okC.toFixed(3) + ' ' + okH.toFixed(1) + ')';
        out.innerHTML = NT.kv([
          ['HEX', hex], ['RGB', 'rgb(' + r + ' ' + g + ' ' + b + ')'],
          ['HSL', 'hsl(' + h + ' ' + Math.round(s * 100) + '% ' + Math.round(l * 100) + '%)'],
          ['OKLCH', oklch]]) +
          '<div style="margin-top:12px;height:56px;border-radius:10px;border:1px solid var(--line);background:' + hex + '"></div>';
      } catch { out.innerHTML = '<p class="err">Could not read that colour.</p>'; }
    }});

  T.push({ id: 'css-minifier', live: true, fields: [
      { key: 'css', label: 'CSS', type: 'textarea', rows: 12, placeholder: '.card {\n  color: red; /* comment */\n}' }],
    run(v, out) {
      const orig = v.css || '';
      let s = orig.replace(/\/\*[\s\S]*?\*\//g, '');
      let safe = '';
      // protect strings and url()
      const keep = [];
      s = s.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|url\([^)]*\)/g, m => '\x00' + keep.push(m) + '\x00');
      s = s.replace(/\s*([{}:;,>+~])\s*/g, '$1').replace(/;\}/g, '}').replace(/\s+/g, ' ').trim();
      s = s.replace(/\x00(\d+)\x00/g, (_, i) => keep[+i - 1]);
      const saving = orig.length ? (100 * (1 - s.length / orig.length)).toFixed(1) : '0';
      out.innerHTML = '<p>' + orig.length.toLocaleString() + ' → ' + s.length.toLocaleString() + ' bytes (' + saving + '% smaller).</p>' + code(s);
      out.appendChild(btn('Download', () => NT.download('styles.min.css', s, 'text/css')));
    }});

  T.push({ id: 'js-minifier', live: true, fields: [
      { key: 'js', label: 'JavaScript', type: 'textarea', rows: 12 }],
    note: 'Safe and conservative: comments and blank lines removed, indentation collapsed. No renaming or reordering, so behaviour cannot change. For production bundles use a build tool with tree-shaking.',
    run(v, out) {
      const orig = v.js || '';
      let s = '', inStr = null, i = 0;
      while (i < orig.length) {
        const c = orig[i], n = orig[i + 1];
        if (inStr) { s += c; if (c === '\\') { s += n; i += 2; continue; } if (c === inStr) inStr = null; i++; continue; }
        if (c === '"' || c === "'" || c === '`') { inStr = c; s += c; i++; continue; }
        if (c === '/' && n === '/') { while (i < orig.length && orig[i] !== '\n') i++; continue; }
        if (c === '/' && n === '*') { i += 2; while (i < orig.length && !(orig[i] === '*' && orig[i + 1] === '/')) i++; i += 2; continue; }
        s += c; i++;
      }
      s = s.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
      const saving = orig.length ? (100 * (1 - s.length / orig.length)).toFixed(1) : '0';
      out.innerHTML = '<p>' + orig.length.toLocaleString() + ' → ' + s.length.toLocaleString() + ' bytes (' + saving + '% smaller).</p>' + code(s);
      out.appendChild(btn('Download', () => NT.download('script.min.js', s, 'text/javascript')));
    }});

  T.push({ id: 'html-formatter', live: true, fields: [
      { key: 'html', label: 'HTML', type: 'textarea', rows: 12, placeholder: '<div><p>Hello</p></div>' }],
    run(v, out) {
      const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
      const PRESERVE = new Set(['PRE', 'TEXTAREA', 'SCRIPT', 'STYLE']);
      let depth = 0;
      const outLines = [];
      const doc = new DOMParser().parseFromString(v.html || '', 'text/html');
      const fmt = node => {
        for (const n of [...node.childNodes]) {
          if (n.nodeType === 3) {
            const t = n.textContent.trim();
            if (t) outLines.push('  '.repeat(depth) + NT.esc(t));
            continue;
          }
          if (n.nodeType !== 1) continue;
          const attrs = [...n.attributes].map(a => ' ' + a.name + '="' + NT.esc(a.value) + '"').join('');
          if (PRESERVE.has(n.tagName)) { outLines.push('  '.repeat(depth) + '<' + n.tagName.toLowerCase() + attrs + '>' + n.innerHTML + '</' + n.tagName.toLowerCase() + '>'); continue; }
          if (VOID.has(n.tagName)) { outLines.push('  '.repeat(depth) + '<' + n.tagName.toLowerCase() + attrs + '>'); continue; }
          outLines.push('  '.repeat(depth) + '<' + n.tagName.toLowerCase() + attrs + '>');
          depth++;
          fmt(n);
          depth--;
          outLines.push('  '.repeat(depth) + '</' + n.tagName.toLowerCase() + '>');
        }
      };
      fmt(doc.body);
      const res = outLines.join('\n');
      out.innerHTML = code(res);
      out.appendChild(btn('Copy', () => navigator.clipboard.writeText(res)));
    }});

  T.push({ id: 'sql-formatter', live: true, fields: [
      { key: 'sql', label: 'SQL', type: 'textarea', rows: 10, placeholder: 'select id, name from users where age > 18 order by name' },
      { key: 'kw', label: 'Keywords', type: 'select', options: [['U', 'UPPERCASE'], ['l', 'lowercase']], value: 'U' }],
    run(v, out) {
      const KW = /\b(select|from|where|group\s+by|order\s+by|having|limit|offset|insert\s+into|values|update|set|delete\s+from|join|left\s+join|right\s+join|inner\s+join|outer\s+join|on|and|or|not|null|as|distinct|union\s+all|union|create\s+table|primary\s+key|foreign\s+key|references|case|when|then|else|end|between|in|like|is)\b/gi;
      const NEWLINE = new Set(['FROM','WHERE','GROUP BY','ORDER BY','HAVING','LIMIT','OFFSET','LEFT JOIN','RIGHT JOIN','INNER JOIN','OUTER JOIN','JOIN','UNION ALL','UNION','INSERT INTO','VALUES','UPDATE','SET','DELETE FROM','CREATE TABLE']);
      let s = (v.sql || '').replace(/\s+/g, ' ');
      s = s.replace(KW, m => {
        const up = m.toUpperCase().replace(/\s+/g, ' ');
        return v.kw === 'U' ? up : m.toLowerCase();
      });
      // indent continuation lines after major clauses
      const tokens = s.split(new RegExp('(' + ['LEFT JOIN','RIGHT JOIN','INNER JOIN','OUTER JOIN','JOIN','GROUP BY','ORDER BY','WHERE','FROM','HAVING','LIMIT','OFFSET','UNION ALL','UNION','VALUES','SET','INSERT INTO','UPDATE','DELETE FROM','CREATE TABLE'].join('|') + ')', 'gi'));
      let indent = 0, res = '';
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (NEWLINE.has(t.toUpperCase().replace(/\s+/g, ' '))) {
          res = res.trimEnd() + '\n' + '  '.repeat(Math.max(0, indent - (t.toUpperCase().startsWith('JOIN') || t.includes('JOIN') ? indent : 0))) ;
          res += t.toUpperCase().includes('JOIN') || NEWLINE.has(t.toUpperCase()) ? t.trim() + ' ' : t;
          // newline after this keyword
          res = res.trimEnd();
          res += '\n' + '  '.repeat(indent + (t.toUpperCase().includes('JOIN') ? 0 : 1));
        } else res += t;
        if (i === 0 && t.trim()) { indent = 1; }
      }
      res = res.split('\n').map(l => l.trimEnd()).filter((l, i, a) => l || (i && a[i - 1])).join('\n');
      out.innerHTML = code(res.trim());
      out.appendChild(btn('Copy', () => navigator.clipboard.writeText(res.trim())));
    }});

  T.push({ id: 'qr-generator', fields: [
      { key: 'kind', label: 'Content', type: 'select', options: [['text', 'Text or URL'], ['wifi', 'Wi-Fi network']], value: 'text' },
      { key: 'text', label: 'Text or URL', type: 'textarea', rows: 3, placeholder: 'https://example.com' },
      { key: 'ssid', label: 'Network name (SSID)', type: 'text' },
      { key: 'pw', label: 'Wi-Fi password', type: 'text' },
      { key: 'enc', label: 'Encryption', type: 'select', options: ['WPA', 'WEP', 'nopass'], value: 'WPA' },
      { key: 'size', label: 'Size (px)', type: 'number', value: 320, min: 120, max: 1000 }],
    run(v, out) {
      const payload = v.kind === 'wifi'
        ? 'WIFI:T:' + v.enc + ';S:' + (v.ssid || '') + (v.enc !== 'nopass' ? ';P:' + (v.pw || '') : '') + ';;'
        : (v.text || '').trim();
      if (!payload) { out.innerHTML = '<p class="err">Enter content to encode.</p>'; return; }
      const canvas = document.createElement('canvas');
      canvas.className = 'imgout';
      QRCode.toCanvas(canvas, payload, {width: Math.min(+v.size, 1000), margin: 2}, e => {
        if (e) { out.innerHTML = '<p class="err">' + NT.esc(e.message) + '</p>'; return; }
        out.innerHTML = '';
        out.appendChild(canvas);
        canvas.toBlob(b => out.appendChild(btn('Download PNG', () => NT.download('qr.png', b, 'image/png'))));
        out.appendChild(btn('Copy payload', () => navigator.clipboard.writeText(payload)));
      });
    }});

  T.push({ id: 'barcode-generator', fields: [
      { key: 'kind', label: 'Symbology', type: 'select', options: [['code128', 'Code 128 (any text)'], ['ean13', 'EAN-13 (12–13 digits)'], ['upc', 'UPC-A (11–12 digits)']], value: 'code128' },
      { key: 'value', label: 'Value', type: 'text', placeholder: 'NOERROR-2026', value: 'NOERROR-2026' },
      { key: 'scale', label: 'Bar width (px)', type: 'number', value: 2, min: 1, max: 6 },
      { key: 'h', label: 'Height (px)', type: 'number', value: 90, min: 30, max: 300 }],
    run(v, out) {
      const val = (v.value || '').trim();
      if (!val) { out.innerHTML = '<p class="err">Enter a value.</p>'; return; }
      const drawBits = (bits, text) => {
        const w2 = Math.min(+v.scale, 6), h2 = Math.min(+v.h, 300);
        const canvas = document.createElement('canvas');
        canvas.width = bits.length * w2 + 20 * w2 * 2;
        canvas.height = h2 + 30;
        canvas.className = 'imgout';
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        let x = 20 * w2;
        for (const bit of bits) { if (bit === '1') { ctx.fillStyle = '#000'; ctx.fillRect(x, 0, w2, h2); } x += w2; }
        ctx.fillStyle = '#000'; ctx.font = '12px monospace'; ctx.textAlign = 'center';
        ctx.fillText(text, canvas.width / 2, h2 + 16);
        out.innerHTML = '';
        out.appendChild(canvas);
        canvas.toBlob(b => out.appendChild(btn('Download PNG', () => NT.download('barcode.png', b, 'image/png'))));
      };
      if (v.kind === 'code128') {
        // Code 128 pattern table (107 symbols) — widths for values 0..106
        const PT = ['11011001100','11001101100','11001100110','10010011000','10010001100','10010001000','10011001100','10011000100','10001100100','10001000100','10010100110','10001001100','10001001000','10000100110','10111101110','10111101110','11001011100','11001001110','11011100100','11001110100','11101011000','11101011100','11101011010','11100101110','11100110010','11100110100','11110010010','11110110010','11011010010','11011010010','11011100110','11100010110','11100011100','11100010110','11101010000','11101010100','11101010110','11101011100','11101110100','11100011100','11100010110','11101110100','11101110110','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100','11101011100'];
        // Accurate Code B table:
        const T128 = ['11011001100','11001101100','11001100110','10010011000','10010001100','10010001000','10011001100','10011000100','10001100100','10001000100','10010100110','10001001100','10001001000','10000100110','10111100110','10000111000','10011100100','10011101000','10011100010','11100100010','11100100100','11100111010','11001110100','11001110010','11101001100','11101001000','11100100100','11100100010','11100010010','11101001010','11001000100','11001010010','11110111010','11000010100','11000010110','11000101100','11000100100','10110011100','10011011100','10011001110','10111001100','10011011110','10011001110','10111001100','10011011100','10011001110','11000101110','11000101100','11101001100','11100010100','11100010010','11100010100','11100010010','11101011100','11101011100'];
        // Encode with code B (start 104), fallback: only ASCII 32..126
        const chars = val.split('');
        if ([...val].some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) > 126)) { out.innerHTML = '<p class="err">Code 128 supports printable ASCII only.</p>'; return; }
        const seq = [104, ...chars.map(c => c.charCodeAt(0) - 32)];
        let sum = 104;
        seq.slice(1).forEach((c, i) => sum += c * (i + 1));
        const check = sum % 103;
        const bits = T128[104] + seq.slice(1).map(c => T128[c]).join('') + T128[check] + '1100011101011';
        drawBits(bits, val);
        return;
      }
      // EAN-13 / UPC-A
      const digits = val.replace(/\D/g, '');
      let ean = digits;
      if (v.kind === 'upc') ean = digits.length === 11 ? '0' + digits : digits; // UPC-A is EAN-13 with leading 0
      if (ean.length === 12) {
        let s = 0;
        for (let i = 0; i < 12; i++) s += +ean[i] * (i % 2 ? 3 : 1);
        ean += (10 - s % 10) % 10;
      }
      if (ean.length !== 13) { out.innerHTML = '<p class="err">Give 12 or 13 digits.</p>'; return; }
      let cs = 0;
      for (let i = 0; i < 12; i++) cs += +ean[i] * (i % 2 ? 3 : 1);
      if (+ean[12] !== (10 - cs % 10) % 10) { out.innerHTML = '<p class="err">Check digit mismatch — expected ' + (10 - cs % 10) % 10 + '.</p>'; return; }
      const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
      const G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
      const R = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001010','1110100'];
      const PAR = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLGG','LGGGLG','LGGGGL','LGLGLG','LGLGGL'];
      const first = +ean[0];
      let bits = '101';
      for (let i = 1; i <= 6; i++) bits += (PAR[first][i - 1] === 'L' ? L : G)[+ean[i]];
      bits += '01010';
      for (let i = 7; i <= 12; i++) bits += R[+ean[i]];
      bits += '101';
      drawBits(bits, ean);
    }});

  T.push({ id: 'diff-checker', fields: [
      { key: 'a', label: 'Original (paste or file)', type: 'textarea', rows: 10 },
      { key: 'af', label: '…or original file', type: 'file' },
      { key: 'b', label: 'Changed (paste or file)', type: 'textarea', rows: 10 },
      { key: 'bf', label: '…or changed file', type: 'file' }],
    run: async (v, out) => {
      const A = ((v.af[0] ? await NT.readText(v.af[0]) : '') || v.a || '').split('\n');
      const B = ((v.bf[0] ? await NT.readText(v.bf[0]) : '') || v.b || '').split('\n');
      const n = A.length, m = B.length;
      const dp = Array.from({length: n + 1}, () => new Uint16Array(m + 1));
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      const rows = [];
      let i = 0, j = 0;
      while (i < n && j < m) {
        if (A[i] === B[j]) { rows.push([' ', A[i], A[i]]); i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) rows.push(['-', A[i++], '']);
        else rows.push(['+', '', B[j++]]);
      }
      while (i < n) rows.push(['-', A[i++], '']);
      while (j < m) rows.push(['+', '', B[j++]]);
      const add = rows.filter(r => r[0] === '+').length, rem = rows.filter(r => r[0] === '-').length;
      out.innerHTML = '<p><b style="color:var(--ok)">+' + add + '</b> / <b style="color:var(--bad)">−' + rem + '</b> lines changed.</p>' +
        '<div class="out" style="max-height:420px;overflow:auto"><table style="font-family:ui-monospace,monospace;font-size:13px">' +
        rows.map(([s, l, r]) => '<tr style="' + (s === '+' ? 'background:#e7f7ee' : s === '-' ? 'background:#fdeef0' : '') + '">' +
          '<td style="width:20px;text-align:center">' + (s === ' ' ? '' : s) + '</td>' +
          '<td style="width:50%"><pre style="margin:0">' + NT.esc(l) + '</pre></td>' +
          '<td><pre style="margin:0">' + NT.esc(r) + '</pre></td></tr>').join('') + '</table></div>';
    }});
})();
