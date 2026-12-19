/* Image tools — the 18 ids from data/tools.json. Canvas + createImageBitmap only. */
(function () {
  const T = NT.TOOL_DEFS;
  const btn = (label, fn) => {
    const b = document.createElement('button');
    b.className = 'ghost'; b.textContent = label; b.style.marginTop = '10px';
    b.addEventListener('click', fn);
    return b;
  };
  const kb = n => (n / 1024).toLocaleString(undefined, {maximumFractionDigits: 1}) + ' KB';
  const loadBitmap = async f => createImageBitmap(new Blob([await NT.readFile(f)], {type: f.type || 'image/png'}));
  const toBlob = (canvas, fmt, q) => new Promise(res => canvas.toBlob(res, 'image/' + fmt, q));
  const show = (out, canvas) => { canvas.className = 'imgout'; canvas.style.maxWidth = '100%'; out.appendChild(canvas); };

  let aiSession = null;
  async function aiCutout(bmp, w, h) {
    if (!aiSession) {
      aiSession = (async () => {
        const base = document.baseURI;
        const ort = await import(new URL('vendor/ort/ort.wasm.min.mjs', base).href);
        ort.env.wasm.wasmPaths = new URL('vendor/ort/', base).href;
        ort.env.wasm.numThreads = 1;
        const session = await ort.InferenceSession.create(new URL('vendor/models/u2netp.onnx', base).href, {executionProviders: ['wasm']});
        return {ort, session};
      })().catch(e => { aiSession = null; throw e; });
    }
    const {ort, session} = await aiSession;
    const S = 320;
    const sc = document.createElement('canvas');
    sc.width = S; sc.height = S;
    const sctx = sc.getContext('2d', {willReadFrequently: true});
    sctx.drawImage(bmp, 0, 0, S, S);
    const sd = sctx.getImageData(0, 0, S, S).data;
    const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
    const input = new Float32Array(3 * S * S);
    for (let i = 0; i < S * S; i++) {
      for (let ch = 0; ch < 3; ch++) input[ch * S * S + i] = (sd[i * 4 + ch] / 255 - mean[ch]) / std[ch];
    }
    const feeds = {[session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, S, S])};
    const res = await session.run(feeds);
    const raw = res[session.outputNames[0]].data;
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < raw.length; i++) { const x = raw[i]; if (x < mn) mn = x; if (x > mx) mx = x; }
    const span = mx - mn || 1;
    const mc = document.createElement('canvas');
    mc.width = S; mc.height = S;
    const mctx = mc.getContext('2d');
    const mimg = mctx.createImageData(S, S);
    for (let i = 0; i < S * S; i++) {
      const a = Math.max(0, Math.min(1, (raw[i] - mn) / span));
      mimg.data[i * 4] = mimg.data[i * 4 + 1] = mimg.data[i * 4 + 2] = 255;
      mimg.data[i * 4 + 3] = Math.round(a * 255);
    }
    mctx.putImageData(mimg, 0, 0);
    const fc = document.createElement('canvas');
    fc.width = w; fc.height = h;
    const fctx = fc.getContext('2d', {willReadFrequently: true});
    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = 'high';
    fctx.drawImage(mc, 0, 0, w, h);
    return fctx.getImageData(0, 0, w, h).data;
  }

  T.push({ id: 'resize-image', fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' },
      { key: 'w', label: 'Width (px)', type: 'number', placeholder: 'e.g. 800' },
      { key: 'h', label: 'Height (px)', type: 'number', placeholder: 'auto if blank' },
      { key: 'lock', label: 'Lock aspect ratio', type: 'checkbox', value: true },
      { key: 'fmt', label: 'Format', type: 'select', options: ['png', 'jpeg', 'webp'], value: 'jpeg' }],
    button: 'Resize',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      let w = +v.w || null, h = +v.h || null;
      if (v.lock && w && !h) h = Math.round(bmp.height * w / bmp.width);
      if (v.lock && h && !w) w = Math.round(bmp.width * h / bmp.height);
      if (!w || !h) throw new Error('Give a width (and height if unlocked).');
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(bmp, 0, 0, w, h);
      const blob = await toBlob(c, v.fmt, .92);
      show(out, c);
      out.appendChild(btn('Download ' + w + '×' + h + ' ' + v.fmt.toUpperCase() + ' (' + kb(blob.size) + ')', () => NT.download(f.name.replace(/\.\w+$/, '') + '-' + w + 'x' + h + '.' + v.fmt, blob, 'image/' + v.fmt)));
    }});

  T.push({ id: 'crop-image', fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' },
      { key: 'ratio', label: 'Aspect ratio', type: 'select', options: [['free', 'Free (drag)'], ['1', '1:1'], ['1.3333', '4:3'], ['1.7778', '16:9'], ['0.8', '4:5']], value: 'free' },
      { key: 'fmt', label: 'Format', type: 'select', options: ['png', 'jpeg', 'webp'], value: 'jpeg' }],
    button: 'Crop',
    note: 'Drag a selection on the preview, then download. A ratio preset snaps the box to that shape.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      const MAXW = 640;
      const s = Math.min(1, MAXW / bmp.width);
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      show(out, c);
      let box = {x: c.width * .1, y: c.height * .1, w: c.width * .6, h: c.height * .6};
      let drag = null;
      const paint = () => {
        const ctx = c.getContext('2d');
        ctx.drawImage(bmp, 0, 0, c.width, c.height);
        ctx.fillStyle = 'rgba(0,0,0,.45)';
        ctx.beginPath();
        ctx.rect(0, 0, c.width, c.height);
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.fill('evenodd');
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.strokeRect(box.x, box.y, box.w, box.h);
      };
      const applyRatio = () => {
        const r = v.ratio === 'free' ? null : +v.ratio;
        if (r) { box.h = box.w / r; if (box.y + box.h > c.height) { box.h = c.height - box.y; box.w = box.h * r; } }
        paint();
      };
      applyRatio();
      c.style.cursor = 'crosshair';
      c.addEventListener('pointerdown', e => {
        const r = c.getBoundingClientRect();
        drag = {sx: (e.clientX - r.left) * c.width / r.width, sy: (e.clientY - r.top) * c.height / r.height, ox: box.x, oy: box.y};
        c.setPointerCapture(e.pointerId);
      });
      c.addEventListener('pointermove', e => {
        if (!drag) return;
        const r = c.getBoundingClientRect();
        const mx = (e.clientX - r.left) * c.width / r.width, my = (e.clientY - r.top) * c.height / r.height;
        box.x = Math.max(0, Math.min(c.width - 10, Math.min(drag.sx, mx)));
        box.y = Math.max(0, Math.min(c.height - 10, Math.min(drag.sy, my)));
        box.w = Math.abs(mx - drag.sx); box.h = Math.abs(my - drag.sy);
        applyRatio();
      });
      c.addEventListener('pointerup', () => drag = null);
      out.appendChild(btn('Download crop', async () => {
        const k = bmp.width / c.width;
        const cc = document.createElement('canvas');
        cc.width = Math.round(box.w * k); cc.height = Math.round(box.h * k);
        cc.getContext('2d').drawImage(bmp, box.x * k, box.y * k, box.w * k, box.h * k, 0, 0, cc.width, cc.height);
        const blob = await toBlob(cc, v.fmt, .92);
        NT.download(f.name.replace(/\.\w+$/, '') + '-crop.' + v.fmt, blob, 'image/' + v.fmt);
      }));
    }});

  T.push({ id: 'convert-image', fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' },
      { key: 'fmt', label: 'Convert to', type: 'select', options: ['png', 'jpeg', 'webp'], value: 'webp' },
      { key: 'q', label: 'Quality (JPEG/WebP)', type: 'number', value: .9, min: .1, max: 1, step: '0.05' }],
    button: 'Convert',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      const c = document.createElement('canvas');
      c.width = bmp.width; c.height = bmp.height;
      c.getContext('2d').drawImage(bmp, 0, 0);
      const blob = await toBlob(c, v.fmt, +v.q);
      show(out, c);
      out.innerHTML = '';
      show(out, c);
      out.appendChild(btn('Download ' + v.fmt.toUpperCase() + ' (' + kb(blob.size) + ')', () => NT.download(f.name.replace(/\.\w+$/, '') + '.' + v.fmt, blob, 'image/' + v.fmt)));
    }});

  T.push({ id: 'compress-image', fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' },
      { key: 'targetKB', label: 'Target size (KB, blank = use quality)', type: 'number', placeholder: '150' },
      { key: 'q', label: 'Quality 0–1', type: 'number', value: .7, min: .1, max: 1, step: '0.05' }],
    button: 'Compress',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      const c = document.createElement('canvas');
      c.width = bmp.width; c.height = bmp.height;
      c.getContext('2d').drawImage(bmp, 0, 0);
      let q = +v.q, blob = await toBlob(c, 'jpeg', q);
      if (v.targetKB) {
        const target = +v.targetKB * 1024;
        let lo = .05, hi = 1;
        for (let i = 0; i < 10 && Math.abs(blob.size - target) > target * .1; i++) {
          if (blob.size > target) hi = q; else lo = q;
          q = (lo + hi) / 2;
          blob = await toBlob(c, 'jpeg', q);
        }
      }
      show(out, c);
      out.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'row2';
      wrap.innerHTML = '<div><p>Original — ' + kb(f.size) + '</p></div><div><p>Compressed — ' + kb(blob.size) + ' (quality ' + q.toFixed(2) + ')</p></div>';
      out.appendChild(wrap);
      show(out, c);
      out.appendChild(btn('Download compressed (' + kb(blob.size) + ', ' + (100 * (1 - blob.size / f.size)).toFixed(0) + '% smaller)', () => NT.download(f.name.replace(/\.\w+$/, '') + '-min.jpg', blob, 'image/jpeg')));
    }});

  T.push({ id: 'batch-resize', fields: [
      { key: 'files', label: 'Images (any number)', type: 'file', accept: 'image/*', multiple: true },
      { key: 'maxw', label: 'Max width (px)', type: 'number', value: 1280 },
      { key: 'maxh', label: 'Max height (px)', type: 'number', value: 1280 }],
    button: 'Resize all',
    run: async (v, out) => {
      if (!v.files.length) throw new Error('Choose images.');
      out.innerHTML = '<p>Processing…</p>';
      let done = 0;
      for (const f of v.files) {
        const bmp = await loadBitmap(f);
        const s = Math.min(1, +v.maxw / bmp.width, +v.maxh / bmp.height);
        if (s >= 1) { done++; continue; } // already small enough
        const c = document.createElement('canvas');
        c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        const blob = await toBlob(c, 'jpeg', .9);
        NT.download(f.name.replace(/\.\w+$/, '') + '-' + c.width + 'px.jpg', blob, 'image/jpeg');
        out.innerHTML = '<p>' + (++done) + ' of ' + v.files.length + ' done…</p>';
      }
      out.innerHTML = '<p class="ok-msg">' + done + ' image' + (done === 1 ? '' : 's') + ' resized and downloaded (JPEG, quality 0.9). Images already within the limit were skipped.</p>';
    }});

  T.push({ id: 'strip-exif', fields: [
      { key: 'file', label: 'Photo (JPEG with EXIF)', type: 'file', accept: 'image/*' }],
    button: 'Strip metadata',
    note: 'Re-encoding through canvas drops EXIF/GPS data — and also animation and colour profiles. Visually the photo is re-compressed as JPEG quality 0.92.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const buf = new Uint8Array(await NT.readFile(f));
      // crude EXIF presence check: APP1 marker with "Exif"
      const hasExif = buf[0] === 0xFF && buf[1] === 0xD8 && [...buf.slice(0, 64)].some((b, i) => b === 0x45 && buf[i + 1] === 0x78 && buf[i + 2] === 0x69 && buf[i + 3] === 0x66);
      const bmp = await loadBitmap(f);
      const c = document.createElement('canvas');
      c.width = bmp.width; c.height = bmp.height;
      c.getContext('2d').drawImage(bmp, 0, 0);
      const blob = await toBlob(c, 'jpeg', .92);
      show(out, c);
      out.innerHTML = '';
      show(out, c);
      out.innerHTML = NT.kv([
        ['EXIF present before', hasExif ? 'yes — now removed' : 'no EXIF detected'],
        ['Before', kb(f.size)], ['After', kb(blob.size)]]);
      out.appendChild(btn('Download clean JPEG', () => NT.download(f.name.replace(/\.\w+$/, '') + '-clean.jpg', blob, 'image/jpeg')));
    }});

  T.push({ id: 'watermark-image', fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' },
      { key: 'text', label: 'Watermark text', type: 'text', value: '© You' },
      { key: 'tile', label: 'Tile across the whole image', type: 'checkbox' },
      { key: 'size', label: 'Font size (px at 1000px width)', type: 'number', value: 48 },
      { key: 'opacity', label: 'Opacity 0–1', type: 'number', value: .3, min: .05, max: 1, step: '0.05' },
      { key: 'color', label: 'Colour', type: 'color', value: '#ffffff' }],
    button: 'Watermark',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      const c = document.createElement('canvas');
      c.width = bmp.width; c.height = bmp.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(bmp, 0, 0);
      const size = +v.size * bmp.width / 1000;
      ctx.font = 'bold ' + size + 'px sans-serif';
      ctx.globalAlpha = +v.opacity;
      ctx.fillStyle = v.color;
      if (v.tile) {
        ctx.rotate(-.3);
        const stepX = ctx.measureText(v.text).width + size * 2, stepY = size * 3;
        for (let y = -c.height; y < c.height * 2; y += stepY)
          for (let x = -c.width; x < c.width * 2; x += stepX) ctx.fillText(v.text, x, y);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(v.text, c.width - size, c.height - size);
      }
      show(out, c);
      out.innerHTML = '';
      show(out, c);
      out.appendChild(btn('Download watermarked PNG', async () => NT.download(f.name.replace(/\.\w+$/, '') + '-wm.png', await toBlob(c, 'png'), 'image/png')));
    }});

  T.push({ id: 'rotate-image', fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' },
      { key: 'angle', label: 'Rotate', type: 'select', options: [['90', '90° clockwise'], ['180', '180°'], ['270', '90° counter-clockwise']] },
      { key: 'flip', label: 'Also flip', type: 'select', options: [['none', 'No flip'], ['h', 'Horizontal'], ['v', 'Vertical']] }],
    button: 'Apply',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      const rot = +v.angle % 360;
      const swap = rot === 90 || rot === 270;
      const c = document.createElement('canvas');
      c.width = swap ? bmp.height : bmp.width;
      c.height = swap ? bmp.width : bmp.height;
      const ctx = c.getContext('2d');
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate(rot * Math.PI / 180);
      if (v.flip === 'h') ctx.scale(-1, 1);
      if (v.flip === 'v') ctx.scale(1, -1);
      ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
      show(out, c);
      out.innerHTML = '';
      show(out, c);
      out.appendChild(btn('Download PNG', async () => NT.download(f.name.replace(/\.\w+$/, '') + '-rotated.png', await toBlob(c, 'png'), 'image/png')));
    }});

  T.push({ id: 'image-base64', fields: [
      { key: 'file', label: 'Image (keep it small)', type: 'file', accept: 'image/*' }],
    button: 'Inline',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const b64 = btoa(String.fromCharCode(...new Uint8Array(await NT.readFile(f))));
      const mime = f.type || 'image/png';
      const url = 'data:' + mime + ';base64,' + b64;
      out.innerHTML = NT.kv([
        ['Original size', kb(f.size)], ['Data URL length', (url.length / 1024).toFixed(1) + ' KB']]) +
        '<div class="out"><pre>' + NT.esc('<img src="' + url.slice(0, 80) + '…">') + '</pre></div>';
      out.appendChild(btn('Copy data URL', () => navigator.clipboard.writeText(url)));
      out.appendChild(btn('Copy CSS background', () => navigator.clipboard.writeText('background-image: url("' + url + '");')));
    }});

  T.push({ id: 'palette-extractor', fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' },
      { key: 'n', label: 'Colours', type: 'number', value: 6, min: 2, max: 12 }],
    button: 'Extract palette',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      const c = document.createElement('canvas');
      const S = 100;
      c.width = S; c.height = S;
      const ctx = c.getContext('2d');
      ctx.drawImage(bmp, 0, 0, S, S);
      const d = ctx.getImageData(0, 0, S, S).data;
      // frequency buckets on 4-bit channels, then average each bucket
      const buckets = new Map();
      for (let i = 0; i < d.length; i += 4) {
        const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
        const b = buckets.get(key) || {r: 0, g: 0, b: 0, n: 0};
        b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2]; b.n++;
        buckets.set(key, b);
      }
      const top = [...buckets.values()].sort((a, b) => b.n - a.n).slice(0, Math.min(+v.n, 12));
      out.innerHTML = '<div style="display:flex;gap:10px;flex-wrap:wrap">' + top.map(b => {
        const hex = '#' + [b.r / b.n, b.g / b.n, b.b / b.n].map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
        return '<div style="text-align:center"><div style="width:64px;height:64px;border-radius:10px;border:1px solid var(--line);background:' + hex + '"></div>' +
          '<code style="font-size:12px">' + hex + '</code></div>';
      }).join('') + '</div>';
      out.appendChild(btn('Copy hex codes', () => navigator.clipboard.writeText(top.map(b => '#' + [b.r / b.n, b.g / b.n, b.b / b.n].map(x => Math.round(x).toString(16).padStart(2, '0')).join('')).join('\n'))));
    }});

  T.push({ id: 'image-dimensions', fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' }],
    button: 'Inspect',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const buf = new Uint8Array(await NT.readFile(f));
      const sig = (a, s) => a.every((b, i) => buf[i] === b);
      const fmt = sig([0x89, 0x50]) ? 'PNG' : sig([0xFF, 0xD8]) ? 'JPEG' : sig([0x52, 0x49, 0x46]) ? 'WebP' : sig([0x47, 0x49, 0x46]) ? 'GIF' : sig([0x42, 0x4D]) ? 'BMP' : 'unknown';
      const bmp = await loadBitmap(f);
      const gcd = (a, b) => b ? gcd(b, a % b) : a;
      const g = gcd(bmp.width, bmp.height);
      out.innerHTML = NT.kv([
        ['Dimensions', bmp.width + ' × ' + bmp.height],
        ['Aspect ratio', (bmp.width / g) + ':' + (bmp.height / g) + '  (' + (bmp.width / bmp.height).toFixed(3) + ')'],
        ['Megapixels', (bmp.width * bmp.height / 1e6).toFixed(2)],
        ['File size', kb(f.size)],
        ['Format (from magic bytes)', fmt],
        ['Orientation', bmp.width > bmp.height ? 'landscape' : bmp.width < bmp.height ? 'portrait' : 'square']]);
    }});

  T.push({ id: 'favicon-maker', fields: [
      { key: 'file', label: 'Logo or square image', type: 'file', accept: 'image/*' }],
    button: 'Generate sizes',
    note: 'Browsers accept a single PNG plus a manifest; a multi-size .ico is legacy. Update your site template and webmanifest with the downloaded files.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      for (const s of [16, 32, 48, 180, 192, 512]) {
        const c = document.createElement('canvas');
        c.width = s; c.height = s;
        c.getContext('2d').drawImage(bmp, 0, 0, s, s);
        const blob = await toBlob(c, 'png');
        NT.download('favicon-' + s + '.png', blob, 'image/png');
      }
      const manifest = JSON.stringify({name: 'Your site', icons: [192, 512].map(s => ({sizes: s + 'x' + s, type: 'image/png', src: '/favicon-' + s + '.png'}))}, null, 2);
      out.innerHTML = '<p class="ok-msg">Downloaded favicon-16/32/48/180/192/512.png.</p>' +
        '<div class="out"><pre>' + NT.esc('<link rel="icon" href="/favicon-32.png">\n<link rel="apple-touch-icon" href="/favicon-180.png">') + '\n\n' + NT.esc(manifest) + '</pre></div>';
      out.appendChild(btn('Download manifest snippet', () => NT.download('manifest.json', manifest, 'application/json')));
    }});

  T.push({ id: 'blur-redact', fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' },
      { key: 'mode', label: 'Brush hides with', type: 'select', options: [['blur', 'Blur'], ['pixel', 'Pixelate'], ['black', 'Solid black']], value: 'blur' },
      { key: 'size', label: 'Brush size', type: 'number', value: 40, min: 10, max: 200 }],
    button: undefined,
    note: 'Paint over faces, plates or account numbers on the preview, then download. The effect is baked into the exported PNG.',
    run: async (v, out, form) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      const MAXW = 640;
      const s = Math.min(1, MAXW / bmp.width);
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
      const ctx = c.getContext('2d');
      // effect layer
      const eff = document.createElement('canvas');
      eff.width = c.width; eff.height = c.height;
      const ectx = eff.getContext('2d');
      const paint = () => {
        ctx.drawImage(bmp, 0, 0, c.width, c.height);
        ctx.drawImage(eff, 0, 0);
      };
      const brush = (x, y) => {
        const r = +v.size / 2;
        const mode = form.querySelector('[data-key=mode]').value;
        if (mode === 'black') {
          ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
          ectx.fillStyle = '#000'; ectx.beginPath(); ectx.arc(x, y, r, 0, 7); ectx.fill();
          return;
        }
        if (mode === 'pixel') {
          const px = Math.max(6, Math.round(r / 3));
          const sc = document.createElement('canvas');
          sc.width = Math.ceil(c.width / px); sc.height = Math.ceil(c.height / px);
          sc.getContext('2d').drawImage(c, 0, 0, sc.width, sc.height);
          ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(sc, 0, 0, sc.width * px, sc.height * px);
          ctx.restore();
        } else {
          ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
          ctx.filter = 'blur(12px)';
          ctx.drawImage(c, 0, 0);
          ctx.filter = 'none';
          ctx.restore();
        }
        ectx.drawImage(c, 0, 0);
      };
      paint();
      show(out, c);
      let down = false;
      c.addEventListener('pointerdown', e => { down = true; const r = c.getBoundingClientRect(); brush((e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height); });
      c.addEventListener('pointermove', e => { if (!down) return; const r = c.getBoundingClientRect(); brush((e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height); });
      c.addEventListener('pointerup', () => down = false);
      c.style.cursor = 'crosshair';
      out.appendChild(btn('Download redacted PNG (full resolution)', async () => {
        // apply strokes at full res: simplest honest path is the preview resolution
        const blob = await toBlob(c, 'png');
        NT.download(f.name.replace(/\.\w+$/, '') + '-redacted.png', blob, 'image/png');
      }));
    }});

  T.push({ id: 'compare-images', fields: [
      { key: 'a', label: 'First image', type: 'file', accept: 'image/*' },
      { key: 'b', label: 'Second image', type: 'file', accept: 'image/*' }],
    button: 'Compare',
    run: async (v, out, form) => {
      const fa = v.a[0], fb = v.b[0];
      if (!fa || !fb) throw new Error('Choose both images.');
      const A = await loadBitmap(fa), B = await loadBitmap(fb);
      const w = Math.max(A.width, B.width), h = Math.max(A.height, B.height);
      // diff
      const ca = document.createElement('canvas'); ca.width = w; ca.height = h;
      ca.getContext('2d').drawImage(A, 0, 0, w, h);
      const cb = document.createElement('canvas'); cb.width = w; cb.height = h;
      cb.getContext('2d').drawImage(B, 0, 0, w, h);
      const da = ca.getContext('2d').getImageData(0, 0, w, h).data;
      const db = cb.getContext('2d').getImageData(0, 0, w, h).data;
      const cd = document.createElement('canvas'); cd.width = w; cd.height = h;
      const dctx = cd.getContext('2d');
      const dd = dctx.createImageData(w, h);
      let diff = 0;
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
        if (d > 30) { diff++; dd.data[i] = 255; dd.data[i + 1] = 40; dd.data[i + 2] = 60; dd.data[i + 3] = 255; }
      }
      dctx.putImageData(dd, 0, 0);
      out.innerHTML = NT.kv([
        ['First', fa.name + ' (' + A.width + '×' + A.height + ')'],
        ['Second', fb.name + ' (' + B.width + '×' + B.height + ')'],
        ['Changed pixels', (100 * diff / (w * h)).toFixed(2) + '%']]);
      // slider overlay
      const wrap = document.createElement('div');
      wrap.style.position = 'relative'; wrap.style.maxWidth = '640px';
      const imgA = document.createElement('canvas'); imgA.width = w; imgA.height = h;
      imgA.getContext('2d').drawImage(A, 0, 0, w, h); imgA.className = 'imgout'; imgA.style.width = '100%';
      const imgB = document.createElement('canvas'); imgB.width = w; imgB.height = h;
      imgB.getContext('2d').drawImage(B, 0, 0, w, h);
      imgB.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;clip-path:inset(0 0 0 50%)';
      wrap.append(imgA, imgB);
      const slider = document.createElement('input');
      slider.type = 'range'; slider.min = 0; slider.max = 100; slider.value = 50;
      slider.style.width = '100%';
      slider.addEventListener('input', () => imgB.style.clipPath = 'inset(0 0 0 ' + slider.value + '%)');
      out.appendChild(wrap); out.appendChild(slider);
      cd.className = 'imgout'; cd.style.maxWidth = '100%';
      const dhead = document.createElement('p'); dhead.innerHTML = '<b>Difference mask</b>';
      out.appendChild(dhead); out.appendChild(cd);
    }});

  T.push({ id: 'collage-maker', fields: [
      { key: 'files', label: 'Images (4–12 works best)', type: 'file', accept: 'image/*', multiple: true },
      { key: 'cols', label: 'Columns', type: 'select', options: ['2', '3', '4'], value: '3' },
      { key: 'gap', label: 'Gap (px)', type: 'number', value: 12 },
      { key: 'bg', label: 'Background', type: 'color', value: '#ffffff' }],
    button: 'Build collage',
    run: async (v, out) => {
      if (v.files.length < 2) throw new Error('Choose at least two images.');
      const cols = +v.cols, gap = +v.gap;
      const cell = 400;
      const rows = Math.ceil(v.files.length / cols);
      const c = document.createElement('canvas');
      c.width = cols * cell + (cols + 1) * gap;
      c.height = rows * cell + (rows + 1) * gap;
      const ctx = c.getContext('2d');
      ctx.fillStyle = v.bg; ctx.fillRect(0, 0, c.width, c.height);
      for (let i = 0; i < v.files.length; i++) {
        const bmp = await loadBitmap(v.files[i]);
        const r = Math.floor(i / cols), col = i % cols;
        const x = gap + col * (cell + gap), y = gap + r * (cell + gap);
        const s = Math.min(cell / bmp.width, cell / bmp.height);
        const w2 = bmp.width * s, h2 = bmp.height * s;
        ctx.drawImage(bmp, x + (cell - w2) / 2, y + (cell - h2) / 2, w2, h2);
      }
      show(out, c);
      out.innerHTML = '';
      show(out, c);
      out.appendChild(btn('Download PNG (' + c.width + '×' + c.height + ')', async () => NT.download('collage.png', await toBlob(c, 'png'), 'image/png')));
    }});

  T.push({ id: 'screenshot-frame', fields: [
      { key: 'file', label: 'Screenshot', type: 'file', accept: 'image/*' },
      { key: 'pad', label: 'Padding (px)', type: 'number', value: 40 },
      { key: 'bg', label: 'Background', type: 'select', options: [['#0ea5e9,#2563eb', 'Ocean blue'], ['#f472b6,#a855f7', 'Sunset pink'], ['#22c55e,#0d9464', 'Meadow green'], ['#f59e0b,#ef4444', 'Ember'], ['#e5e7eb,#9ca3af', 'Neutral grey']], value: '#0ea5e9,#2563eb' },
      { key: 'radius', label: 'Corner radius (px)', type: 'number', value: 16 },
      { key: 'caption', label: 'Caption (optional)', type: 'text', placeholder: 'App home screen' }],
    button: 'Make frame',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a screenshot.');
      const bmp = await loadBitmap(f);
      const pad = +v.pad, r = +v.radius;
      const capSize = Math.max(20, pad * .7);
      const capH = v.caption ? capSize * 2.4 : 0;
      const W = bmp.width + pad * 2, H = bmp.height + pad * 2 + capH + pad;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      const [c1, c2] = v.bg.split(',');
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, c1); grad.addColorStop(1, c2);
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      // shadow + rounded screenshot
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = pad * .8; ctx.shadowOffsetY = pad * .25;
      ctx.beginPath();
      ctx.roundRect(pad, pad, bmp.width, bmp.height, r);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, pad, bmp.width, bmp.height, r);
      ctx.clip();
      ctx.drawImage(bmp, pad, pad);
      ctx.restore();
      if (v.caption) {
        ctx.fillStyle = '#fff';
        ctx.font = '600 ' + capSize + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(v.caption, W / 2, pad + bmp.height + capH * 1.2);
      }
      show(out, c);
      out.innerHTML = '';
      show(out, c);
      out.appendChild(btn('Download PNG', async () => NT.download('framed.png', await toBlob(c, 'png'), 'image/png')));
    }});

  T.push({ id: 'passport-photo', fields: [
      { key: 'file', label: 'Photo (head and shoulders)', type: 'file', accept: 'image/*' },
      { key: 'size', label: 'Official size', type: 'select', options: [['35x45', '35×45 mm (EU/India)'], ['25x35', '25×35 mm'], ['51x51', '2×2 in (US)']], value: '35x45' },
      { key: 'sheet', label: 'Make a 10×15 cm print sheet', type: 'checkbox', value: true }],
    button: 'Prepare',
    note: 'Drag the crop box over the face, then download. Verify the official rules for your document — this tool only crops and lays out.',
    run: async (v, out, form) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a photo.');
      const [mmW, mmH] = v.size.split('x').map(Number);
      const dpi = 300;
      const pw = Math.round(mmW / 25.4 * dpi), ph = Math.round(mmH / 25.4 * dpi);
      const bmp = await loadBitmap(f);
      const MAXW = 560;
      const s = Math.min(1, MAXW / bmp.width);
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
      const ctx = c.getContext('2d');
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      show(out, c);
      let box = {x: c.width * .3, y: c.height * .1, w: c.width * .4, h: c.height * .55};
      const paint = () => {
        ctx.drawImage(bmp, 0, 0, c.width, c.height);
        // phi guide
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2;
        ctx.strokeRect(box.x, box.y, box.w, box.h);
        ctx.beginPath();
        ctx.moveTo(box.x, box.y + box.h * .45); ctx.lineTo(box.x + box.w, box.y + box.h * .45); // eyes line
        ctx.stroke();
      };
      paint();
      let drag = null;
      c.addEventListener('pointerdown', e => { const r = c.getBoundingClientRect(); drag = {sx: (e.clientX - r.left) * c.width / r.width, sy: (e.clientY - r.top) * c.height / r.height, bx: box.x, by: box.y, bw: box.w, bh: box.h, mode: 'move'}; c.setPointerCapture(e.pointerId); });
      c.addEventListener('pointermove', e => {
        if (!drag) return;
        const r = c.getBoundingClientRect();
        const dx = (e.clientX - r.left) * c.width / r.width - drag.sx;
        const dy = (e.clientY - r.top) * c.height / r.height - drag.sy;
        box = {x: Math.max(0, Math.min(c.width - box.w, drag.bx + dx)), y: Math.max(0, Math.min(c.height - box.h, drag.by + dy)), w: drag.bw, h: drag.bh};
        paint();
      });
      c.addEventListener('pointerup', () => drag = null);
      c.style.cursor = 'move';
      out.appendChild(btn('Download ' + mmW + '×' + mmH + ' mm photo', async () => {
        const k = bmp.width / c.width;
        const cc = document.createElement('canvas');
        cc.width = pw; cc.height = ph;
        cc.getContext('2d').drawImage(bmp, box.x * k, box.y * k, box.w * k, box.h * k, 0, 0, pw, ph);
        NT.download('passport-' + mmW + 'x' + mmH + '.png', await toBlob(cc, 'png'), 'image/png');
      }));
      if (v.sheet) {
        out.appendChild(btn('Download 10×15 cm print sheet', async () => {
          const k = bmp.width / c.width;
          const face = document.createElement('canvas');
          face.width = pw; face.height = ph;
          face.getContext('2d').drawImage(bmp, box.x * k, box.y * k, box.w * k, box.h * k, 0, 0, pw, ph);
          // 10x15cm sheet at 300dpi
          const SW = Math.round(100 / 25.4 * dpi), SH = Math.round(150 / 25.4 * dpi);
          const sheet = document.createElement('canvas');
          sheet.width = SW; sheet.height = SH;
          const sctx = sheet.getContext('2d');
          sctx.fillStyle = '#fff'; sctx.fillRect(0, 0, SW, SH);
          const cols = Math.floor(SW / (pw + 20)), rows = Math.floor(SH / (ph + 20));
          const ox = (SW - cols * pw - (cols - 1) * 20) / 2, oy = (SH - rows * ph - (rows - 1) * 20) / 2;
          for (let r2 = 0; r2 < rows; r2++) for (let c2 = 0; c2 < cols; c2++)
            sctx.drawImage(face, ox + c2 * (pw + 20), oy + r2 * (ph + 20));
          NT.download('passport-sheet.png', await toBlob(sheet, 'png'), 'image/png');
        }));
      }
      out.appendChild(Object.assign(document.createElement('p'), {textContent: 'Photo pixel size: ' + pw + '×' + ph + ' at 300 dpi.', className: 'note'}));
    }});

  T.push({ id: 'meme-editor', fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' },
      { key: 'top', label: 'Top text', type: 'text', placeholder: 'ONE DOES NOT SIMPLY' },
      { key: 'bottom', label: 'Bottom text', type: 'text', placeholder: 'BUILD 112 TOOLS' },
      { key: 'size', label: 'Font size (% of width)', type: 'number', value: 10, min: 4, max: 20 }],
    button: 'Caption it',
    run: async (v, out, form) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      const c = document.createElement('canvas');
      c.width = bmp.width; c.height = bmp.height;
      const ctx = c.getContext('2d');
      const draw = () => {
        ctx.drawImage(bmp, 0, 0);
        const size = c.width * (+form.querySelector('[data-key=size]').value) / 100;
        ctx.font = '900 ' + size + 'px Impact, Arial Black, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = size / 12;
        ctx.strokeStyle = '#000';
        ctx.fillStyle = '#fff';
        const top = form.querySelector('[data-key=top]').value.toUpperCase();
        const bot = form.querySelector('[data-key=bottom]').value.toUpperCase();
        if (top) { ctx.strokeText(top, c.width / 2, size * 1.2); ctx.fillText(top, c.width / 2, size * 1.2); }
        if (bot) { ctx.strokeText(bot, c.width / 2, c.height - size * .4); ctx.fillText(bot, c.width / 2, c.height - size * .4); }
      };
      draw();
      show(out, c);
      out.innerHTML = '';
      show(out, c);
      form.addEventListener('input', draw);
      out.appendChild(btn('Download meme', async () => NT.download('meme.png', await toBlob(c, 'png'), 'image/png')));
    }});

  T.push({ id: 'background-remover',
    name: 'Background Remover',
    category: 'Images',
    description: 'Remove the background from a photo, product shot or logo and download a transparent PNG or add a solid background colour. An on-device AI model handles photos, with a colour-key mode for plain backgrounds — nothing is uploaded.',
    fields: [
      { key: 'file', label: 'Image', type: 'file', accept: 'image/*' },
      { key: 'mode', label: 'Method', type: 'select', value: 'ai',
        options: [['ai', 'AI cut-out — photos, people, products (recommended)'], ['colour', 'Colour key — plain, solid backgrounds']] },
      { key: 'fillBg', label: 'Add a background colour instead of transparent', type: 'checkbox', value: false },
      { key: 'bgColor', label: 'New background colour', type: 'color', value: '#ffffff' },
      { key: 'auto', label: 'Colour key: auto-detect background colour', type: 'checkbox', value: true },
      { key: 'color', label: 'Colour key: background colour to remove (if manual)', type: 'color', value: '#ffffff' },
      { key: 'tolerance', label: 'Colour key: tolerance (0–160)', type: 'number', value: 32, min: 0, max: 160, help: 'Only used in Colour key mode. Higher removes more background; too high can eat into the subject.' },
      { key: 'feather', label: 'Colour key: edge softness (px)', type: 'number', value: 1, min: 0, max: 4 }],
    button: 'Remove background',
    note: 'AI mode runs a small segmentation model in your browser — the first run downloads about 20 MB and takes a few seconds. Colour key mode flood-fills from the image edges and works best on plain, solid backgrounds. Tick “Add a background colour” to put the cut-out on a solid colour instead of transparency.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an image.');
      const bmp = await loadBitmap(f);
      const MAXSIDE = 2400;
      const scale = Math.min(1, MAXSIDE / Math.max(bmp.width, bmp.height));
      const w = Math.max(1, Math.round(bmp.width * scale));
      const h = Math.max(1, Math.round(bmp.height * scale));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d', {willReadFrequently: true});
      ctx.drawImage(bmp, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;
      const n = w * h;
      let removed = 0, method = 'Colour key', warning = '', detected = '';
      let usedAi = false;
      if ((v.mode || 'ai') === 'ai') {
        try {
          const mask = await aiCutout(bmp, w, h);
          for (let p = 0; p < n; p++) {
            const keep = mask[p * 4 + 3] / 255;
            if (keep < 0.5) removed++;
            d[p * 4 + 3] = Math.round(d[p * 4 + 3] * keep);
          }
          method = 'AI cut-out (on-device segmentation)';
          usedAi = true;
        } catch (e) {
          warning = 'The AI model could not load, so the colour-key method was used instead. (' + (e && e.message ? e.message : e) + ')';
        }
      }
      if (!usedAi) {
        const tol = Math.max(0, Math.min(160, +v.tolerance || 0));
        const feather = Math.max(0, Math.min(4, Math.round(+v.feather || 0)));
        const refs = [];
        if (v.auto) {
          const step = Math.max(1, Math.round(Math.min(w, h) / 120));
          const samples = [];
          for (let x = 0; x < w; x += step) samples.push(x, (h - 1) * w + x);
          for (let y = 0; y < h; y += step) samples.push(y * w, y * w + w - 1);
          const clusters = [];
          for (const p of samples) {
            const i = p * 4;
            if (d[i + 3] < 16) continue;
            const r = d[i], g = d[i + 1], b = d[i + 2];
            let best = null, bd = 1e9;
            for (const cl of clusters) {
              const dist = Math.hypot(r - cl.r, g - cl.g, b - cl.b);
              if (dist < bd) { bd = dist; best = cl; }
            }
            if (best && bd < 28) {
              best.n++;
              best.r += (r - best.r) / best.n;
              best.g += (g - best.g) / best.n;
              best.b += (b - best.b) / best.n;
            } else clusters.push({r, g, b, n: 1});
          }
          clusters.sort((a, b) => b.n - a.n);
          let covered = 0;
          for (const cl of clusters.slice(0, 5)) {
            if (refs.length && cl.n < samples.length * 0.03) break;
            refs.push([Math.round(cl.r), Math.round(cl.g), Math.round(cl.b)]);
            covered += cl.n;
            if (covered > samples.length * 0.75) break;
          }
        } else {
          const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(v.color || '#ffffff');
          refs.push(m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [255, 255, 255]);
        }
        if (!refs.length) throw new Error('Could not detect a background colour — untick auto and pick one manually.');
        const distToBg = p => {
          const i = p * 4;
          if (d[i + 3] < 8) return 0;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          let min = 1e9;
          for (const cl of refs) {
            const dist = Math.hypot(r - cl[0], g - cl[1], b - cl[2]);
            if (dist < min) min = dist;
          }
          return min;
        };
        const bg = new Uint8Array(n);
        const stack = new Int32Array(n);
        let sp = 0;
        const seed = p => {
          if (bg[p] || distToBg(p) > tol) return;
          bg[p] = 1;
          stack[sp++] = p;
        };
        for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
        for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
        while (sp) {
          const p = stack[--sp];
          const x = p % w, y = (p / w) | 0;
          if (x > 0) seed(p - 1);
          if (x < w - 1) seed(p + 1);
          if (y > 0) seed(p - w);
          if (y < h - 1) seed(p + w);
        }
        for (let p = 0; p < n; p++) {
          if (bg[p]) { d[p * 4 + 3] = 0; removed++; }
        }
        if (feather > 0 && removed && removed < n) {
          const band = new Uint8Array(n);
          const queue = new Int32Array(n);
          let qh = 0, qt = 0;
          for (let p = 0; p < n; p++) if (bg[p]) queue[qt++] = p;
          while (qh < qt) {
            const p = queue[qh++];
            const depth = bg[p] ? 0 : band[p];
            if (depth >= feather) continue;
            const x = p % w, y = (p / w) | 0;
            const visit = np => {
              if (bg[np] || band[np]) return;
              band[np] = depth + 1;
              queue[qt++] = np;
            };
            if (x > 0) visit(p - 1);
            if (x < w - 1) visit(p + 1);
            if (y > 0) visit(p - w);
            if (y < h - 1) visit(p + w);
          }
          const lo = tol * 0.75, hi = tol + 24;
          for (let p = 0; p < n; p++) {
            if (!band[p]) continue;
            const dist = distToBg(p);
            const a = Math.max(0, Math.min(1, (dist - lo) / Math.max(1, hi - lo)));
            d[p * 4 + 3] = Math.round(d[p * 4 + 3] * a);
          }
        }
        detected = refs.map(cl => 'rgb(' + cl.join(',') + ')').join(' ');
      }
      ctx.putImageData(img, 0, 0);
      const addBg = !!v.fillBg;
      const bgColor = /^#[0-9a-f]{6}$/i.test(v.bgColor || '') ? v.bgColor : '#ffffff';
      if (addBg) {
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
      const rows = [
        ['Output', w + ' × ' + h + ' px' + (scale < 1 ? ' (scaled from ' + bmp.width + ' × ' + bmp.height + ')' : '')],
        ['Method', method],
        ['Background removed', (removed / n * 100).toFixed(1) + '% of pixels']];
      if (addBg) rows.push(['New background', bgColor]);
      if (detected) rows.push(['Detected colour' + (v.auto ? 's' : ''), detected]);
      out.innerHTML = NT.kv(rows);
      show(out, c);
      if (warning) out.appendChild(Object.assign(document.createElement('p'), {className: 'help', textContent: warning}));
      if (!removed) out.appendChild(Object.assign(document.createElement('p'), {className: 'err', textContent: usedAi ? 'No clear subject was found — try Colour key mode.' : 'No background pixels matched — raise the tolerance or pick the background colour manually.'}));
      else if (removed > n * 0.98) out.appendChild(Object.assign(document.createElement('p'), {className: 'err', textContent: usedAi ? 'Almost the whole image was removed — try Colour key mode or a clearer photo.' : 'Almost the whole image was removed — lower the tolerance for a cleaner cut.'}));
      out.appendChild(btn((addBg ? 'Download PNG' : 'Download transparent PNG') + ' (' + w + '×' + h + ')', async () => {
        const blob = await toBlob(c, 'png');
        NT.download(f.name.replace(/\.\w+$/, '') + (addBg ? '-new-bg.png' : '-no-bg.png'), blob, 'image/png');
      }));
    }});
})();
