/* Extra safety and privacy tools: OTP, hashing, secure randomness, validators and masking. */
(function () {
  const add = TK.reg('Safety');
  const code = TK.code, err = TK.err, copyBtn = TK.copyBtn;
  const outText = (out, text) => { out.innerHTML = code(text); if (text) copyBtn(out, text); };
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 6, value: value == null ? '' : value });
  const IN = (value, key, label, type) => ({ key: key || 'text', label: label || 'Text', type: type || 'text', value: value == null ? '' : value });
  const SEL = (value, key, label, options) => ({ key: key || 'mode', label: label || 'Mode', type: 'select', value: value, options: options.map(o => Array.isArray(o) ? o : [o, o]) });
  const NUM = (value, key, label, extra) => Object.assign({ key: key || 'value', label: label || 'Value', type: 'number', value: value == null ? 1 : value, step: 1 }, extra || {});
  const rand = n => { const a = new Uint8Array(n); if (self.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256); return a; };
  const rotl = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
  function sha1(bytes) {
    const total = Math.ceil((bytes.length + 9) / 64) * 64, buf = new Uint8Array(total); buf.set(bytes); buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer), ml = bytes.length * 8; dv.setUint32(total - 8, Math.floor(ml / 4294967296), false); dv.setUint32(total - 4, ml >>> 0, false);
    let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;
    for (let off = 0; off < total; off += 64) {
      const w = new Uint32Array(80); for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 80; i++) w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let i = 0; i < 80; i++) {
        let f, k;
        if (i < 20) { f = (b & c) | (~b & d); k = 0x5A827999; } else if (i < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; } else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; } else { f = b ^ c ^ d; k = 0xCA62C1D6; }
        const t = (rotl(a, 5) + f + e + k + w[i]) >>> 0; e = d; d = c; c = rotl(b, 30); b = a; a = t;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    const out = new Uint8Array(20), o = new DataView(out.buffer); o.setUint32(0, h0); o.setUint32(4, h1); o.setUint32(8, h2); o.setUint32(12, h3); o.setUint32(16, h4); return out;
  }
  function hmacSha1(key, msg) {
    if (key.length > 64) key = sha1(key); const k = new Uint8Array(64); k.set(key);
    const ip = new Uint8Array(64 + msg.length), op = new Uint8Array(64 + 20);
    for (let i = 0; i < 64; i++) { ip[i] = k[i] ^ 0x36; op[i] = k[i] ^ 0x5c; }
    ip.set(msg, 64); op.set(sha1(ip), 64); return sha1(op);
  }
  const A32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  function b32encode(bytes) {
    let bits = ''; for (const b of bytes) bits += b.toString(2).padStart(8, '0');
    let r = ''; for (let i = 0; i < bits.length; i += 5) r += A32[parseInt((bits.slice(i, i + 5) + '00000').slice(0, 5), 2)];
    return r;
  }
  function b32decode(s) {
    const t = String(s || '').toUpperCase().replace(/[\s=-]/g, ''); if (!t || [...t].some(c => A32.indexOf(c) < 0)) throw new Error('Invalid Base32 secret.');
    let bits = ''; for (const c of t) bits += A32.indexOf(c).toString(2).padStart(5, '0');
    const bytes = []; for (let i = 0; i + 7 < bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2)); return new Uint8Array(bytes);
  }
  function totpCode(key, time, digits, step) {
    const counter = Math.floor(time / step), buf = new ArrayBuffer(8), dv = new DataView(buf);
    dv.setUint32(0, Math.floor(counter / 4294967296), false); dv.setUint32(4, counter >>> 0, false);
    const h = hmacSha1(key, new Uint8Array(buf)), off = h[h.length - 1] & 0xf;
    const bin = ((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
    return String(bin % Math.pow(10, digits)).padStart(digits, '0');
  }
  const b64 = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
  const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');

  add('totp-generator', 'TOTP Authenticator Codes', 'Generate a 6- or 8-digit time-based one-time password from a Base32 secret.', {
    fields: [IN('JBSWY3DPEHPK3PXP', 'secret', 'Base32 secret'), SEL('6', 'digits', 'Digits', [['6', '6 digits'], ['8', '8 digits']]), IN('', 'time', 'Unix time (blank = now)')],
    run(v, out) {
      try {
        const key = b32decode(v.secret), t = v.time && String(v.time).trim() ? parseInt(v.time, 10) : Math.floor(Date.now() / 1000);
        if (!isFinite(t)) { out.innerHTML = err('Timestamp must be a Unix time in seconds.'); return; }
        const d = v.digits === '8' ? 8 : 6, codev = totpCode(key, t, d, 30), left = 30 - (t % 30);
        out.innerHTML = code(codev) + NT.kv([['Code', codev], ['Valid for', left + ' more seconds'], ['Time step', '30 seconds'], ['Algorithm', 'HMAC-SHA1 (RFC 6238)']]);
        copyBtn(out, codev);
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('totp-secret-generator', 'TOTP Secret Generator', 'Generate a random Base32 secret for two-factor authentication apps.', {
    fields: [NUM(20, 'bytes', 'Secret size (bytes)', { min: 10, max: 64 }), IN('Noerror Tools', 'label', 'Account label')],
    run(v, out) {
      const n = Math.max(10, Math.min(64, Math.floor(+v.bytes || 20))), secret = b32encode(rand(n));
      const uri = 'otpauth://totp/' + encodeURIComponent(v.label || 'Account') + '?secret=' + secret + '&issuer=' + encodeURIComponent(v.label || 'Account');
      out.innerHTML = code(secret) + NT.kv([['Base32 secret', secret], ['Strength', n * 8 + ' bits']]) + code(uri);
      copyBtn(out, secret);
    }
  });
  add('totp-checker', 'TOTP Code Checker', 'Check a one-time code against a Base32 secret with a ±1 step window.', {
    fields: [IN('JBSWY3DPEHPK3PXP', 'secret', 'Base32 secret'), IN('123456', 'code', 'Code to check'), IN('', 'time', 'Unix time (blank = now)')],
    run(v, out) {
      try {
        const key = b32decode(v.secret), now = v.time && String(v.time).trim() ? parseInt(v.time, 10) : Math.floor(Date.now() / 1000);
        if (!isFinite(now)) { out.innerHTML = err('Timestamp must be a Unix time in seconds.'); return; }
        const codev = String(v.code || '').replace(/\D/g, ''); if (!codev) { out.innerHTML = err('Enter the code to check.'); return; }
        const digits = codev.length === 8 ? 8 : 6; let matched = null;
        for (const delta of [0, -1, 1]) { if (totpCode(key, now + delta * 30, digits, 30) === codev) { matched = delta; break; } }
        out.innerHTML = NT.kv([['Result', matched === null ? 'Does not match' : 'Valid ✓' + (matched ? ' (within ' + matched + ' step)' : '')], ['Current code', totpCode(key, now, digits, 30)], ['Window', '±1 step (30 seconds each)']]);
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });

  add('hmac-generator', 'HMAC Generator', 'Create an HMAC signature for a message with a secret key.', {
    fields: [TA('Hello world', 'text', 'Message'), IN('secret-key', 'key', 'Secret key'), SEL('SHA-256', 'hash', 'Hash algorithm', ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'])],
    run: async function (v, out) {
      if (!(window.crypto && crypto.subtle)) { out.innerHTML = err('HMAC needs a secure (https) connection in this browser.'); return; }
      const enc = new TextEncoder(), key = await crypto.subtle.importKey('raw', enc.encode(v.key || ''), { name: 'HMAC', hash: v.hash || 'SHA-256' }, false, ['sign']);
      const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(v.text || '')));
      const h = hex(sig);
      out.innerHTML = code(h) + NT.kv([['Algorithm', 'HMAC-' + (v.hash || 'SHA-256')], ['Hex', h], ['Base64', b64(sig)], ['Bytes', sig.length]]);
      copyBtn(out, h);
    }
  });
  add('pbkdf2-key-derivation', 'PBKDF2 Key Derivation', 'Derive a password-based key with PBKDF2 for storage or encryption.', {
    fields: [IN('correct horse battery staple', 'password', 'Password'), IN('noerror-salt', 'salt', 'Salt'), NUM(100000, 'iter', 'Iterations', { min: 1000, max: 2000000 }), SEL('SHA-256', 'hash', 'Hash', ['SHA-256', 'SHA-512'])],
    run: async function (v, out) {
      if (!(window.crypto && crypto.subtle)) { out.innerHTML = err('PBKDF2 needs a secure (https) connection in this browser.'); return; }
      const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(v.password || ''), 'PBKDF2', false, ['deriveBits']);
      const iter = Math.max(1000, Math.min(2000000, Math.floor(+v.iter || 100000)));
      const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(v.salt || ''), iterations: iter, hash: v.hash || 'SHA-256' }, base, 256));
      const h = hex(bits);
      out.innerHTML = code(h) + NT.kv([['Derived key (hex)', h], ['Base64', b64(bits)], ['Length', '256 bits'], ['Iterations', iter], ['Hash', v.hash || 'SHA-256']]);
      copyBtn(out, h);
    }
  });

  add('random-token-generator', 'Random Token Generator', 'Create cryptographically random tokens for keys, sessions and IDs.', {
    fields: [NUM(32, 'len', 'Length', { min: 4, max: 256 }), SEL('hex', 'kind', 'Format', [['hex', 'Hex'], ['base64url', 'Base64URL'], ['alnum', 'Letters and digits'], ['alpha', 'Letters only']]), NUM(1, 'count', 'How many', { min: 1, max: 50 })],
    run(v, out) {
      const n = Math.max(4, Math.min(256, Math.floor(+v.len || 32))), count = Math.max(1, Math.min(50, Math.floor(+v.count || 1)));
      const sets = { hex: '0123456789abcdef', alnum: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', alpha: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz' };
      const list = [];
      for (let k = 0; k < count; k++) {
        if (v.kind === 'base64url') { const bytes = rand(Math.ceil(n * 3 / 4)); list.push(b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, n)); }
        else { const chars = sets[v.kind] || sets.hex, bytes = rand(n * 2), lim = 256 - (256 % chars.length); let r = ''; for (let i = 0; i < bytes.length && r.length < n; i++) if (bytes[i] < lim) r += chars[bytes[i] % chars.length]; list.push(r); }
      }
      outText(out, list.join('\n'));
    }
  });
  add('secure-shuffle', 'Secure List Shuffle', 'Shuffle lines using a cryptographically random Fisher–Yates shuffle.', {
    fields: [TA('Ada\nAlan\nGrace\nLinus\nMira')],
    run(v, out) {
      const a = String(v.text || '').split(/\r?\n/).filter(l => l.length); const r = rand(a.length * 4); let k = 0;
      for (let i = a.length - 1; i > 0; i--) { const j = r[k++ % r.length] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
      outText(out, a.join('\n'));
    }
  });
  add('recovery-codes-generator', 'Recovery Codes Generator', 'Generate a set of one-time backup codes for account recovery.', {
    fields: [NUM(8, 'count', 'Number of codes', { min: 1, max: 50 }), NUM(10, 'len', 'Characters per code', { min: 6, max: 24, step: 2 }), SEL('dash', 'fmt', 'Format', [['dash', 'ABCDE-FGHIJ'], ['plain', 'ABCDEFGHIJ']])],
    run(v, out) {
      const n = Math.max(1, Math.min(50, Math.floor(+v.count || 8))), len = Math.max(6, Math.min(24, Math.floor(+v.len || 10))), chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', codes = [];
      for (let k = 0; k < n; k++) { const bytes = rand(len * 2); let r = ''; const lim = 256 - (256 % chars.length); for (let i = 0; i < bytes.length && r.length < len; i++) if (bytes[i] < lim) r += chars[bytes[i] % chars.length]; if (v.fmt === 'dash') r = r.slice(0, Math.floor(len / 2)) + '-' + r.slice(Math.floor(len / 2)); codes.push(r); }
      outText(out, codes.join('\n'));
    }
  });
  add('aes-key-generator', 'Encryption Key Generator', 'Generate a random AES key and matching IV with Hex and Base64 output.', {
    fields: [SEL('256', 'bits', 'Key size', [['128', 'AES-128 (128-bit)'], ['192', 'AES-192 (192-bit)'], ['256', 'AES-256 (256-bit)']])],
    run(v, out) {
      const bits = parseInt(v.bits, 10) || 256, key = rand(bits / 8), iv = rand(12);
      out.innerHTML = NT.kv([['AES key (hex)', hex(key)], ['AES key (Base64)', b64(key)], ['Key size', bits + ' bits'], ['IV (12 bytes, hex)', hex(iv)], ['IV (Base64)', b64(iv)]]) + '<p class="note">Generated locally with your browser’s secure random generator.</p>';
    }
  });
  add('secure-random-number', 'Secure Random Number', 'Pick an unbiased random whole number in a chosen range.', {
    fields: [NUM(1, 'min', 'Minimum'), NUM(100, 'max', 'Maximum'), NUM(1, 'count', 'How many', { min: 1, max: 100 })],
    run(v, out) {
      const a = Math.ceil(+v.min || 0), b = Math.floor(+v.max || 0); if (b < a) { out.innerHTML = err('Maximum must be greater than or equal to minimum.'); return; }
      const span = b - a + 1, count = Math.max(1, Math.min(100, Math.floor(+v.count || 1))), res = [];
      for (let k = 0; k < count; k++) {
        if (span > 4294967296) { const hi = rand(4), lo = rand(4); const dv = new DataView(hi.buffer); const x = ((dv.getUint32(0) * 4294967296) + new DataView(lo.buffer).getUint32(0)) % span; res.push(a + x); continue; }
        const lim = Math.floor(4294967296 / span) * span; let x;
        do { const d = rand(4); x = new DataView(d.buffer).getUint32(0); } while (x >= lim);
        res.push(a + x % span);
      }
      outText(out, res.join('\n'));
    }
  });
})();

(function () {
  const add = TK.reg('Safety');
  const code = TK.code, err = TK.err, copyBtn = TK.copyBtn;
  const outText = (out, text) => { out.innerHTML = code(text); if (text) copyBtn(out, text); };
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 6, value: value == null ? '' : value });
  const IN = (value, key, label, type) => ({ key: key || 'text', label: label || 'Text', type: type || 'text', value: value == null ? '' : value });
  const SEL = (value, key, label, options) => ({ key: key || 'mode', label: label || 'Mode', type: 'select', value: value, options: options.map(o => Array.isArray(o) ? o : [o, o]) });
  const NUM = (value, key, label, extra) => Object.assign({ key: key || 'value', label: label || 'Value', type: 'number', value: value == null ? 1 : value, step: 1 }, extra || {});
  const rand = n => { const a = new Uint8Array(n); if (self.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256); return a; };
  const luhnOk = digits => { let sum = 0, dbl = false; for (let i = digits.length - 1; i >= 0; i--) { let d = +digits[i]; if (dbl) { d *= 2; if (d > 9) d -= 9; } sum += d; dbl = !dbl; } return sum % 10 === 0; };
  const luhnCheck = digits => { let sum = 0, dbl = true; for (let i = digits.length - 1; i >= 0; i--) { let d = +digits[i]; if (dbl) { d *= 2; if (d > 9) d -= 9; } sum += d; dbl = !dbl; } return (10 - sum % 10) % 10; };

  add('luhn-validator', 'Card Number Validator (Luhn)', 'Validate a card-like number with the Luhn checksum and identify the brand.', {
    fields: [IN('4242 4242 4242 4242', 'text', 'Card number')],
    run(v, out) {
      const digits = String(v.text || '').replace(/\D/g, ''); if (digits.length < 12 || digits.length > 19) { out.innerHTML = err('Enter 12 to 19 digits.'); return; }
      const brand = /^4/.test(digits) ? 'Visa' : /^(5[1-5]|2(2[2-9]|[3-6]|7[01]|720))/.test(digits) ? 'Mastercard' : /^3[47]/.test(digits) ? 'American Express' : /^6(011|5)/.test(digits) ? 'Discover' : /^3(0[0-5]|[68])/.test(digits) ? 'Diners Club' : /^35/.test(digits) ? 'JCB' : 'Unknown';
      out.innerHTML = NT.kv([['Luhn valid?', luhnOk(digits) ? 'YES ✓' : 'NO'], ['Brand', brand], ['Length', digits.length + ' digits'], ['Preview', digits.slice(0, 6) + ' •••• ' + digits.slice(-4)], ['Note', 'Checked locally in your browser — nothing is sent anywhere.']]);
    }
  });
  add('luhn-generator', 'Luhn Check Digit Generator', 'Append the correct Luhn check digit to a partial card number.', {
    fields: [IN('7992739871', 'text', 'Number without check digit')],
    run(v, out) {
      const digits = String(v.text || '').replace(/\D/g, ''); if (!digits) { out.innerHTML = err('Enter digits.'); return; }
      const check = luhnCheck(digits);
      out.innerHTML = code(digits + check) + NT.kv([['Check digit', check], ['Full number', digits + check], ['Valid after append?', luhnOk(digits + check) ? 'YES ✓' : 'NO']]);
      copyBtn(out, digits + check);
    }
  });
  add('iban-validator', 'IBAN Validator', 'Check an International Bank Account Number with the ISO 13616 mod-97 test.', {
    fields: [IN('GB82 WEST 1234 5698 7654 32', 'text', 'IBAN')],
    run(v, out) {
      const iban = String(v.text || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) { out.innerHTML = err('Format should start with 2 letters, 2 check digits and the account code.'); return; }
      const LEN = { AD: 24, AT: 20, BE: 16, BG: 22, CH: 21, CZ: 24, DE: 22, DK: 18, EE: 20, ES: 24, FI: 18, FR: 27, GB: 22, GR: 27, HR: 21, HU: 28, IE: 22, IT: 27, LT: 20, LU: 20, LV: 21, NL: 18, NO: 15, PL: 28, PT: 25, RO: 24, SE: 24, SI: 19, SK: 24 };
      const country = iban.slice(0, 2), moved = iban.slice(4) + iban.slice(0, 4); let rem = 0;
      for (const ch of moved) { const val = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55); for (const d of val) rem = (rem * 10 + +d) % 97; }
      const lenOk = LEN[country] ? iban.length === LEN[country] : true;
      out.innerHTML = NT.kv([['IBAN', iban.replace(/(.{4})/g, '$1 ').trim()], ['Valid?', rem === 1 && lenOk ? 'YES ✓' : 'NO'], ['Country code', country], ['Check digits', iban.slice(2, 4)], ['Length', iban.length + (LEN[country] ? ' (expected ' + LEN[country] + ')' : '')], ['Mod-97 remainder', rem]]);
    }
  });
  add('imei-validator', 'IMEI Validator', 'Check a 15-digit mobile device IMEI using the Luhn algorithm.', {
    fields: [IN('490154203237518', 'text', 'IMEI')],
    run(v, out) {
      const d = String(v.text || '').replace(/\D/g, '');
      if (d.length !== 15) { out.innerHTML = err('An IMEI must have exactly 15 digits.'); return; }
      out.innerHTML = NT.kv([['IMEI', d], ['Luhn valid?', luhnOk(d) ? 'YES ✓' : 'NO'], ['TAC (model)', d.slice(0, 8)], ['Serial', d.slice(8, 14)], ['Check digit', d[14]]]);
    }
  });
  add('ean-check-digit', 'EAN / UPC Check Digit', 'Calculate or verify the check digit of an EAN-8, UPC-A, EAN-13 or GTIN-14 number.', {
    fields: [IN('4006381333931', 'text', 'Digits (with or without check digit)')],
    run(v, out) {
      let d = String(v.text || '').replace(/\D/g, ''); if (d.length < 7 || d.length > 14) { out.innerHTML = err('Enter 7 to 14 digits.'); return; }
      const hasCheck = [8, 12, 13, 14].includes(d.length), base = hasCheck ? d.slice(0, -1) : d;
      let sum = 0; for (let i = base.length - 1, k = 0; i >= 0; i--, k++) sum += +base[i] * (k % 2 === 0 ? 3 : 1);
      const check = (10 - sum % 10) % 10;
      const valid = hasCheck ? +d[d.length - 1] === check : null;
      out.innerHTML = code(base + check) + NT.kv([['Check digit', check], ['Full code', base + check], ['Given check', hasCheck ? d[d.length - 1] : '(none)'], ['Valid?', hasCheck ? (valid ? 'YES ✓' : 'NO') : 'Appended check digit']]);
      copyBtn(out, base + check);
    }
  });
  add('isbn-validator', 'ISBN Validator', 'Validate ISBN-10 and ISBN-13 numbers and show their parts.', {
    fields: [IN('978-0-306-40615-7', 'text', 'ISBN')],
    run(v, out) {
      const raw = String(v.text || '').toUpperCase().replace(/[^0-9X]/g, '');
      if (raw.length === 10) {
        if (!/^\d{9}[\dX]$/.test(raw)) { out.innerHTML = err('Invalid ISBN-10 characters.'); return; }
        let sum = 0; for (let i = 0; i < 10; i++) sum += (10 - i) * (raw[i] === 'X' ? 10 : +raw[i]);
        out.innerHTML = NT.kv([['ISBN', raw.replace(/^(\d)(\d{3})(\d{5})([\dX])$/, '$1-$2-$3-$4')], ['Format', 'ISBN-10'], ['Valid?', sum % 11 === 0 ? 'YES ✓' : 'NO'], ['Check character', raw[9]]]);
      } else if (raw.length === 13) {
        if (!/^\d{13}$/.test(raw)) { out.innerHTML = err('Invalid ISBN-13 characters.'); return; }
        let sum = 0; for (let i = 0; i < 13; i++) sum += +raw[i] * (i % 2 ? 3 : 1);
        out.innerHTML = NT.kv([['ISBN', raw.replace(/^(\d{3})(\d)(\d{4})(\d{4})(\d)$/, '$1-$2-$3-$4-$5')], ['Format', 'ISBN-13'], ['Valid?', sum % 10 === 0 ? 'YES ✓' : 'NO'], ['GS1 prefix', raw.slice(0, 3)], ['Check digit', raw[12]]]);
      } else { out.innerHTML = err('An ISBN must have 10 or 13 digits.'); }
    }
  });

  add('data-masker', 'Personal Data Masker', 'Hide emails, phone numbers and card numbers before sharing text.', {
    fields: [TA('Contact Ada at ada.lovelace@example.com or +1 (555) 123-4567. Card 4242 4242 4242 4242.'), SEL('all', 'kind', 'Mask', [['all', 'All of the above'], ['email', 'Email addresses'], ['phone', 'Phone numbers'], ['card', 'Card numbers']])],
    run(v, out) {
      let t = String(v.text || ''), n = 0; const mode = v.kind || 'all';
      const sub = (re, fn) => { t = t.replace(re, m => { n++; return fn(m); }); };
      if (mode === 'all' || mode === 'card') sub(/\b(?:\d[ -]?){13,19}\b/g, m => { const d = m.replace(/\D/g, ''); return d.length >= 13 ? '•••• •••• •••• ' + d.slice(-4) : m; });
      if (mode === 'all' || mode === 'email') sub(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, m => { const [l, dom] = m.split('@'); return l.slice(0, 2) + '***@' + dom; });
      if (mode === 'all' || mode === 'phone') sub(/(?:\+?\d[\d\s().-]{7,}\d)/g, m => { const d = m.replace(/\D/g, ''); return d.length >= 8 && d.length <= 15 ? m.slice(0, 3) + '•••••' + d.slice(-2) : m; });
      out.innerHTML = code(t) + NT.kv([['Items masked', n], ['Mode', mode]]);
      copyBtn(out, t);
    }
  });
  add('obfuscate-email', 'Email Obfuscator', 'Encode an email address as HTML entities to make scraping harder.', {
    fields: [IN('ada@example.com', 'text', 'Email address')],
    run(v, out) {
      const e = String(v.text || '').trim(); if (!e) { out.innerHTML = ''; return; }
      const ent = [...e].map(c => '&#' + c.codePointAt(0) + ';').join('');
      outText(out, '<a href="mailto:' + ent + '">' + ent + '</a>');
    }
  });
  add('suspicious-link-checker', 'Suspicious Link Checker', 'Flag common phishing warning signs in a URL (heuristic, not a live blocklist).', {
    fields: [IN('http://paypa1-secure-login.example.com/verify?id=123', 'text', 'Link to inspect')],
    run(v, out) {
      const raw = String(v.text || '').trim(); if (!raw) { out.innerHTML = ''; return; }
      let u; try { u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : 'http://' + raw); } catch (e) { out.innerHTML = err('That does not look like a valid URL.'); return; }
      const host = u.hostname, SHORT = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'cutt.ly', 'rb.gy', 'shorturl.at'];
      const BAD_TLD = ['zip', 'mov', 'xyz', 'top', 'click', 'work', 'gq', 'cf', 'tk', 'ml', 'buzz', 'country'];
      const checks = [
        ['Uses plain HTTP (no encryption)', u.protocol === 'http:', 10],
        ['Host is a raw IP address', /^\d{1,3}(\.\d{1,3}){3}$/.test(host), 15],
        ['Contains @ before the host', /^[a-z][a-z0-9+.-]*:\/\/[^/]*@/i.test(raw), 20],
        ['Uses punycode (xn--) in host', /(^|\.)xn--/i.test(host), 15],
        ['Uses a known URL shortener', SHORT.includes(host.replace(/^www\./, '')), 12],
        ['Very long URL (over 100 characters)', raw.length > 100, 5],
        ['Many subdomains (4+)', host.split('.').length > 4, 10],
        ['Multiple hyphens in host', (host.match(/-/g) || []).length >= 2, 8],
        ['Unusual top-level domain', BAD_TLD.includes(host.split('.').pop().toLowerCase()), 10],
        ['Non-standard port', !!u.port && !['80', '443'].includes(u.port), 5]
      ];
      const hits = checks.filter(c => c[1]), score = hits.reduce((a, c) => a + c[2], 0);
      const verdict = score >= 35 ? 'High risk' : score >= 15 ? 'Suspicious' : score >= 5 ? 'Minor cautions' : 'No obvious red flags';
      out.innerHTML = NT.kv([['Host', host], ['Risk score', score], ['Verdict', verdict]]) + TK.table(['Check', 'Result'], checks.map(([n, hit]) => [n, hit ? 'FLAGGED' : 'ok'])) + '<p class="note">Heuristic check only. Always verify the domain and never enter passwords after following an unexpected link.</p>';
    }
  });
  add('phishing-message-checker', 'Phishing Message Checker', 'Spot common social-engineering phrases and risky links in a suspicious message.', {
    fields: [TA('URGENT: Your account will be suspended within 24 hours. Verify your password immediately at http://secure-login.example.com/verify or your access is terminated.')],
    run(v, out) {
      const t = String(v.text || ''), rules = [
        ['Urgency and pressure', /\b(urgent|immediately|act now|final warning|within \d+ hours?|right away|expires today|last chance)\b/gi],
        ['Account threat', /\b(suspended|locked|disabled|terminated|closed|unusual activity|unauthorized access)\b/gi],
        ['Asks for credentials', /\b(password|pin|otp|one-time code|cvv|card number|ssn|social security|bank details)\b/gi],
        ['Prize or money lure', /\b(winner|prize|lottery|refund|claim|gift card|crypto|wire transfer|inheritance)\b/gi],
        ['Generic greeting', /\b(dear customer|dear user|dear member|dear account holder)\b/gi],
        ['Link to verify or login', /https?:\/\/[^\s]*(login|verify|secure|account|update)[^\s]*/gi]
      ];
      const rows = rules.map(([name, re]) => { const m = t.match(re) || []; return [name, m.length ? [...new Set(m.map(x => x.toLowerCase()))].join(', ') : '—', m.length ? 'FLAGGED' : 'ok']; });
      const hits = rows.filter(r => r[2] !== 'ok').length, score = hits * 20;
      out.innerHTML = NT.kv([['Risk score', score + ' / 120'], ['Verdict', hits >= 3 ? 'Likely phishing' : hits === 2 ? 'Suspicious' : hits === 1 ? 'One warning sign' : 'No obvious signs']]) + TK.table(['Category', 'Matches', 'Result'], rows) + '<p class="note">Heuristic guidance only. Do not click links or share codes; contact the organisation through its official website.</p>';
    }
  });
  add('url-tracking-stripper', 'URL Tracking Parameter Stripper', 'Remove utm_* and other tracking parameters from a link before sharing it.', {
    fields: [IN('https://example.com/page?utm_source=newsletter&id=42&utm_medium=email&fbclid=abc#top', 'text', 'URL')],
    run(v, out) {
      let u; try { u = new URL(String(v.text || '').trim()); } catch (e) { out.innerHTML = err('Enter a full URL including https://'); return; }
      const TRACK = /^(utm_[a-z0-9_]+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid|yclid|_hsenc|_hsmi|mkt_tok|twclid|s_cid)$/i;
      const removed = [];
      for (const k of [...u.searchParams.keys()]) if (TRACK.test(k)) { removed.push([k, u.searchParams.get(k)]); u.searchParams.delete(k); }
      out.innerHTML = code(u.toString()) + (removed.length ? TK.table(['Removed parameter', 'Value'], removed) : '<p>No tracking parameters found.</p>');
      copyBtn(out, u.toString());
    }
  });

  const SIG = [
    ['PDF document', [0x25, 0x50, 0x44, 0x46]],
    ['PNG image', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
    ['JPEG image', [0xff, 0xd8, 0xff]],
    ['GIF image', [0x47, 0x49, 0x46, 0x38]],
    ['ZIP archive (or DOCX/XLSX/PPTX)', [0x50, 0x4b, 0x03, 0x04]],
    ['GZIP archive', [0x1f, 0x8b]],
    ['BMP image', [0x42, 0x4d]],
    ['TIFF image (little endian)', [0x49, 0x49, 0x2a, 0x00]],
    ['TIFF image (big endian)', [0x4d, 0x4d, 0x00, 0x2a]],
    ['ELF executable', [0x7f, 0x45, 0x4c, 0x46]],
    ['SQLite database', [0x53, 0x51, 0x4c, 0x69, 0x74, 0x65]],
    ['RAR archive', [0x52, 0x61, 0x72, 0x21]],
    ['7-Zip archive', [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]],
    ['Ogg media', [0x4f, 0x67, 0x67, 0x53]],
    ['FLAC audio', [0x66, 0x4c, 0x61, 0x43]],
    ['MP3 audio (ID3 tag)', [0x49, 0x44, 0x33]],
    ['Java class / Mach-O fat', [0xca, 0xfe, 0xba, 0xbe]],
    ['Windows executable (MZ)', [0x4d, 0x5a]]
  ];
  add('file-signature-inspector', 'File Signature Inspector', 'Identify a file’s real type from its magic bytes, regardless of the extension.', {
    fields: [{ key: 'file', label: 'File', type: 'file' }],
    run: async function (v, out) {
      if (!v.file || !v.file[0]) { out.innerHTML = err('Choose a file to inspect.'); return; }
      const f = v.file[0], buf = await NT.readFile(f), b = new Uint8Array(buf).slice(0, 64);
      const hex = [...b].map(x => x.toString(16).padStart(2, '0')).join(' ');
      const asc = [...b].map(x => x >= 32 && x < 127 ? String.fromCharCode(x) : '.').join('');
      const starts = sig => b.length >= sig.length && sig.every((x, i) => b[i] === x);
      let type = ''; for (const [name, sig] of SIG) if (starts(sig)) { type = name; break; }
      if (!type && b.length >= 12 && starts([0x52, 0x49, 0x46, 0x46])) { const t = String.fromCharCode(...b.slice(8, 12)); type = t === 'WEBP' ? 'WebP image' : t === 'WAVE' ? 'WAV audio' : t === 'AVI ' ? 'AVI video' : 'RIFF container'; }
      if (!type && b.length >= 2 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0) type = 'MP3 audio';
      if (!type && b.every(x => x === 9 || x === 10 || x === 13 || (x >= 32 && x < 127))) type = 'Plain text';
      out.innerHTML = NT.kv([['File name', f.name], ['Reported size', f.size.toLocaleString() + ' bytes'], ['Detected type', type || 'Unrecognised binary data'], ['First bytes (hex)', hex.slice(0, 95)], ['As text', asc]]) + '<p class="note">Read locally in your browser; the file is never uploaded.</p>';
    }
  });
  add('filename-sanitizer', 'Filename Sanitizer', 'Make a filename safe for any operating system and remove path tricks.', {
    fields: [IN('../../My Report: final?.pdf', 'text', 'Filename')],
    run(v, out) {
      let s = String(v.text || '').split(/[\\/]/).pop();
      s = s.replace(/[\u0000-\u001f\u007f]/g, '').replace(/[<>:"/\\|?*]/g, '_').replace(/\s+/g, ' ').trim().replace(/^\.+/, '').replace(/[. ]+$/, '');
      if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(s)) s = '_' + s;
      if (s.length > 120) { const i = s.lastIndexOf('.'); s = i > 0 && s.length - i <= 12 ? s.slice(0, 120 - (s.length - i)) + s.slice(i) : s.slice(0, 120); }
      if (!s) s = 'file';
      out.innerHTML = code(s) + NT.kv([['Safe filename', s], ['Length', s.length]]);
      copyBtn(out, s);
    }
  });
  add('mac-generator', 'MAC Address Generator', 'Generate random locally administered MAC addresses for testing.', {
    fields: [NUM(1, 'count', 'How many', { min: 1, max: 20 }), SEL('colon', 'fmt', 'Format', [['colon', 'aa:bb:cc:dd:ee:ff'], ['dash', 'aa-bb-cc-dd-ee-ff'], ['plain', 'aabbccddeeff']]), SEL('lower', 'case', 'Case', [['lower', 'lowercase'], ['upper', 'UPPERCASE']])],
    run(v, out) {
      const n = Math.max(1, Math.min(20, Math.floor(+v.count || 1))), list = [];
      for (let k = 0; k < n; k++) {
        const b = rand(6); b[0] = (b[0] & 0xfc) | 0x02;
        let parts = [...b].map(x => x.toString(16).padStart(2, '0')); if (v.case === 'upper') parts = parts.map(x => x.toUpperCase());
        list.push(v.fmt === 'plain' ? parts.join('') : parts.join(v.fmt === 'dash' ? '-' : ':'));
      }
      outText(out, list.join('\n'));
    }
  });
})();
