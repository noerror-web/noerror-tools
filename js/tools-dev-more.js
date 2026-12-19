/* Extra developer tools: encoders, validators, generators and format utilities. */
(function () {
  const add = TK.reg('Developer');
  const code = TK.code, err = TK.err, copyBtn = TK.copyBtn;
  const outText = (out, text) => { out.innerHTML = code(text); if (text) copyBtn(out, text); };
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 7, value: value == null ? 'Hello world' : value });
  const IN = (value, key, label) => ({ key: key || 'text', label: label || 'Text', type: 'text', value: value == null ? 'Hello world' : value });
  const jsonErr = (e) => err('Invalid JSON: ' + (e && e.message || e));
  const enc = s => new TextEncoder().encode(String(s));
  const dec = b => new TextDecoder().decode(b);
  const b64enc = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
  const b64dec = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const b64urlEnc = bytes => b64enc(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64urlDec = s => { let t = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; return b64dec(t); };
  const S = [
    ['base64-decode', 'Base64 Decoder', 'Decode a Base64 string back to readable text.', TA('aGVsbG8gd29ybGQ=', 'text', 'Base64 text'), (v, out) => {
      const raw = String(v.text || '').replace(/\s+/g, ''); if (!raw) { out.innerHTML = ''; return; }
      outText(out, dec(b64dec(raw.replace(/-/g, '+').replace(/_/g, '/'))));
    }],
    ['base64url-encode', 'Base64URL Encoder', 'Encode text using URL-safe Base64 without padding.', IN('Hello world'), (v, out) => outText(out, b64urlEnc(enc(v.text)))],
    ['base64url-decode', 'Base64URL Decoder', 'Decode URL-safe Base64 text.', IN('SGVsbG8gd29ybGQ', 'text', 'Base64URL text'), (v, out) => { try { outText(out, dec(b64urlDec(v.text))); } catch (e) { out.innerHTML = err('Invalid Base64URL text.'); } }]
  ];
  for (const [id, name, description, field, run] of S) add(id, name, description, { fields: [field], run });

  const A32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  add('base32-converter', 'Base32 Encoder & Decoder', 'Convert text to RFC 4648 Base32 or decode Base32 back to text.', {
    fields: [TA('Hello world'), { key: 'mode', label: 'Direction', type: 'select', value: 'enc', options: [['enc', 'Text → Base32'], ['dec', 'Base32 → Text']] }],
    run(v, out) {
      if (v.mode === 'dec') {
        const s = String(v.text || '').toUpperCase().replace(/[^A-Z2-7]/g, ''); let bits = '';
        for (const c of s) bits += A32.indexOf(c).toString(2).padStart(5, '0');
        const bytes = []; for (let i = 0; i + 7 < bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
        outText(out, dec(new Uint8Array(bytes)));
      } else {
        const bytes = enc(v.text || ''); let bits = ''; for (const b of bytes) bits += b.toString(2).padStart(8, '0');
        let r = ''; for (let i = 0; i < bits.length; i += 5) r += A32[parseInt((bits.slice(i, i + 5) + '00000').slice(0, 5), 2)];
        while (r.length % 8) r += '='; outText(out, r);
      }
    }
  });

  const A58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  add('base58-converter', 'Base58 Encoder & Decoder', 'Encode text with Base58 (Bitcoin alphabet) or decode it back.', {
    fields: [TA('Hello world'), { key: 'mode', label: 'Direction', type: 'select', value: 'enc', options: [['enc', 'Text → Base58'], ['dec', 'Base58 → Text']] }],
    run(v, out) {
      if (v.mode === 'dec') {
        const s = String(v.text || '').trim(); let n = 0n; for (const c of s) { const i = A58.indexOf(c); if (i < 0) { out.innerHTML = err('Invalid Base58 character: ' + c); return; } n = n * 58n + BigInt(i); }
        let hex = n.toString(16); if (hex.length % 2) hex = '0' + hex; const bytes = hex ? hex.match(/../g).map(x => parseInt(x, 16)) : [];
        let z = 0; while (z < s.length && s[z] === '1') z++; outText(out, dec(new Uint8Array([...Array(z).fill(0), ...bytes])));
      } else {
        const bytes = enc(v.text || ''); let n = 0n; for (const b of bytes) n = n * 256n + BigInt(b);
        let r = ''; while (n > 0n) { r = A58[Number(n % 58n)] + r; n /= 58n; }
        let z = 0; while (z < bytes.length && bytes[z] === 0) z++; outText(out, '1'.repeat(z) + (r || (bytes.length ? '' : '1')));
      }
    }
  });

  add('url-decode', 'URL Decoder', 'Decode percent-encoded URL components.', {
    fields: [IN('hello%20world%3Fa%3D1', 'text', 'Encoded text')],
    run(v, out) { try { outText(out, decodeURIComponent(String(v.text || '').replace(/\+/g, ' '))); } catch (e) { out.innerHTML = err('This is not valid percent-encoding: ' + e.message); } }
  });
  add('html-entity-decode', 'HTML Entity Decoder', 'Convert HTML entities such as &amp; and &#233; back to characters.', {
    fields: [TA('&lt;div&gt;Tom &amp; Jerry &#8212; café&lt;/div&gt;')],
    run(v, out) { const ta = document.createElement('textarea'); ta.innerHTML = String(v.text || ''); outText(out, ta.value); }
  });

  add('query-string-parser', 'Query String Parser', 'Break a URL query string into a readable key/value table.', {
    fields: [IN('https://example.com/search?q=tools&page=2&tag=a&tag=b', 'text', 'URL or query string')],
    run(v, out) {
      const s = String(v.text || '').trim(); const q = s.includes('?') ? s.slice(s.indexOf('?') + 1).split('#')[0] : s; const p = new URLSearchParams(q);
      const rows = [...p.entries()]; out.innerHTML = rows.length ? TK.table(['Key', 'Value'], rows) : '<p>No query parameters found.</p>';
    }
  });
  add('query-string-builder', 'Query String Builder', 'Build an encoded query string from key=value lines.', {
    fields: [TA('q=browser tools\npage=2\ntag=free', 'text', 'One key=value per line', 5)],
    run(v, out) {
      const p = new URLSearchParams();
      for (const line of String(v.text || '').split(/\r?\n/)) { const i = line.indexOf('='); if (i > 0) p.append(line.slice(0, i).trim(), line.slice(i + 1).trim()); }
      outText(out, p.toString());
    }
  });

  add('unicode-escape', 'Unicode Escape Converter', 'Escape non-ASCII characters as \\uXXXX codes or decode them back.', {
    fields: [TA('Café 世界 ✓'), { key: 'mode', label: 'Direction', type: 'select', value: 'enc', options: [['enc', 'Text → \\uXXXX'], ['dec', '\\uXXXX → Text']] }],
    run(v, out) {
      if (v.mode === 'dec') outText(out, String(v.text || '').replace(/\\u\{([0-9a-f]+)\}|\\u([0-9a-f]{4})/gi, (m, a, b) => String.fromCodePoint(parseInt(a || b, 16))));
      else outText(out, [...String(v.text || '')].map(c => { const cp = c.codePointAt(0); if (cp > 126 || cp < 32) return cp > 0xFFFF ? '\\u{' + cp.toString(16) + '}' : '\\u' + cp.toString(16).padStart(4, '0'); return c; }).join(''));
    }
  });
  add('string-escape', 'String Escape & Unescape', 'Escape text as a JSON/JavaScript string literal or unescape it.', {
    fields: [TA('Hello "world"\nLine 2', 'text', 'Text or quoted string'), { key: 'mode', label: 'Direction', type: 'select', value: 'enc', options: [['enc', 'Escape'], ['dec', 'Unescape']] }],
    run(v, out) {
      if (v.mode === 'dec') { try { const s = String(v.text || '').trim(); outText(out, JSON.parse(s.startsWith('"') ? s : '"' + s.replace(/(^|[^\\])"/g, '$1\\"') + '"')); } catch (e) { out.innerHTML = err('Could not unescape: ' + e.message); } }
      else outText(out, JSON.stringify(String(v.text || '')));
    }
  });
  add('csv-escape-field', 'CSV Field Escaper', 'Quote a single field for CSV, or unquote an escaped CSV field.', {
    fields: [IN('Hello, "world"', 'text', 'Field text'), { key: 'mode', label: 'Mode', type: 'select', value: 'enc', options: [['enc', 'Escape'], ['dec', 'Unescape']] }],
    run(v, out) {
      const s = String(v.text || '');
      if (v.mode === 'dec') outText(out, s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1).replace(/""/g, '"') : s);
      else outText(out, /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);
    }
  });
  add('shell-escape', 'Shell Argument Escaper', 'Quote text safely for a POSIX shell command.', {
    fields: [IN("It's a test; rm -rf /", 'text', 'Argument')],
    run(v, out) { outText(out, "'" + String(v.text || '').replace(/'/g, "'\\''") + "'"); }
  });
  add('sql-escape', 'SQL String Escaper', 'Escape single quotes and backslashes for SQL string literals.', {
    fields: [TA("O'Brien's cafe")],
    run(v, out) { outText(out, "'" + String(v.text || '').replace(/\\/g, '\\\\').replace(/'/g, "''") + "'"); }
  });
  add('regex-escape', 'Regex Escaper', 'Escape special characters so text can be matched literally.', {
    fields: [IN('https://example.com/a+b?c=1 (test) [ok]', 'text', 'Literal text')],
    run(v, out) { outText(out, String(v.text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); }
  });
  add('regex-extractor', 'Regex Match Extractor', 'Extract every regex match and capture group from text.', {
    fields: [IN('\\b[\\w.]+@[\\w.]+\\.[a-z]{2,}\\b', 'pattern', 'Pattern'), IN('gi', 'flags', 'Flags'), TA('Contact ada@example.com or alan@test.org today.', 'text', 'Text to search', 5)],
    run(v, out) {
      let re; try { re = new RegExp(v.pattern || '', (v.flags || '').replace(/g/g, '') + 'g'); } catch (e) { out.innerHTML = err('Invalid regex: ' + e.message); return; }
      const m = [...String(v.text || '').matchAll(re)];
      out.innerHTML = m.length ? TK.table(['#', 'Match', 'Index', 'Groups'], m.slice(0, 200).map((x, i) => [i + 1, x[0], x.index, x.slice(1).map((g, j) => g != null ? (j + 1) + ': ' + g : '').filter(Boolean).join('; ')])) : '<p>No matches found.</p>';
    }
  });
  add('regex-replacer', 'Regex Replace', 'Find and replace using a regular expression.', {
    fields: [IN('world', 'pattern', 'Pattern'), IN('gi', 'flags', 'Flags'), IN('there', 'repl', 'Replacement'), TA('Hello world, world!', 'text', 'Text', 5)],
    run(v, out) {
      let re; try { re = new RegExp(v.pattern || '', v.flags || 'g'); } catch (e) { out.innerHTML = err('Invalid regex: ' + e.message); return; }
      outText(out, String(v.text || '').replace(re, v.repl || ''));
    }
  });
  add('glob-to-regex', 'Glob to Regex Converter', 'Turn a glob pattern such as src/**/*.js into a regular expression.', {
    fields: [IN('src/**/*.{js,ts}', 'text', 'Glob pattern')],
    run(v, out) {
      const g = String(v.text || '');
      let r = '';
      for (let i = 0; i < g.length; i++) {
        const c = g[i];
        if (c === '*') { if (g[i + 1] === '*') { r += '.*'; i++; } else r += '[^/]*'; }
        else if (c === '?') r += '[^/]';
        else if (c === '{') { const j = g.indexOf('}', i); if (j > i) { r += '(?:' + g.slice(i + 1, j).split(',').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')'; i = j; } else r += '\\{'; }
        else r += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
      }
      outText(out, '^' + r + '$');
    }
  });
  add('glob-tester', 'Glob Pattern Tester', 'Check whether a path matches a glob pattern.', {
    fields: [IN('src/**/*.js', 'pattern', 'Glob pattern'), IN('src/app/index.js', 'text', 'Path to test')],
    run(v, out) {
      const g = String(v.pattern || ''); let r = '';
      for (let i = 0; i < g.length; i++) { const c = g[i]; if (c === '*') { if (g[i + 1] === '*') { r += '.*'; i++; } else r += '[^/]*'; } else if (c === '?') r += '[^/]'; else if (c === '{') { const j = g.indexOf('}', i); if (j > i) { r += '(?:' + g.slice(i + 1, j).split(',').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')'; i = j; } else r += '\\{'; } else r += c.replace(/[.+^${}()|[\]\\]/g, '\\$&'); }
      out.innerHTML = NT.kv([['Pattern', g], ['Path', v.text || ''], ['Matches?', new RegExp('^' + r + '$').test(String(v.text || '')) ? 'YES ✓' : 'NO']]);
    }
  });
})();

(function () {
  const add = TK.reg('Developer');
  const code = TK.code, err = TK.err, copyBtn = TK.copyBtn;
  const outText = (out, text) => { out.innerHTML = code(text); if (text) copyBtn(out, text); };
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 6, value: value == null ? '' : value });
  const IN = (value, key, label) => ({ key: key || 'text', label: label || 'Text', type: 'text', value: value == null ? '' : value });

  const MIME = {
    txt: 'text/plain', html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', xml: 'application/xml', csv: 'text/csv', md: 'text/markdown', yaml: 'application/yaml', yml: 'application/yaml', pdf: 'application/pdf', zip: 'application/zip', gz: 'application/gzip', tar: 'application/x-tar', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', ico: 'image/x-icon', bmp: 'image/bmp', avif: 'image/avif', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', avi: 'video/x-msvideo', mkv: 'video/x-matroska', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', eot: 'application/vnd.ms-fontobject', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', wasm: 'application/wasm', webmanifest: 'application/manifest+json', rss: 'application/rss+xml', atom: 'application/atom+xml', sql: 'application/sql', exe: 'application/octet-stream', bin: 'application/octet-stream'
  };
  add('mime-type-lookup', 'MIME Type Lookup', 'Find the MIME type for a file extension or filename.', {
    fields: [IN('photo.png', 'text', 'Extension or filename')],
    run(v, out) {
      const s = String(v.text || '').trim().toLowerCase().replace(/^.*[./]/, ''); const m = MIME[s];
      out.innerHTML = m ? NT.kv([['Extension', '.' + s], ['MIME type', m], ['Category', m.split('/')[0]]]) : err('Unknown extension: ' + (s || '(empty)'));
    }
  });

  const HTTP = { 200: ['OK', 'Success'], 201: ['Created', 'Success'], 204: ['No Content', 'Success'], 301: ['Moved Permanently', 'Redirection'], 302: ['Found', 'Redirection'], 304: ['Not Modified', 'Redirection'], 307: ['Temporary Redirect', 'Redirection'], 308: ['Permanent Redirect', 'Redirection'], 400: ['Bad Request', 'Client error'], 401: ['Unauthorized', 'Client error'], 403: ['Forbidden', 'Client error'], 404: ['Not Found', 'Client error'], 405: ['Method Not Allowed', 'Client error'], 408: ['Request Timeout', 'Client error'], 409: ['Conflict', 'Client error'], 410: ['Gone', 'Client error'], 413: ['Payload Too Large', 'Client error'], 415: ['Unsupported Media Type', 'Client error'], 418: ["I'm a teapot", 'Client error'], 422: ['Unprocessable Entity', 'Client error'], 429: ['Too Many Requests', 'Client error'], 500: ['Internal Server Error', 'Server error'], 501: ['Not Implemented', 'Server error'], 502: ['Bad Gateway', 'Server error'], 503: ['Service Unavailable', 'Server error'], 504: ['Gateway Timeout', 'Server error'], 505: ['HTTP Version Not Supported', 'Server error'] };
  add('http-status-lookup', 'HTTP Status Code Lookup', 'Explain any HTTP status code and its category.', {
    fields: [{ key: 'code', label: 'Status code', type: 'number', value: 404, min: 100, max: 599 }],
    run(v, out) {
      const c = +v.code; const item = HTTP[c];
      if (item) { out.innerHTML = NT.kv([['Code', c], ['Name', item[0]], ['Class', item[1]]]); return; }
      const cls = c >= 500 ? 'Server error' : c >= 400 ? 'Client error' : c >= 300 ? 'Redirection' : c >= 200 ? 'Success' : 'Informational';
      out.innerHTML = NT.kv([['Code', c], ['Name', 'Unassigned or uncommon'], ['Class', cls]]);
    }
  });

  add('ascii-table', 'ASCII Code Table', 'Browse ASCII decimal, hex, binary and character values.', {
    fields: [{ key: 'start', label: 'From', type: 'number', value: 32, min: 0, max: 127 }, { key: 'end', label: 'To', type: 'number', value: 126, min: 0, max: 127 }],
    run(v, out) {
      let a = Math.max(0, Math.min(127, Math.floor(+v.start))), b = Math.max(0, Math.min(127, Math.floor(+v.end))); if (a > b) [a, b] = [b, a];
      const rows = []; for (let i = a; i <= b && rows.length < 128; i++) rows.push([i, i.toString(16).toUpperCase().padStart(2, '0'), i.toString(2).padStart(8, '0'), i === 32 ? 'space' : i === 127 ? 'DEL' : String.fromCharCode(i)]);
      out.innerHTML = TK.table(['Dec', 'Hex', 'Binary', 'Character'], rows);
    }
  });

  add('unicode-lookup', 'Unicode Character Lookup', 'Inspect the code point, UTF-8 bytes and HTML entity for characters.', {
    fields: [IN('A😀', 'text', 'Characters')],
    run(v, out) {
      const chars = [...String(v.text || '')]; if (!chars.length) { out.innerHTML = ''; return; }
      const rows = chars.slice(0, 50).map(c => {
        const cp = c.codePointAt(0), bytes = [...new TextEncoder().encode(c)].map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
        return [c, 'U+' + cp.toString(16).toUpperCase().padStart(4, '0'), cp, bytes, '&#' + cp + ';'];
      });
      out.innerHTML = TK.table(['Char', 'Code point', 'Decimal', 'UTF-8 bytes', 'HTML entity'], rows);
    }
  });
  add('utf8-byte-counter', 'UTF-8 Byte Counter', 'Count UTF-8 bytes and see how each character is stored.', {
    fields: [TA('Héllo 世界 👋')],
    run(v, out) {
      const t = String(v.text || ''), bytes = new TextEncoder().encode(t), chars = [...t];
      out.innerHTML = NT.kv([['Characters (code points)', chars.length], ['UTF-16 code units', t.length], ['UTF-8 bytes', bytes.length], ['Bytes per character', chars.length ? (bytes.length / chars.length).toFixed(2) : '0']]) +
        TK.table(['Character', 'Code point', 'UTF-8 bytes'], chars.slice(0, 40).map(c => [c, 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'), new TextEncoder().encode(c).length]));
    }
  });

  add('line-ending-converter', 'Line Ending Converter', 'Convert between LF, CRLF and CR line endings.', {
    fields: [TA('first line\r\nsecond line\rthird line\nfourth line'), { key: 'to', label: 'Target line ending', type: 'select', value: 'LF', options: [['LF', 'LF (\\n, Unix)'], ['CRLF', 'CRLF (\\r\\n, Windows)'], ['CR', 'CR (\\r, classic Mac)']] }],
    run(v, out) {
      const eol = v.to === 'CRLF' ? '\r\n' : v.to === 'CR' ? '\r' : '\n';
      const r = String(v.text || '').replace(/\r\n|\r|\n/g, eol), count = (r.match(/\r\n|\r|\n/g) || []).length;
      out.innerHTML = code(r) + NT.kv([['Line endings', count], ['Output style', v.to]]) + '';
      copyBtn(out, r);
    }
  });
  add('remove-bom', 'Remove BOM & Invisible Characters', 'Strip byte-order marks, zero-width spaces and other invisible formatting characters.', {
    fields: [TA('\uFEFFHello\u200B world\u200D!')],
    run(v, out) { outText(out, String(v.text || '').replace(/[\uFEFF\u200B-\u200D\u2060]/g, '')); }
  });

  add('html-boilerplate-generator', 'HTML Boilerplate Generator', 'Generate a clean, responsive HTML5 starter page.', {
    fields: [IN('My Page', 'title', 'Page title'), IN('en', 'lang', 'Language'), IN('A short page description.', 'desc', 'Meta description')],
    run(v, out) {
      const t = (v.title || 'Document').replace(/</g, '&lt;'), lang = v.lang || 'en', d = (v.desc || '').replace(/"/g, '&quot;');
      outText(out, '<!doctype html>\n<html lang="' + lang + '">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>' + t + '</title>\n  <meta name="description" content="' + d + '">\n  <link rel="stylesheet" href="styles.css">\n</head>\n<body>\n  <header>\n    <h1>' + t + '</h1>\n  </header>\n  <main>\n    <p>Start building here.</p>\n  </main>\n  <script src="app.js"></script>\n</body>\n</html>');
    }
  });
  add('meta-tags-generator', 'Meta Tags Generator', 'Generate standard HTML meta tags for SEO and social sharing.', {
    fields: [IN('My Tool Site', 'title', 'Title'), IN('Useful browser tools that work locally.', 'desc', 'Description'), IN('https://example.com', 'url', 'Canonical URL'), IN('Your Name', 'author', 'Author'), IN('tools, utilities, browser', 'keywords', 'Keywords')],
    run(v, out) {
      const e = s => String(s || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      const lines = ['<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">', '<title>' + e(v.title) + '</title>', '<meta name="description" content="' + e(v.desc) + '">'];
      if (v.author) lines.push('<meta name="author" content="' + e(v.author) + '">');
      if (v.keywords) lines.push('<meta name="keywords" content="' + e(v.keywords) + '">');
      if (v.url) lines.push('<link rel="canonical" href="' + e(v.url) + '">');
      outText(out, lines.join('\n'));
    }
  });
  add('open-graph-generator', 'Open Graph Tags Generator', 'Create Open Graph and Twitter card meta tags for link previews.', {
    fields: [IN('My Tool Site', 'title', 'Title'), IN('Useful browser tools that work locally.', 'desc', 'Description'), IN('https://example.com', 'url', 'Page URL'), IN('https://example.com/cover.png', 'image', 'Image URL'), IN('My Tool Site', 'site', 'Site name')],
    run(v, out) {
      const e = s => String(s || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      outText(out, ['<meta property="og:type" content="website">', '<meta property="og:title" content="' + e(v.title) + '">', '<meta property="og:description" content="' + e(v.desc) + '">', '<meta property="og:url" content="' + e(v.url) + '">', '<meta property="og:image" content="' + e(v.image) + '">', '<meta property="og:site_name" content="' + e(v.site) + '">', '<meta name="twitter:card" content="summary_large_image">', '<meta name="twitter:title" content="' + e(v.title) + '">', '<meta name="twitter:description" content="' + e(v.desc) + '">', '<meta name="twitter:image" content="' + e(v.image) + '">'].join('\n'));
    }
  });
  add('structured-data-generator', 'JSON-LD Structured Data Generator', 'Build schema.org JSON-LD markup for common page types.', {
    fields: [{ key: 'kind', label: 'Type', type: 'select', value: 'Article', options: ['Article', 'Organization', 'Person', 'Product', 'WebSite'] }, IN('How to use Noerror Tools', 'name', 'Name / headline'), IN('https://example.com/guide', 'url', 'URL'), IN('A practical guide to everyday browser tools.', 'desc', 'Description')],
    run(v, out) {
      const o = { '@context': 'https://schema.org', '@type': v.kind, name: v.name, url: v.url, description: v.desc };
      if (v.kind === 'Article') { o.headline = v.name; delete o.name; }
      outText(out, '<script type="application/ld+json">\n' + JSON.stringify(o, null, 2) + '\n</script>');
    }
  });
  add('web-manifest-generator', 'Web App Manifest Generator', 'Generate a manifest.webmanifest file for installable web apps.', {
    fields: [IN('My Web App', 'name', 'App name'), IN('MyApp', 'short', 'Short name'), IN('/', 'start', 'Start URL'), IN('#2563eb', 'theme', 'Theme colour'), { key: 'display', label: 'Display mode', type: 'select', value: 'standalone', options: ['standalone', 'minimal-ui', 'fullscreen', 'browser'] }],
    run(v, out) {
      const m = { name: v.name, short_name: v.short, start_url: v.start || '/', display: v.display, background_color: '#ffffff', theme_color: v.theme || '#2563eb', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] };
      outText(out, JSON.stringify(m, null, 2));
    }
  });
  add('robots-txt-generator', 'robots.txt Generator', 'Build a robots.txt file with allow, disallow and sitemap rules.', {
    fields: [IN('*', 'agent', 'User-agent'), TA('/admin/\n/private/\n/tmp/', 'disallow', 'Disallow paths (one per line)', 4), TA('/images/', 'allow', 'Allow paths (optional)', 3), IN('https://example.com/sitemap.xml', 'sitemap', 'Sitemap URL')],
    run(v, out) {
      const lines = ['User-agent: ' + (v.agent || '*')];
      for (const l of String(v.allow || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean)) lines.push('Allow: ' + l);
      for (const l of String(v.disallow || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean)) lines.push('Disallow: ' + l);
      if (v.sitemap) lines.push('', 'Sitemap: ' + v.sitemap);
      outText(out, lines.join('\n'));
    }
  });
  add('sitemap-generator', 'XML Sitemap Generator', 'Create an XML sitemap from a list of URLs.', {
    fields: [TA('https://example.com/\nhttps://example.com/about\nhttps://example.com/tools/', 'urls', 'URLs (one per line)', 6)],
    run(v, out) {
      const urls = String(v.urls || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
      const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      outText(out, '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(u => '  <url>\n    <loc>' + esc(u) + '</loc>\n  </url>').join('\n') + '\n</urlset>');
    }
  });
  add('htaccess-redirect-generator', 'Apache Redirect Generator', 'Generate .htaccess 301 redirect rules.', {
    fields: [IN('/old-page', 'from', 'Old path'), IN('https://example.com/new-page', 'to', 'Destination URL'), { key: 'code', label: 'Status', type: 'select', value: '301', options: ['301', '302'] }],
    run(v, out) { outText(out, 'RewriteEngine On\nRewriteRule ^' + String(v.from || '/old-page').replace(/^\/+/, '') + '/?$ ' + (v.to || '/new-page') + ' [R=' + v.code + ',L]'); }
  });

  const GITIGNORE = {
    node: '# Dependencies\nnode_modules/\n\n# Build output\ndist/\nbuild/\n\n# Logs\nnpm-debug.log*\nyarn-debug.log*\n\n# Environment\n.env\n.env.local\n\n# Editor\n.vscode/\n.idea/\n.DS_Store\n',
    python: '# Byte-compiled files\n__pycache__/\n*.py[cod]\n\n# Virtual environments\n.venv/\nvenv/\n\n# Packaging\nbuild/\ndist/\n*.egg-info/\n\n# Environment\n.env\n\n# Editor\n.vscode/\n.idea/\n.DS_Store\n',
    java: '# Compiled classes\n*.class\ntarget/\nbuild/\n\n# Logs\n*.log\n\n# IDE\n.idea/\n*.iml\n.vscode/\n.DS_Store\n',
    go: '# Binaries\n/bin/\n*.exe\n*.test\n*.out\n\n# Coverage\ncoverage.out\n\n# Environment\n.env\n\n# IDE\n.vscode/\n.idea/\n.DS_Store\n',
    static: '# OS files\n.DS_Store\nThumbs.db\n\n# Editor\n.vscode/\n.idea/\n\n# Environment\n.env\n\n# Build\nnode_modules/\ndist/\n',
    editor: '# Editors and OS\n.vscode/\n.idea/\n*.swp\n*.swo\n*~\n.DS_Store\nThumbs.db\n'
  };
  add('gitignore-generator', 'Gitignore Generator', 'Create a starter .gitignore for a common project type.', {
    fields: [{ key: 'preset', label: 'Project type', type: 'select', value: 'node', options: [['node', 'Node.js'], ['python', 'Python'], ['java', 'Java'], ['go', 'Go'], ['static', 'Static website'], ['editor', 'Editor & OS files only']] }],
    run(v, out) { outText(out, GITIGNORE[v.preset] || GITIGNORE.node); }
  });
  add('env-example-generator', 'Environment Example Generator', 'Turn a list of environment keys into an .env.example template.', {
    fields: [TA('API_URL\nAPI_KEY\nDEBUG', 'text', 'Variables (one per line)', 6)],
    run(v, out) {
      const rows = String(v.text || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(line => { const k = line.split('=')[0].trim(); return /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) ? k + '=' : null; }).filter(Boolean);
      outText(out, rows.join('\n'));
    }
  });
  add('readme-generator', 'README Generator', 'Write a clean project README from a few details.', {
    fields: [IN('My Project', 'name', 'Project name'), IN('A short description of what it does.', 'tagline', 'Tagline'), IN('npm install', 'install', 'Install command'), IN('npm start', 'usage', 'Run / usage command'), { key: 'license', label: 'License', type: 'select', value: 'MIT', options: ['MIT', 'Apache-2.0', 'GPL-3.0', 'BSD-3-Clause', 'None'] }],
    run(v, out) {
      const t = '# ' + (v.name || 'Project') + '\n\n' + (v.tagline || '') + '\n\n## Installation\n\n```bash\n' + (v.install || 'npm install') + '\n```\n\n## Usage\n\n```bash\n' + (v.usage || 'npm start') + '\n```\n\n## License\n\n' + (v.license === 'None' ? 'No license specified.' : (v.license || 'MIT') + ' License');
      outText(out, t);
    }
  });
  add('mit-license-generator', 'MIT License Generator', 'Fill in a standard MIT license with author and year.', {
    fields: [IN('Your Name', 'author', 'Copyright holder'), IN('2026', 'year', 'Year')],
    run(v, out) {
      outText(out, 'MIT License\n\nCopyright (c) ' + (v.year || '2026') + ' ' + (v.author || 'Your Name') + '\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the "Software"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.');
    }
  });
  add('changelog-generator', 'Changelog Generator', 'Format release notes as a Markdown changelog entry.', {
    fields: [IN('1.2.0', 'version', 'Version'), IN('2026-12-19', 'date', 'Release date'), TA('Added CSV sorter\nAdded dark mode', 'added', 'Added (one per line)', 4), TA('Fixed date parsing', 'fixed', 'Fixed (one per line)', 4)],
    run(v, out) {
      const sec = (title, s) => { const l = String(s || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean); return l.length ? '\n### ' + title + '\n' + l.map(x => '- ' + x).join('\n') + '\n' : ''; };
      outText(out, '## [' + (v.version || '1.0.0') + '] - ' + (v.date || '2026-12-19') + '\n' + sec('Added', v.added) + sec('Fixed', v.fixed));
    }
  });
  add('dockerfile-generator', 'Dockerfile Generator', 'Produce a compact production Dockerfile for a common runtime.', {
    fields: [{ key: 'runtime', label: 'Runtime', type: 'select', value: 'node', options: [['node', 'Node.js'], ['python', 'Python'], ['static', 'Static site (nginx)']] }, { key: 'port', label: 'Port', type: 'number', value: 3000, min: 1, max: 65535 }],
    run(v, out) {
      const p = +v.port || 3000;
      const text = v.runtime === 'python' ? 'FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nEXPOSE ' + p + '\nCMD ["python", "app.py"]\n'
        : v.runtime === 'static' ? 'FROM nginx:alpine\nCOPY . /usr/share/nginx/html\nEXPOSE 80\n'
        : 'FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nEXPOSE ' + p + '\nCMD ["node", "server.js"]\n';
      outText(out, text);
    }
  });
  add('cron-generator', 'Cron Expression Generator', 'Assemble a 5-field cron expression from its parts.', {
    fields: [IN('*/15', 'minute', 'Minute (0-59)'), IN('9-17', 'hour', 'Hour (0-23)'), IN('*', 'dom', 'Day of month (1-31)'), IN('*', 'month', 'Month (1-12)'), IN('1-5', 'dow', 'Day of week (0-6, Sun=0)')],
    run(v, out) {
      const expr = [v.minute, v.hour, v.dom, v.month, v.dow].map(x => (x || '*').trim()).join(' ');
      out.innerHTML = code(expr) + NT.kv([['Expression', expr], ['Minute', v.minute || '*'], ['Hour', v.hour || '*'], ['Day of month', v.dom || '*'], ['Month', v.month || '*'], ['Day of week', v.dow || '*']]);
      copyBtn(out, expr);
    }
  });
})();

(function () {
  const add = TK.reg('Developer');
  const code = TK.code, err = TK.err, copyBtn = TK.copyBtn;
  const outText = (out, text) => { out.innerHTML = code(text); if (text) copyBtn(out, text); };
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 7, value: value == null ? '' : value });
  const IN = (value, key, label) => ({ key: key || 'text', label: label || 'Text', type: 'text', value: value == null ? '' : value });
  const parse = s => JSON.parse(String(s || ''));
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  add('json-minifier', 'JSON Minifier', 'Strip whitespace from JSON to make it as small as possible.', {
    fields: [TA('{\n  "name": "Ada",\n  "items": [1, 2, 3]\n}')],
    run(v, out) { try { outText(out, JSON.stringify(parse(v.text))); } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); } }
  });
  const sortKeys = x => Array.isArray(x) ? x.map(sortKeys) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, sortKeys(x[k])])) : x;
  add('json-sort-keys', 'JSON Key Sorter', 'Sort JSON object keys alphabetically at every level.', {
    fields: [TA('{"z":1,"a":{"d":4,"b":2},"m":[{"y":1,"x":2}]}')],
    run(v, out) { try { outText(out, JSON.stringify(sortKeys(parse(v.text)), null, 2)); } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); } }
  });
  add('json-flatten', 'JSON Flattener', 'Flatten nested JSON into dot-path keys.', {
    fields: [TA('{"user":{"name":"Ada","roles":["admin","editor"]},"active":true}')],
    run(v, out) {
      try {
        const o = parse(v.text), r = {};
        const go = (x, p) => {
          if (Array.isArray(x)) x.forEach((y, i) => go(y, p + '[' + i + ']'));
          else if (x && typeof x === 'object') { const ks = Object.keys(x); if (!ks.length) r[p] = {}; ks.forEach(k => go(x[k], p ? p + '.' + k : k)); }
          else r[p] = x;
        };
        go(o, ''); outText(out, JSON.stringify(r, null, 2));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
  add('json-unflatten', 'JSON Unflattener', 'Expand dot-path keys back into nested JSON.', {
    fields: [TA('{"user.name":"Ada","user.roles[0]":"admin","user.roles[1]":"editor","active":true}')],
    run(v, out) {
      try {
        const o = parse(v.text), r = {};
        for (const [k, val] of Object.entries(o)) {
          const keys = k.replace(/\[(\d+)\]/g, '.$1').split('.'); let cur = r;
          keys.forEach((key, i) => {
            if (i === keys.length - 1) cur[key] = val;
            else { const next = /^\d+$/.test(keys[i + 1]); if (cur[key] == null || typeof cur[key] !== 'object') cur[key] = next ? [] : {}; cur = cur[key]; }
          });
        }
        outText(out, JSON.stringify(r, null, 2));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
  add('json-path-query', 'JSON Path Query', 'Read a value from JSON using a simple dot and bracket path.', {
    fields: [TA('{"user":{"name":"Ada","roles":["admin","editor"]},"count":2}'), IN('user.roles[1]', 'path', 'Path')],
    run(v, out) {
      try {
        const o = parse(v.text); let cur = o;
        for (const key of String(v.path || '').replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean)) { if (cur == null) break; cur = cur[key]; }
        outText(out, cur === undefined ? 'undefined' : JSON.stringify(cur, null, 2));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
  add('json-merge', 'JSON Deep Merge', 'Merge two JSON objects; values from the second win.', {
    fields: [TA('{"a":1,"nested":{"x":1,"y":2}}', 'a', 'First JSON'), TA('{"b":2,"nested":{"y":3}}', 'b', 'Second JSON')],
    run(v, out) {
      try {
        const merge = (a, b) => {
          if (Array.isArray(a) || Array.isArray(b) || typeof a !== 'object' || typeof b !== 'object' || !a || !b) return b;
          const r = Object.assign({}, a); for (const k of Object.keys(b)) r[k] = k in a ? merge(a[k], b[k]) : b[k]; return r;
        };
        outText(out, JSON.stringify(merge(parse(v.a), parse(v.b)), null, 2));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
  const filterKeys = (keep) => (v, out) => {
    try {
      const o = parse(v.text), keys = String(v.keys || '').split(',').map(x => x.trim()).filter(Boolean);
      if (!o || typeof o !== 'object' || Array.isArray(o)) { out.innerHTML = err('Enter a JSON object.'); return; }
      const r = {}; for (const k of Object.keys(o)) if (keep ? keys.includes(k) : !keys.includes(k)) r[k] = o[k];
      outText(out, JSON.stringify(r, null, 2));
    } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
  };
  add('json-pick-keys', 'JSON Key Picker', 'Keep only the chosen top-level JSON keys.', {
    fields: [TA('{"id":1,"name":"Ada","secret":"hide","role":"admin"}'), IN('id,name', 'keys', 'Keys to keep (comma separated)')],
    run: filterKeys(true)
  });
  add('json-remove-keys', 'JSON Key Remover', 'Drop chosen top-level JSON keys.', {
    fields: [TA('{"id":1,"name":"Ada","secret":"hide","role":"admin"}'), IN('secret', 'keys', 'Keys to remove (comma separated)')],
    run: filterKeys(false)
  });

  add('json-to-typescript', 'JSON to TypeScript', 'Generate TypeScript interfaces from a JSON sample.', {
    fields: [TA('{"id":1,"name":"Ada","tags":["admin"],"profile":{"active":true,"score":9.5}}')],
    run(v, out) {
      try {
        const defs = [];
        const name = s => s.replace(/[^A-Za-z0-9]/g, '').replace(/^./, c => c.toUpperCase()) || 'Item';
        const t = (x, n) => {
          if (x === null) return 'null';
          if (Array.isArray(x)) { if (!x.length) return 'unknown[]'; const ts = [...new Set(x.map(y => t(y, n + 'Item')))]; return ts.length === 1 ? ts[0] + '[]' : '(' + ts.join(' | ') + ')[]'; }
          if (typeof x === 'object') {
            const body = Object.keys(x).map(k => '  ' + (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)) + ': ' + t(x[k], name(n + ' ' + k)) + ';').join('\n');
            defs.unshift('export interface ' + n + ' {\n' + body + '\n}');
            return n;
          }
          return typeof x === 'string' ? 'string' : typeof x === 'number' ? 'number' : typeof x === 'boolean' ? 'boolean' : 'unknown';
        };
        t(parse(v.text), 'Root'); outText(out, defs.join('\n\n'));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
  add('json-schema-generator', 'JSON Schema Generator', 'Generate a JSON Schema from a sample JSON document.', {
    fields: [TA('{"id":1,"name":"Ada","active":true,"tags":["admin"]}'), IN('Example', 'title', 'Schema title')],
    run(v, out) {
      try {
        const go = x => {
          if (x === null) return { type: 'null' };
          if (Array.isArray(x)) return { type: 'array', items: x.length ? go(x[0]) : {} };
          if (typeof x === 'object') return { type: 'object', properties: Object.fromEntries(Object.keys(x).map(k => [k, go(x[k])])), required: Object.keys(x) };
          return { type: typeof x };
        };
        const s = Object.assign({ $schema: 'https://json-schema.org/draft/2020-12/schema', title: v.title || 'Generated schema' }, go(parse(v.text)));
        outText(out, JSON.stringify(s, null, 2));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
  add('json-to-sql', 'JSON to SQL INSERT', 'Convert a JSON array of objects into SQL INSERT statements.', {
    fields: [TA('[{"id":1,"name":"Ada","active":true},{"id":2,"name":"Alan","active":false}]'), IN('items', 'table', 'Table name')],
    run(v, out) {
      try {
        const rows = parse(v.text); const arr = Array.isArray(rows) ? rows : [rows];
        if (!arr.length || typeof arr[0] !== 'object' || arr[0] === null) { out.innerHTML = err('Enter a JSON array of objects.'); return; }
        const table = /^[A-Za-z_][A-Za-z0-9_]*$/.test(v.table || '') ? v.table : (out.innerHTML = err('Table name must be a simple identifier.'), null);
        if (!table) return;
        const cols = [...new Set(arr.flatMap(r => Object.keys(r)))];
        const q = x => { if (x === null || x === undefined) return 'NULL'; if (typeof x === 'number') return isFinite(x) ? String(x) : 'NULL'; if (typeof x === 'boolean') return x ? 'TRUE' : 'FALSE'; return "'" + (typeof x === 'object' ? JSON.stringify(x) : String(x)).replace(/'/g, "''") + "'"; };
        outText(out, arr.map(r => 'INSERT INTO ' + table + ' (' + cols.join(', ') + ') VALUES (' + cols.map(c => q(r[c])).join(', ') + ');').join('\n'));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
  add('json-to-xml', 'JSON to XML Converter', 'Convert a JSON object or array into XML markup.', {
    fields: [TA('{"user":{"name":"Ada","roles":["admin","editor"]},"active":true}'), IN('root', 'root', 'Root element')],
    run(v, out) {
      try {
        const o = parse(v.text), e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const tag = s => String(s).replace(/[^A-Za-z0-9_.-]/g, '_').replace(/^[^A-Za-z_]/, '_$&') || 'item';
        const go = (x, n) => {
          if (x === null || x === undefined) return '<' + n + '/>';
          if (Array.isArray(x)) return x.map(y => go(y, n === 'item' ? 'item' : 'item')).join('\n');
          if (typeof x === 'object') return '<' + n + '>\n' + Object.keys(x).map(k => go(x[k], tag(k))).join('\n') + '\n</' + n + '>';
          return '<' + n + '>' + e(x) + '</' + n + '>';
        };
        outText(out, go(o, tag(v.root || 'root')));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
  add('json-to-markdown-table', 'JSON to Markdown Table', 'Turn a JSON array of objects into a Markdown table.', {
    fields: [TA('[{"name":"Ada","role":"admin"},{"name":"Alan","role":"editor"}]')],
    run(v, out) {
      try {
        const arr = parse(v.text); if (!Array.isArray(arr) || !arr.length || typeof arr[0] !== 'object') { out.innerHTML = err('Enter a JSON array of objects.'); return; }
        const cols = [...new Set(arr.flatMap(r => Object.keys(r)))];
        const cell = x => String(x == null ? '' : typeof x === 'object' ? JSON.stringify(x) : x).replace(/\|/g, '\\|').replace(/\n/g, ' ');
        outText(out, '| ' + cols.join(' | ') + ' |\n| ' + cols.map(() => '---').join(' | ') + ' |\n' + arr.map(r => '| ' + cols.map(c => cell(r[c])).join(' | ') + ' |').join('\n'));
      } catch (e) { out.innerHTML = err('Invalid JSON: ' + e.message); }
    }
  });
})();

(function () {
  const add = TK.reg('Developer');
  const code = TK.code, err = TK.err, copyBtn = TK.copyBtn;
  const outText = (out, text) => { out.innerHTML = code(text); if (text) copyBtn(out, text); };
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 6, value: value == null ? '' : value });
  const IN = (value, key, label) => ({ key: key || 'text', label: label || 'Text', type: 'text', value: value == null ? '' : value });
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const parseXml = s => { const d = new DOMParser().parseFromString(String(s || '').trim(), 'application/xml'); return d.querySelector('parsererror') ? { error: d.querySelector('parsererror').textContent.trim().split('\n')[0] } : { doc: d }; };
  add('xml-formatter', 'XML Formatter', 'Validate and pretty-print XML with consistent indentation.', {
    fields: [TA('<catalog><book id="1"><title>Tools</title><price>9.99</price></book><book id="2"><title>Guides</title></book></catalog>')],
    run(v, out) {
      const p = parseXml(v.text); if (p.error) { out.innerHTML = err('Invalid XML: ' + p.error); return; }
      const walk = (n, d) => {
        const ind = '  '.repeat(d);
        if (n.nodeType === 3) { const t = n.nodeValue.trim(); return t ? ind + esc(t) + '\n' : ''; }
        if (n.nodeType === 8 || n.nodeType === 7) return '';
        if (n.nodeType === 1) {
          let attr = ''; for (const a of n.attributes) attr += ' ' + a.name + '="' + esc(a.value) + '"';
          const kids = [...n.childNodes].filter(x => x.nodeType !== 3 || x.nodeValue.trim());
          if (!kids.length) return ind + '<' + n.tagName + attr + '/>\n';
          if (kids.length === 1 && kids[0].nodeType === 3) return ind + '<' + n.tagName + attr + '>' + esc(kids[0].nodeValue.trim()) + '</' + n.tagName + '>\n';
          return ind + '<' + n.tagName + attr + '>\n' + kids.map(x => walk(x, d + 1)).join('') + ind + '</' + n.tagName + '>\n';
        }
        return '';
      };
      const root = p.doc.documentElement;
      outText(out, '<?xml version="1.0" encoding="UTF-8"?>\n' + walk(root, 0).trimEnd());
    }
  });
  add('xml-minifier', 'XML Minifier', 'Remove unnecessary whitespace from XML.', {
    fields: [TA('<catalog>\n  <book id="1">\n    <title>Tools</title>\n  </book>\n</catalog>')],
    run(v, out) {
      const p = parseXml(v.text); if (p.error) { out.innerHTML = err('Invalid XML: ' + p.error); return; }
      const s = new XMLSerializer().serializeToString(p.doc).replace(/>\s+</g, '><').trim();
      outText(out, s);
    }
  });
  add('xml-validator', 'XML Validator', 'Check whether XML is well-formed and report the error if not.', {
    fields: [TA('<note><to>Ada</to><from>Alan</from><body>Hello</body></note>')],
    run(v, out) {
      const p = parseXml(v.text);
      if (p.error) out.innerHTML = '<p class="err">Not well-formed: ' + esc(p.error) + '</p>';
      else out.innerHTML = NT.kv([['Well-formed?', 'YES ✓'], ['Root element', p.doc.documentElement.tagName], ['Elements', p.doc.getElementsByTagName('*').length], ['Characters', String(v.text || '').length]]);
    }
  });
  add('css-beautifier', 'CSS Beautifier', 'Format minified CSS with readable indentation.', {
    fields: [TA('body{margin:0;color:#333}h1{font-size:2rem;line-height:1.2}@media (max-width:600px){h1{font-size:1.5rem}}')],
    run(v, out) {
      const s = String(v.text || ''); let r = '', d = 0, q = null, i = 0;
      const ind = () => '  '.repeat(Math.max(0, d));
      while (i < s.length) {
        const c = s[i];
        if (q) { r += c; if (c === q && s[i - 1] !== '\\') q = null; i++; continue; }
        if (c === '"' || c === "'") { q = c; r += c; i++; continue; }
        if (c === '{') { r = r.replace(/[ \t]+$/, '') + ' {\n'; d++; r += ind(); i++; while (i < s.length && /\s/.test(s[i])) i++; continue; }
        if (c === '}') { r = r.replace(/[ \t\n]+$/, ''); if (d > 0) d--; r += (r && !r.endsWith('\n') ? '\n' : '') + ind() + '}\n'; i++; while (i < s.length && /\s/.test(s[i])) i++; if (i < s.length) r += ind(); continue; }
        if (c === ';') { r += ';\n' + ind(); i++; while (i < s.length && /\s/.test(s[i])) i++; continue; }
        r += c; i++;
      }
      outText(out, r.replace(/\n{3,}/g, '\n\n').trim());
    }
  });

  add('basic-auth-generator', 'Basic Auth Header Generator', 'Build an HTTP Basic Authorization header from a username and password.', {
    fields: [IN('ada', 'user', 'Username'), IN('secret', 'pass', 'Password')],
    run(v, out) {
      const bytes = new TextEncoder().encode((v.user || '') + ':' + (v.pass || ''));
      let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
      const token = btoa(bin);
      outText(out, 'Authorization: Basic ' + token + '\n\ncurl -H "Authorization: Basic ' + token + '" https://example.com');
    }
  });
  add('crc32-checksum', 'CRC32 Checksum', 'Compute the CRC32 checksum of text.', {
    fields: [TA('Hello world')],
    run(v, out) {
      const bytes = new TextEncoder().encode(String(v.text || '')); const table = [];
      for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
      let crc = 0xFFFFFFFF; for (const b of bytes) crc = table[(crc ^ b) & 255] ^ (crc >>> 8);
      crc = (crc ^ 0xFFFFFFFF) >>> 0;
      out.innerHTML = NT.kv([['CRC32 (hex)', crc.toString(16).padStart(8, '0')], ['CRC32 (decimal)', crc], ['Bytes hashed', bytes.length]]);
    }
  });
  const randomBytes = n => { const a = new Uint8Array(n); if (self.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256); return a; };
  add('random-id-generator', 'Random ID Generator', 'Generate random identifiers with the character set and length you choose.', {
    fields: [{ key: 'len', label: 'Length', type: 'number', value: 16, min: 4, max: 128 }, { key: 'kind', label: 'Characters', type: 'select', value: 'alnum', options: [['alnum', 'Letters and digits'], ['hex', 'Hex (0-9a-f)'], ['lower', 'Lowercase letters'], ['upper', 'Uppercase letters'], ['digits', 'Digits only']] }, IN('id-', 'prefix', 'Prefix (optional)')],
    run(v, out) {
      const sets = { alnum: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', hex: '0123456789abcdef', lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789' };
      const chars = sets[v.kind] || sets.alnum, n = Math.max(4, Math.min(128, Math.floor(+v.len || 16)));
      const bytes = randomBytes(n * 2); let r = (v.prefix || ''); const lim = 256 - (256 % chars.length);
      for (let i = 0; r.length - (v.prefix || '').length < n && i < bytes.length; i++) if (bytes[i] < lim) r += chars[bytes[i] % chars.length];
      while (r.length - (v.prefix || '').length < n) r += chars[Math.floor(Math.random() * chars.length)];
      outText(out, r);
    }
  });
  add('ulid-generator', 'ULID Generator', 'Generate a sortable Universally Unique Lexicographically Sortable Identifier.', {
    fields: [{ key: 'n', label: 'How many', type: 'number', value: 3, min: 1, max: 50 }],
    run(v, out) {
      const A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
      const encTime = t => { let s = ''; for (let i = 0; i < 10; i++) { s = A[t % 32] + s; t = Math.floor(t / 32); } return s; };
      const ids = []; const n = Math.max(1, Math.min(50, Math.floor(+v.n || 1)));
      for (let k = 0; k < n; k++) { const by = randomBytes(16); let r = ''; for (let i = 0; i < 16; i++) r += A[by[i] % 32]; ids.push(encTime(Date.now()) + r); }
      outText(out, ids.join('\n'));
    }
  });

  add('curl-to-fetch', 'cURL to JavaScript Fetch', 'Convert a simple cURL command into JavaScript fetch code.', {
    fields: [TA("curl -X POST https://api.example.com/items -H 'Content-Type: application/json' -H 'Authorization: Bearer abc' -d '{\"name\":\"Ada\"}'", 'text', 'cURL command', 5)],
    run(v, out) {
      const tokens = []; let cur = '', q = null; const s = String(v.text || '');
      for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === q) q = null; else if (c === '\\' && q === '"' && i + 1 < s.length) cur += s[++i]; else cur += c; } else if (c === '"' || c === "'") q = c; else if (/\s/.test(c)) { if (cur) { tokens.push(cur); cur = ''; } } else cur += c; }
      if (cur) tokens.push(cur);
      if (!tokens.length || !/^curl$/i.test(tokens[0])) { out.innerHTML = err('Start the command with curl.'); return; }
      let method = '', url = '', body = null, user = null, ua = null; const headers = {};
      for (let i = 1; i < tokens.length; i++) {
        const t = tokens[i];
        if (t === '-X' || t === '--request') method = tokens[++i] || '';
        else if (t === '-H' || t === '--header') { const h = tokens[++i] || '', j = h.indexOf(':'); if (j > 0) headers[h.slice(0, j).trim()] = h.slice(j + 1).trim(); }
        else if (t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary') body = tokens[++i] || '';
        else if (t === '-u' || t === '--user') user = tokens[++i] || '';
        else if (t === '-A' || t === '--user-agent') ua = tokens[++i] || '';
        else if (t.startsWith('-')) { if (['-s', '-S', '-L', '-k', '--silent', '--location', '--compressed'].includes(t)) continue; i++; }
        else if (!url) url = t;
      }
      if (!url) { out.innerHTML = err('No URL found in the command.'); return; }
      method = (method || (body !== null ? 'POST' : 'GET')).toUpperCase();
      if (user) { const b = new TextEncoder().encode(user); let bin = ''; for (const x of b) bin += String.fromCharCode(x); headers.Authorization = 'Basic ' + btoa(bin); }
      if (ua) headers['User-Agent'] = ua;
      const hLines = Object.keys(headers).map(k => '    ' + JSON.stringify(k) + ': ' + JSON.stringify(headers[k])).join(',\n');
      let r = 'const res = await fetch(' + JSON.stringify(url) + ', {\n  method: ' + JSON.stringify(method) + (hLines ? ',\n  headers: {\n' + hLines + '\n  }' : '') + (body !== null ? ',\n  body: ' + JSON.stringify(body) : '') + '\n});\nif (!res.ok) throw new Error("HTTP " + res.status);\nconst data = await res.json();\nconsole.log(data);';
      outText(out, r);
    }
  });

  const TAGS = [['a', 'Hyperlink'], ['article', 'Self-contained composition'], ['aside', 'Sidebar or tangential content'], ['audio', 'Sound content'], ['blockquote', 'Quoted block'], ['body', 'Document body'], ['button', 'Clickable button'], ['canvas', 'Drawing surface for scripts'], ['code', 'Inline code fragment'], ['details', 'Expandable disclosure widget'], ['dialog', 'Modal or non-modal dialog'], ['div', 'Generic block container'], ['em', 'Stress emphasis'], ['fieldset', 'Group of form controls'], ['figure', 'Self-contained media with caption'], ['footer', 'Footer for its section'], ['form', 'Input form'], ['h1–h6', 'Section headings'], ['head', 'Document metadata container'], ['header', 'Introductory content'], ['hr', 'Thematic break'], ['html', 'Root element'], ['iframe', 'Nested browsing context'], ['img', 'Embedded image'], ['input', 'Form input control'], ['label', 'Caption for a form control'], ['li', 'List item'], ['link', 'External resource link'], ['main', 'Dominant content of the page'], ['mark', 'Highlighted relevance'], ['meta', 'Metadata such as description'], ['nav', 'Navigation links'], ['ol', 'Ordered list'], ['option', 'Item in a select list'], ['p', 'Paragraph'], ['picture', 'Multiple source images'], ['pre', 'Preformatted text'], ['progress', 'Task completion indicator'], ['script', 'Executable script or data'], ['section', 'Thematic grouping'], ['select', 'Drop-down list'], ['small', 'Side comment or fine print'], ['span', 'Generic inline container'], ['strong', 'Strong importance'], ['style', 'Embedded CSS'], ['svg', 'Scalable vector graphics'], ['table', 'Tabular data'], ['tbody', 'Table body group'], ['td', 'Table data cell'], ['template', 'Inert client-side template'], ['textarea', 'Multi-line text input'], ['th', 'Table header cell'], ['time', 'Specific period in time'], ['title', 'Document title'], ['tr', 'Table row'], ['ul', 'Unordered list'], ['video', 'Embedded video']];
  add('html-tag-reference', 'HTML Tag Reference', 'Look up common HTML elements and what they are for.', {
    fields: [IN('', 'q', 'Filter tags (optional)')],
    run(v, out) { const q = String(v.q || '').trim().toLowerCase(); const rows = TAGS.filter(([t, d]) => !q || t.includes(q) || d.toLowerCase().includes(q)); out.innerHTML = rows.length ? TK.table(['Tag', 'Purpose'], rows.map(([t, d]) => ['<' + t + '>', d])) : '<p>No matching tags.</p>'; }
  });

  add('subnet-calculator', 'IPv4 Subnet Calculator', 'Calculate network, broadcast, mask and usable host range from CIDR.', {
    fields: [IN('192.168.1.10/24', 'text', 'IPv4 address with prefix')],
    run(v, out) {
      const m = String(v.text || '').trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
      if (!m || m.slice(1, 5).some(x => +x > 255) || +m[5] > 32) { out.innerHTML = err('Enter a valid IPv4 CIDR such as 192.168.1.10/24.'); return; }
      const p = +m[5], ip = ((+m[1] << 24) | (+m[2] << 16) | (+m[3] << 8) | +m[4]) >>> 0;
      const mask = p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0, net = (ip & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0;
      const i2s = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
      const total = Math.pow(2, 32 - p), usable = p >= 31 ? total : Math.max(0, total - 2);
      out.innerHTML = NT.kv([['Address', i2s(ip)], ['Prefix', '/' + p], ['Subnet mask', i2s(mask)], ['Wildcard', i2s(~mask >>> 0)], ['Network', i2s(net)], ['Broadcast', i2s(bc)], ['First usable', p >= 31 ? i2s(net) : i2s((net + 1) >>> 0)], ['Last usable', p >= 31 ? i2s(bc) : i2s((bc - 1) >>> 0)], ['Total addresses', total.toLocaleString()], ['Usable hosts', usable.toLocaleString()]]);
    }
  });
  add('ip-validator', 'IP Address Validator', 'Validate IPv4 or IPv6 addresses and show basic details.', {
    fields: [IN('192.168.1.1', 'text', 'IP address')],
    run(v, out) {
      const s = String(v.text || '').trim(); let kind = '', extra = '';
      const m4 = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
      if (m4 && m4.slice(1).every(x => +x <= 255 && String(+x) === x)) {
        kind = 'IPv4'; const a = +m4[1], b = +m4[2];
        extra = a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ? 'Private' : a === 127 ? 'Loopback' : a === 169 && b === 254 ? 'Link-local' : a === 0 ? 'Unspecified' : a >= 224 ? 'Multicast / reserved' : 'Public';
      } else if (/^[0-9a-fA-F:]+$/.test(s) && s.includes(':') && s.split('::').length <= 2) {
        const groups = s.split(':'); kind = 'IPv6'; extra = s === '::1' ? 'Loopback' : /^fe80:/i.test(s) ? 'Link-local' : /^f[cd]/i.test(s) ? 'Unique local' : 'Likely public';
      }
      out.innerHTML = kind ? NT.kv([['Address', s], ['Valid?', 'YES ✓'], ['Type', kind], ['Scope', extra]]) : '<p class="err">Not a valid IPv4 or IPv6 address.</p>';
    }
  });
  add('mac-address-formatter', 'MAC Address Formatter', 'Normalise a MAC address into common formats.', {
    fields: [IN('AA:BB:CC:DD:EE:FF', 'text', 'MAC address')],
    run(v, out) {
      const h = String(v.text || '').replace(/[^0-9a-fA-F]/g, '').toUpperCase();
      if (h.length !== 12) { out.innerHTML = err('A MAC address needs 12 hex digits.'); return; }
      const p = h.match(/../g);
      out.innerHTML = TK.table(['Format', 'Value'], [['Colon lower', p.join(':').toLowerCase()], ['Colon upper', p.join(':')], ['Dash upper', p.join('-')], ['Dotted', p.slice(0, 2).join('') + '.' + p.slice(2, 4).join('') + '.' + p.slice(4, 6).join('')], ['Plain', h], ['Cisco', p.slice(0, 2).join('') + '.' + p.slice(2, 4).join('') + '.' + p.slice(4, 6).join('')]]);
    }
  });
  add('email-validator', 'Email Address Validator', 'Check an email address for common syntax problems.', {
    fields: [IN('ada@example.com', 'text', 'Email address')],
    run(v, out) {
      const s = String(v.text || '').trim(); const parts = s.split('@'); const checks = [
        ['Non-empty', s.length > 0], ['Exactly one @', parts.length === 2], ['Local part present', !!(parts[0] && parts[0].length <= 64)],
        ['Domain has a dot', !!(parts[1] && parts[1].includes('.'))], ['No spaces', !/\s/.test(s)], ['Valid ending', /\.[A-Za-z]{2,}$/.test(parts[1] || '')], ['Valid characters', /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+$/.test(s)]
      ];
      out.innerHTML = TK.table(['Check', 'Result'], checks.map(([k, ok]) => [k, ok ? 'PASS' : 'FAIL'])) + NT.kv([['Valid?', checks.every(c => c[1]) ? 'YES ✓' : 'NO']]);
    }
  });
  add('url-parser', 'URL Parser', 'Break a URL into protocol, host, path, query parameters and hash.', {
    fields: [IN('https://example.com:8080/path/page?x=1&y=two#top', 'text', 'URL')],
    run(v, out) {
      let u; try { u = new URL(String(v.text || '').trim()); } catch (e) { out.innerHTML = err('Enter a full URL including https://'); return; }
      const rows = [['Protocol', u.protocol], ['Hostname', u.hostname], ['Port', u.port || '(default)'], ['Pathname', u.pathname], ['Hash', u.hash || '(none)'], ['Origin', u.origin], ['Username', u.username || '(none)']];
      out.innerHTML = TK.table(['Part', 'Value'], rows) + (u.searchParams.toString() ? TK.table(['Query key', 'Value'], [...u.searchParams.entries()]) : '');
    }
  });
  add('url-builder', 'URL Builder', 'Assemble a valid URL from its parts.', {
    fields: [{ key: 'protocol', label: 'Protocol', type: 'select', value: 'https', options: ['https', 'http'] }, IN('example.com', 'host', 'Host'), IN('', 'port', 'Port (optional)'), IN('/docs/page', 'path', 'Path'), TA('q=tools\npage=2', 'query', 'Query lines (key=value)', 3), IN('', 'hash', 'Hash (optional)')],
    run(v, out) {
      const proto = v.protocol || 'https', host = String(v.host || '').trim() || 'example.com', port = String(v.port || '').trim();
      let p = String(v.path || '').trim(); if (p && !p.startsWith('/')) p = '/' + p;
      const qs = String(v.query || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(x => { const i = x.indexOf('='); return i > 0 ? encodeURIComponent(x.slice(0, i).trim()) + '=' + encodeURIComponent(x.slice(i + 1).trim()) : encodeURIComponent(x); }).join('&');
      const h = String(v.hash || '').trim().replace(/^#/, '');
      outText(out, proto + '://' + host + (port ? ':' + port : '') + p + (qs ? '?' + qs : '') + (h ? '#' + h : ''));
    }
  });
  add('user-agent-parser', 'User Agent Parser', 'Guess the browser, operating system and device from a User-Agent string.', {
    fields: [TA('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'text', 'User-Agent string', 4)],
    run(v, out) {
      const ua = String(v.text || ''); const g = (re, i) => { const m = ua.match(re); return m ? (m[i || 1] || m[0]) : ''; };
      let browser = g(/Edg\/([\d.]+)/) ? 'Edge ' + g(/Edg\/([\d.]+)/) : g(/OPR\/([\d.]+)/) ? 'Opera ' + g(/OPR\/([\d.]+)/) : g(/Firefox\/([\d.]+)/) ? 'Firefox ' + g(/Firefox\/([\d.]+)/) : g(/Chrome\/([\d.]+)/) ? 'Chrome ' + g(/Chrome\/([\d.]+)/) : g(/Version\/([\d.]+).*Safari/) ? 'Safari ' + g(/Version\/([\d.]+)/) : 'Unknown';
      const os = /Windows NT 10/.test(ua) ? 'Windows 10/11' : /Windows NT/.test(ua) ? 'Windows' : /Android ([\d.]+)/.test(ua) ? 'Android ' + g(/Android ([\d.]+)/) : /iPhone|iPad|iOS/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown';
      const device = /bot|crawler|spider|slurp/i.test(ua) ? 'Bot' : /iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|iPhone|Android/i.test(ua) ? 'Mobile' : 'Desktop';
      out.innerHTML = NT.kv([['Browser', browser], ['Operating system', os], ['Device type', device], ['Engine', /Gecko\/|Firefox/.test(ua) ? 'Gecko' : /AppleWebKit/.test(ua) ? 'WebKit' : 'Other']]);
    }
  });
  add('number-formatter', 'Number Formatter', 'Format a number with thousands separators and chosen decimal places.', {
    fields: [{ key: 'value', label: 'Number', type: 'number', value: 1234567.891, step: 'any' }, { key: 'decimals', label: 'Decimal places', type: 'number', value: 2, min: 0, max: 10 }, { key: 'sep', label: 'Thousands separator', type: 'select', value: ',', options: [[',', 'Comma (1,234)'], ['.', 'Dot (1.234)'], [' ', 'Space (1 234)'], ['_', 'Underscore (1_234)'], ['', 'None']] }],
    run(v, out) {
      const x = parseFloat(v.value); if (!isFinite(x)) { out.innerHTML = err('Enter a number.'); return; }
      const d = Math.max(0, Math.min(10, Math.floor(+v.decimals || 0))); const fixed = Math.abs(x).toFixed(d); const parts = fixed.split('.');
      const int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, v.sep == null ? ',' : v.sep);
      outText(out, (x < 0 ? '-' : '') + int + (parts[1] ? '.' + parts[1] : ''));
    }
  });
  add('html-table-generator', 'HTML Table Generator', 'Turn comma-separated rows into an HTML table.', {
    fields: [TA('Name, Role\nAda, Admin\nAlan, Editor', 'text', 'Rows (CSV)', 5)],
    run(v, out) {
      const rows = String(v.text || '').split(/\r?\n/).filter(l => l.trim()).map(l => l.split(/\t|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(c => c.trim().replace(/^"|"$/g, '').replace(/""/g, '"')));
      if (!rows.length) { out.innerHTML = ''; return; }
      outText(out, '<table>\n  <thead>\n    <tr>' + rows[0].map(h => '<th>' + esc(h) + '</th>').join('') + '</tr>\n  </thead>\n  <tbody>\n' + rows.slice(1).map(r => '    <tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('\n') + '\n  </tbody>\n</table>');
    }
  });
  add('html-list-generator', 'HTML List Generator', 'Turn lines into an HTML ordered or unordered list.', {
    fields: [TA('First item\nSecond item\nThird item', 'text', 'List items', 5), { key: 'ordered', label: 'Numbered list', type: 'checkbox', value: false }],
    run(v, out) {
      const items = String(v.text || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean); const tag = v.ordered ? 'ol' : 'ul';
      outText(out, '<' + tag + '>\n' + items.map(i => '  <li>' + esc(i) + '</li>').join('\n') + '\n</' + tag + '>');
    }
  });
  add('sql-create-table-generator', 'SQL CREATE TABLE Generator', 'Build a CREATE TABLE statement from column definitions.', {
    fields: [IN('users', 'table', 'Table name'), TA('id INTEGER PRIMARY KEY\nname TEXT NOT NULL\nemail TEXT UNIQUE', 'cols', 'Columns (one per line)', 5)],
    run(v, out) {
      const t = /^[A-Za-z_][A-Za-z0-9_]*$/.test(v.table || '') ? v.table : 'users';
      const cols = String(v.cols || '').split(/\r?\n/).map(x => x.trim().replace(/,$/, '')).filter(Boolean);
      if (!cols.length) { out.innerHTML = err('Add at least one column.'); return; }
      outText(out, 'CREATE TABLE ' + t + ' (\n  ' + cols.join(',\n  ') + '\n);');
    }
  });
  add('uuid-validator', 'UUID Validator', 'Check whether text is a valid UUID and show its version.', {
    fields: [IN('550e8400-e29b-41d4-a716-446655440000', 'text', 'UUID')],
    run(v, out) {
      let s = String(v.text || '').trim().toLowerCase();
      const plain = /^[0-9a-f]{32}$/.test(s); if (plain) s = s.slice(0, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12, 16) + '-' + s.slice(16, 20) + '-' + s.slice(20);
      const ok = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s) || s === '00000000-0000-0000-0000-000000000000';
      if (!ok) { out.innerHTML = err('Not a valid UUID.'); return; }
      const nil = /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(s);
      out.innerHTML = NT.kv([['Valid?', 'YES ✓'], ['Normalised', s], ['Version', nil ? 'Nil UUID' : s[14]], ['Variant', nil ? '—' : 'RFC 4122 / 9562']]);
    }
  });
  add('markdown-table-formatter', 'Markdown Table Formatter', 'Align Markdown table columns neatly.', {
    fields: [TA('| Name | Role |\n|---|---|\n| Ada | Admin |\n| Alan | Editor |', 'text', 'Markdown table', 6)],
    run(v, out) {
      const lines = String(v.text || '').split(/\r?\n/).map(l => l.trim()).filter(l => l.includes('|'));
      const rows = lines.filter(l => !/^\|?[\s:|-]+\|?$/.test(l)).map(l => l.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim()));
      if (!rows.length) { out.innerHTML = err('No Markdown table rows found.'); return; }
      const cols = Math.max(...rows.map(r => r.length)); const widths = Array(cols).fill(3);
      rows.forEach(r => r.forEach((c, i) => { widths[i] = Math.max(widths[i], c.length); }));
      const line = cells => '| ' + Array.from({ length: cols }, (_, i) => (cells[i] || '').padEnd(widths[i])).join(' | ') + ' |';
      outText(out, [line(rows[0]), '| ' + widths.map(w => '-'.repeat(w)).join(' | ') + ' |', ...rows.slice(1).map(line)].join('\n'));
    }
  });
  add('sql-minifier', 'SQL Minifier', 'Collapse SQL comments and whitespace into a compact query.', {
    fields: [TA("SELECT id, name\nFROM users -- active users\nWHERE active = 1 /* only enabled */\nORDER BY name;")],
    run(v, out) {
      const s = String(v.text || ''); let r = '', i = 0, q = null;
      while (i < s.length) {
        const c = s[i], n = s[i + 1];
        if (q) { r += c; if (c === q) { if (s[i + 1] === q) r += s[++i]; else q = null; } i++; continue; }
        if (c === "'" || c === '"' || c === '`') { q = c; r += c; i++; continue; }
        if (c === '-' && n === '-') { while (i < s.length && s[i] !== '\n') i++; continue; }
        if (c === '/' && n === '*') { i += 2; while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i++; i += 2; continue; }
        if (/\s/.test(c)) { if (r && !/\s$/.test(r)) r += ' '; while (i < s.length && /\s/.test(s[i])) i++; continue; }
        r += c; i++;
      }
      outText(out, r.trim());
    }
  });
  add('css-specificity-calculator', 'CSS Specificity Calculator', 'Calculate the specificity of a CSS selector as (a, b, c).', {
    fields: [IN('#header .nav > ul li a:hover', 'text', 'CSS selector')],
    run(v, out) {
      let sel = String(v.text || '').replace(/:not\(([^)]*)\)/g, ' $1 ').replace(/::(before|after|first-line|first-letter|placeholder|selection|marker|backdrop)/gi, ' __pe__ ');
      const ids = (sel.match(/#[\w-]+/g) || []).length;
      const attrs = (sel.match(/\[[^\]]*\]/g) || []).length;
      const pe = (sel.match(/__pe__/g) || []).length;
      let rest = sel.replace(/\[[^\]]*\]/g, ' ').replace(/#[\w-]+/g, ' ').replace(/__pe__/g, ' ');
      const classes = (rest.match(/\.[\w-]+/g) || []).length + (rest.match(/:(?!:)[a-z-]+/gi) || []).length;
      rest = rest.replace(/\.[\w-]+/g, ' ').replace(/::?[a-z-]+(\([^)]*\))?/gi, ' ');
      const elems = (rest.match(/(?:^|[\s>+~,(])[a-zA-Z][\w-]*/g) || []).length;
      const c = classes + attrs, e = elems + pe;
      out.innerHTML = NT.kv([['Selector', v.text || ''], ['IDs (a)', ids], ['Classes, attributes, pseudo-classes (b)', c], ['Elements, pseudo-elements (c)', e], ['Specificity', ids + ',' + c + ',' + e]]);
    }
  });
  add('code-line-counter', 'Code Line Counter', 'Count lines, code lines, comments, characters and bytes.', {
    fields: [TA('function add(a, b) {\n  // add two numbers\n  return a + b;\n}\n\nconst total = add(2, 3);', 'text', 'Code', 7)],
    run(v, out) {
      const t = String(v.text || ''), lines = t.split(/\r?\n/);
      const blank = lines.filter(l => !l.trim()).length;
      const comments = lines.filter(l => /^\s*(\/\/|#|\/\*|\*|<!--|--)/.test(l)).length;
      out.innerHTML = NT.kv([['Total lines', lines.length], ['Code lines', lines.length - blank - comments], ['Comment lines', comments], ['Blank lines', blank], ['Characters', t.length], ['Words', (t.match(/\S+/g) || []).length], ['UTF-8 bytes', new TextEncoder().encode(t).length]]);
    }
  });
  add('file-size-formatter', 'File Size Formatter', 'Convert bytes into readable decimal and binary file sizes.', {
    fields: [{ key: 'bytes', label: 'Bytes', type: 'number', value: 1234567, min: 0, step: 'any' }],
    run(v, out) {
      const b = Math.max(0, +v.bytes || 0);
      const dec = u => { let x = b, i = 0; while (x >= 1000 && i < u.length - 1) { x /= 1000; i++; } return (i ? x.toFixed(2) : String(x)) + ' ' + u[i]; };
      const bin = u => { let x = b, i = 0; while (x >= 1024 && i < u.length - 1) { x /= 1024; i++; } return (i ? x.toFixed(2) : String(x)) + ' ' + u[i]; };
      out.innerHTML = TK.table(['System', 'Size'], [['Decimal (KB, MB, GB)', dec(['B', 'KB', 'MB', 'GB', 'TB', 'PB'])], ['Binary (KiB, MiB, GiB)', bin(['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'])]]) + NT.kv([['Bits', (b * 8).toLocaleString()]]);
    }
  });
  add('css-reset-generator', 'CSS Reset Generator', 'Copy a small modern CSS reset to start a project cleanly.', {
    fields: [{ key: 'kind', label: 'Reset style', type: 'select', value: 'modern', options: [['modern', 'Modern minimal'], ['box', 'Box-sizing only'], ['typography', 'Typography focus']] }],
    run(v, out) {
      const m = v.kind === 'box' ? '*, *::before, *::after {\n  box-sizing: border-box;\n}' : v.kind === 'typography' ? 'body {\n  margin: 0;\n  font-family: system-ui, sans-serif;\n  line-height: 1.5;\n}\nh1, h2, h3, p {\n  margin: 0;\n}' : '*, *::before, *::after {\n  box-sizing: border-box;\n}\n* {\n  margin: 0;\n}\nhtml, body {\n  min-height: 100%;\n}\nbody {\n  font-family: system-ui, sans-serif;\n  line-height: 1.5;\n  -webkit-font-smoothing: antialiased;\n}\nimg, picture, video {\n  max-width: 100%;\n  display: block;\n}\ninput, button, textarea, select {\n  font: inherit;\n}';
      outText(out, m);
    }
  });
  add('jwt-encoder', 'JWT Encoder (HS256)', 'Create a signed HS256 JSON Web Token from a payload and secret.', {
    fields: [TA('{"sub":"1234567890","name":"Ada","iat":1700000000}', 'payload', 'Payload JSON', 5), IN('your-256-bit-secret', 'secret', 'HMAC secret')],
    run: async function (v, out) {
      if (!(window.crypto && crypto.subtle)) { out.innerHTML = err('JWT signing needs a secure (https) connection in this browser.'); return; }
      let payload; try { payload = JSON.parse(String(v.payload || '{}')); } catch (e) { out.innerHTML = err('Invalid payload JSON: ' + e.message); return; }
      const b64u = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
      const enc = s => new TextEncoder().encode(s);
      const head = b64u(enc(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))), body = b64u(enc(JSON.stringify(payload)));
      const key = await crypto.subtle.importKey('raw', enc(v.secret || ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const sig = await crypto.subtle.sign('HMAC', key, enc(head + '.' + body));
      const token = head + '.' + body + '.' + b64u(new Uint8Array(sig));
      outText(out, token);
    }
  });
  add('mailto-link-generator', 'Mailto Link Generator', 'Build a pre-filled mailto link and HTML button.', {
    fields: [IN('ada@example.com', 'to', 'Recipient'), IN('Hello from Noerror Tools', 'subject', 'Subject'), TA('Hi Ada,\n\nI found your tools useful.', 'body', 'Message body', 4)],
    run(v, out) {
      const href = 'mailto:' + encodeURIComponent(v.to || '').replace(/%40/g, '@') + '?subject=' + encodeURIComponent(v.subject || '') + '&body=' + encodeURIComponent(v.body || '');
      out.innerHTML = code(href) + '<p><a href="' + esc(href) + '">Open email draft</a></p>' + code('<a href="' + esc(href) + '">Send email</a>');
      copyBtn(out, href);
    }
  });
})();
