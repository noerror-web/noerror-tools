/* Safety tools — the 8 ids from data/tools.json. */
(function () {
  const T = NT.TOOL_DEFS;
  const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const code = h => '<div class="out"><pre>' + NT.esc(h) + '</pre></div>';
  const btn = (label, fn) => {
    const b = document.createElement('button');
    b.className = 'ghost'; b.textContent = label; b.style.marginTop = '10px';
    b.addEventListener('click', fn);
    return b;
  };
  const sets = {
    lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    digit: '0123456789', symbol: '!@#$%^&*()-_=+[]{};:,.<>?/~'};

  T.push({ id: 'password-generator', fields: [
      { key: 'len', label: 'Length', type: 'number', value: 20, min: 4, max: 128 },
      { key: 'upper', label: 'A–Z', type: 'checkbox', value: true },
      { key: 'lower', label: 'a–z', type: 'checkbox', value: true },
      { key: 'digit', label: '0–9', type: 'checkbox', value: true },
      { key: 'symbol', label: 'Symbols', type: 'checkbox', value: true },
      { key: 'avoid', label: 'Avoid look-alikes (0/O, 1/l/I)', type: 'checkbox' },
      { key: 'n', label: 'How many', type: 'number', value: 5, min: 1, max: 50 }],
    run(v, out) {
      let pool = ['upper', 'lower', 'digit', 'symbol'].filter(k => v[k]).map(k => sets[k]).join('');
      if (v.avoid) pool = pool.replace(/[0O1lI|]/g, '');
      if (!pool) { out.innerHTML = '<p class="err">Pick at least one character set.</p>'; return; }
      const gen = () => Array.from({length: +v.len}, () => pool[rnd(pool.length)]).join('');
      const list = Array.from({length: Math.min(+v.n, 50)}, gen);
      out.innerHTML = '<div class="out"><pre style="font-size:16px;line-height:2">' + list.map(NT.esc).join('\n') + '</pre></div>' +
        '<p class="note">Generated with crypto.getRandomValues on your device — nothing is transmitted.</p>';
      out.appendChild(btn('Copy all', () => navigator.clipboard.writeText(list.join('\n'))));
    }});

  T.push({ id: 'passphrase-maker', fields: [
      { key: 'words', label: 'Words', type: 'number', value: 5, min: 3, max: 12 },
      { key: 'sep', label: 'Separator', type: 'select', options: ['-', '.', '_', ' ', ''], value: '-' },
      { key: 'cap', label: 'Capitalise', type: 'checkbox', value: true },
      { key: 'digit', label: 'Append a random digit', type: 'checkbox', value: true },
      { key: 'n', label: 'Suggestions', type: 'number', value: 5, min: 1, max: 20 }],
    run(v, out) {
      const W = ('able acorn amber anchor apple arrow august autumn bacon badger banana basin beetle birch bison blossom bronze butter cactus camel candle canyon cedar cherry cinder cinnamon cobalt copper coral cosine cotton crimson crystal daisy dawn delta diamond dolphin dragon eagle ember emerald falcon feather fern flint forest fossil galaxy garden garnet ginger granite harbor hazel heron hollow ivory jade juniper kelp lagoon lantern lemon lilac linen lotus lunar maple marble meadow melon mentor mint morning mountain nectar needle night oak ocean olive onyx opal orbit otter owl paddle papaya pebble pepper phoenix pigeon pine planet plum pond poppy prairie quail quartz quiver rabbit river robin rocket rose saffron sailor salmon sandal satin shadow shell silver cedar sparrow spring stone summer sunset sylvan thistle thunder tiger timber topaz tortoise tulip tundra umber valley vanilla velvet violet walnut wander whale willow window winter wren yellow zebra').split(' ');
      const sep = v.sep, n = Math.min(+v.words || 5, 12);
      const make = () => {
        let p = Array.from({length: n}, () => W[rnd(W.length)]);
        if (v.cap) p = p.map(w => w[0].toUpperCase() + w.slice(1));
        let s = p.join(sep);
        if (v.digit) s += rnd(10);
        return s;
      };
      const list = Array.from({length: Math.min(+v.n, 20)}, make);
      const entropy = Math.round(n * Math.log2(W.length) + (v.digit ? Math.log2(10) : 0));
      out.innerHTML = '<div class="out"><pre style="font-size:16px;line-height:2">' + list.map(NT.esc).join('\n') + '</pre></div>' +
        NT.kv([['Word list size', W.length], ['Approx. entropy', '≈' + entropy + ' bits', ], ['Strength', entropy >= 80 ? 'Excellent' : entropy >= 60 ? 'Strong' : entropy >= 40 ? 'Decent' : 'Weak']]);
      out.appendChild(btn('Copy all', () => navigator.clipboard.writeText(list.join('\n'))));
    }});

  T.push({ id: 'password-check', live: true, fields: [
      { key: 'pw', label: 'Password to check', type: 'text', placeholder: 'Type or paste — never sent anywhere' }],
    run(v, out) {
      const p = v.pw || '';
      if (!p) { out.innerHTML = ''; return; }
      let pool = 0;
      if (/[a-z]/.test(p)) pool += 26;
      if (/[A-Z]/.test(p)) pool += 26;
      if (/\d/.test(p)) pool += 10;
      if (/[^a-zA-Z0-9]/.test(p)) pool += 33;
      const entropy = p.length * Math.log2(pool || 1);
      const guesses = Math.pow(2, entropy);
      const secs = guesses / 1e10; // 10 billion guesses/sec offline attack
      const human = secs < 1 ? 'instantly' : secs < 3600 ? Math.ceil(secs / 60) + ' minutes' :
        secs < 86400 * 365 ? Math.ceil(secs / 86400) + ' days' :
        secs < 86400 * 365 * 100 ? Math.ceil(secs / (86400 * 365)) + ' years' :
        (secs / (86400 * 365)).toExponential(2) + ' years';
      const flags = [
        [/^.{0,7}$/, 'fewer than 8 characters'],
        [/^[a-z]+$/i, 'only one case of letters'],
        [/^\d+$/, 'only digits'],
        [/(.)\1{2,}/, 'repeated characters'],
        [/^(?:password|qwerty|12345|letmein|admin|welcome|iloveyou|abc123)/i, 'a very common pattern']];
      const issues = flags.filter(([re]) => re.test(p)).map(([, t]) => t);
      out.innerHTML = NT.kv([
        ['Length', p.length], ['Character pool', pool + ' symbols'],
        ['Entropy', '≈' + entropy.toFixed(0) + ' bits'],
        ['Offline crack estimate', human]]) +
        (issues.length
          ? '<p class="err" style="margin-top:12px">Weak because it has: ' + issues.map(NT.esc).join('; ') + '.</p>'
          : '<p class="ok-msg" style="margin-top:12px">No common weak patterns detected.</p>');
    }});

  T.push({ id: 'encrypt-text', fields: [
      { key: 'text', label: 'Text', type: 'textarea', rows: 6 },
      { key: 'pw', label: 'Passphrase', type: 'text', placeholder: 'Choose a strong passphrase' },
      { key: 'mode', label: 'Mode', type: 'select', options: [['enc', 'Encrypt'], ['dec', 'Decrypt (paste a noerror:// blob)']] }],
    run: async (v, out) => {
      const pw = v.pw;
      if (!pw) { out.innerHTML = '<p class="err">Enter a passphrase.</p>'; return; }
      const enc = new TextEncoder(), dec = new TextDecoder();
      const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
      if (v.mode === 'enc') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const k = await crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256'}, key,
          {name: 'AES-GCM', length: 256}, false, ['encrypt']);
        const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, k, enc.encode(v.text || '')));
        const blob = new Uint8Array(16 + 12 + ct.length);
        blob.set(salt); blob.set(iv, 16); blob.set(ct, 28);
        const b64 = btoa(String.fromCharCode(...blob));
        out.innerHTML = '<p>Encrypted with AES-256-GCM (PBKDF2, 250k iterations). Anyone with the passphrase and this text can decrypt it.</p>' + code('noerror://' + b64);
        out.appendChild(btn('Copy', () => navigator.clipboard.writeText('noerror://' + b64)));
      } else {
        try {
          const raw = (v.text || '').replace(/^noerror:\/\//, '').trim();
          const blob = Uint8Array.from(atob(raw), c => c.charCodeAt(0));
          const salt = blob.slice(0, 16), iv = blob.slice(16, 28), ct = blob.slice(28);
          const k = await crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256'}, key,
            {name: 'AES-GCM', length: 256}, false, ['decrypt']);
          const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv}, k, ct);
          out.innerHTML = code(dec.decode(pt));
        } catch { out.innerHTML = '<p class="err">Wrong passphrase or damaged text — decryption failed.</p>'; }
      }
    }});

  T.push({ id: 'encrypt-file', fields: [
      { key: 'file', label: 'File', type: 'file' },
      { key: 'pw', label: 'Passphrase', type: 'text' },
      { key: 'mode', label: 'Mode', type: 'select', options: [['enc', 'Encrypt'], ['dec', 'Decrypt a .noerror file']] }],
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) { out.innerHTML = '<p class="err">Choose a file.</p>'; return; }
      if (!v.pw) { out.innerHTML = '<p class="err">Enter a passphrase.</p>'; return; }
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey('raw', enc.encode(v.pw), 'PBKDF2', false, ['deriveKey']);
      if (v.mode === 'enc') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const k = await crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256'}, key,
          {name: 'AES-GCM', length: 256}, false, ['encrypt']);
        const data = new Uint8Array(await NT.readFile(f));
        const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, k, data));
        const magic = enc.encode('NOERR1\0');
        const blob = new Uint8Array(magic.length + 16 + 12 + ct.length);
        blob.set(magic); blob.set(salt, magic.length); blob.set(iv, magic.length + 16); blob.set(ct, magic.length + 28);
        NT.download(f.name + '.noerror', blob, 'application/octet-stream');
        out.innerHTML = '<p class="ok-msg">' + NT.esc(f.name) + ' → <b>' + NT.esc(f.name) + '.noerror</b> (' + blob.length.toLocaleString() + ' bytes) downloaded. Keep the passphrase — there is no recovery.</p>';
      } else {
        try {
          const data = new Uint8Array(await NT.readFile(f));
          const magic = enc.encode('NOERR1\0');
          if (!data.length || [...magic].some((b, i) => data[i] !== b)) throw new Error('not a .noerror file');
          const salt = data.slice(magic.length, magic.length + 16);
          const iv = data.slice(magic.length + 16, magic.length + 28);
          const ct = data.slice(magic.length + 28);
          const k = await crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256'}, key,
            {name: 'AES-GCM', length: 256}, false, ['decrypt']);
          const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv}, k, ct);
          const name = f.name.replace(/\.noerror$/, '') || 'decrypted';
          NT.download(name, pt, 'application/octet-stream');
          out.innerHTML = '<p class="ok-msg">Decrypted and downloaded as <b>' + NT.esc(name) + '</b>.</p>';
        } catch (e) { out.innerHTML = '<p class="err">' + (e.message === 'not a .noerror file' ? e.message : 'Wrong passphrase or damaged file.') + '</p>'; }
      }
    }});

  T.push({ id: 'pin-generator', fields: [
      { key: 'len', label: 'Digits', type: 'number', value: 6, min: 3, max: 24 },
      { key: 'n', label: 'How many', type: 'number', value: 5, min: 1, max: 50 },
      { key: 'norep', label: 'No repeated digits within a PIN', type: 'checkbox' },
      { key: 'noladder', label: 'No runs like 123 or 987', type: 'checkbox', value: true }],
    run(v, out) {
      const len = Math.min(+v.len, 24), n = Math.min(+v.n, 50);
      const ok = s => (!v.norep || new Set(s).size === s.length) &&
        (!v.noladder || ![...s].some((c, i) => i < s.length - 2 &&
          (+c + 1 === +s[i + 1] && +c + 2 === +s[i + 2] || +c - 1 === +s[i + 1] && +c - 2 === +s[i + 2])));
      const pins = [];
      let guard = 0;
      while (pins.length < n && guard++ < 5000) {
        const p = Array.from({length: len}, () => rnd(10)).join('');
        if (ok(p)) pins.push(p);
      }
      if (!pins.length) { out.innerHTML = '<p class="err">Those rules are impossible at this length.</p>'; return; }
      out.innerHTML = '<div class="out"><pre style="font-size:18px;letter-spacing:.2em">' + pins.join('\n') + '</pre></div>';
      out.appendChild(btn('Copy all', () => navigator.clipboard.writeText(pins.join('\n'))));
    }});

  T.push({ id: 'random-picker', fields: [
      { key: 'items', label: 'Items (one per line)', type: 'textarea', rows: 8, placeholder: 'Alice\nBob\nCarol' },
      { key: 'draw', label: 'How many to draw', type: 'number', value: 1, min: 1 },
      { key: 'order', label: 'Draw in order (winners 1st, 2nd…)', type: 'checkbox' }],
    run(v, out) {
      const items = (v.items || '').split('\n').map(s => s.trim()).filter(Boolean);
      const n = Math.min(+v.draw || 1, items.length);
      if (!items.length) { out.innerHTML = '<p class="err">Enter some items, one per line.</p>'; return; }
      for (let i = items.length - 1; i > 0; i--) { const j = rnd(i + 1); [items[i], items[j]] = [items[j], items[i]]; }
      const picked = items.slice(0, n);
      out.innerHTML = '<div class="out"><pre style="font-size:18px">' +
        picked.map((p, i) => (v.order && n > 1 ? (i + 1) + '. ' : '') + NT.esc(p)).join('\n') + '</pre></div>' +
        '<p class="note">Shuffled with crypto.getRandomValues — each item equally likely.</p>';
    }});

  T.push({ id: 'hash-check', fields: [
      { key: 'file', label: 'Downloaded file', type: 'file' },
      { key: 'algo', label: 'Algorithm', type: 'select', options: ['SHA-256', 'SHA-1', 'SHA-384', 'SHA-512', 'MD5'], value: 'SHA-256' },
      { key: 'expect', label: 'Published checksum (to compare, optional)', type: 'text', placeholder: 'e.g. 9f86d0818…' }],
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) { out.innerHTML = '<p class="err">Choose a file.</p>'; return; }
      const buf = new Uint8Array(await NT.readFile(f));
      let hex;
      if (v.algo === 'MD5') {
        // Compact MD5 implementation (public-domain algorithm), for checksums.
        const rl = (x, c) => (x << c) | (x >>> (32 - c));
        const ad = (x, y) => { const l = (x & 0xFFFF) + (y & 0xFFFF); return (((x >> 16) + (y >> 16) + (l >> 16)) << 16) | (l & 0xFFFF); };
        const cm = (q, a, b, x, s, t) => ad(rl(ad(ad(a, q), ad(x, t)), s), b);
        const inp = buf;
        const wl = (((inp.length + 8) >> 6) + 1) * 16;
        const w = new Uint32Array(wl);
        for (let i = 0; i < inp.length; i++) w[i >> 2] |= inp[i] << ((i % 4) * 8);
        w[inp.length >> 2] |= 0x80 << ((inp.length % 4) * 8);
        w[wl - 2] = inp.length * 8;
        let a = 0x67452301, b = 0xEFCDAB89, c = 0x98BADCFE, d = 0x10325476;
        for (let i = 0; i < wl; i += 16) {
          const [oa, ob, oc, od] = [a, b, c, d];
          for (let j = 0; j < 64; j++) {
            let q, x, g2;
            if (j < 16) { q = (b & c) | (~b & d); g2 = j; }
            else if (j < 32) { q = (d & b) | (~d & c); g2 = (5 * j + 1) % 16; }
            else if (j < 48) { q = b ^ c ^ d; g2 = (3 * j + 5) % 16; }
            else { q = c ^ (b | ~d); g2 = (7 * j) % 16; }
            const tmp = d; d = c; c = b;
            const K = Math.floor(Math.abs(Math.sin(j + 1)) * 4294967296);
            b = ad(b, cm(q, a, b, w[i + g2], [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21][j], K));
            a = tmp;
          }
          a = ad(a, oa); b = ad(b, ob); c = ad(c, oc); d = ad(d, od);
        }
        hex = [a, b, c, d].map(x2 => x2.toString(16).padStart(8, '0')).join('');
      } else {
        const h = await crypto.subtle.digest(v.algo, buf);
        hex = [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
      }
      const expect = (v.expect || '').trim().toLowerCase();
      const match = expect && expect === hex;
      out.innerHTML = NT.kv([
        [v.algo + ' of ' + f.name, hex],
        ['File size', buf.length.toLocaleString() + ' bytes'],
        ...(expect ? [['Matches published checksum', match ? 'YES ✓' : 'NO — do not trust this file']] : [])]);
      out.appendChild(btn('Copy checksum', () => navigator.clipboard.writeText(hex)));
    }});
})();
