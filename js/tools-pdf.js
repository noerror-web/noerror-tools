/* PDF tools — the 15 ids from data/tools.json. Uses vendored pdf-lib (window.pdfLib) and pdf.js (ES module). */
(function () {
  const T = NT.TOOL_DEFS;
  const pdfLib = window.PDFLib;
  const btn = (label, fn) => {
    const b = document.createElement('button');
    b.className = 'ghost'; b.textContent = label; b.style.marginTop = '10px';
    b.addEventListener('click', fn);
    return b;
  };
  const kb = n => (n / 1024).toLocaleString(undefined, {maximumFractionDigits: 1}) + ' KB';
  const loadPdfjs = async () => {
    const pdfjs = await import('../vendor/pdfjs.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = './vendor/pdfjs.worker.mjs';
    return pdfjs;
  };
  const pdfBytes = async file => await NT.readFile(file);
  const pdfDoc = async file => pdfLib.PDFDocument.load(await pdfBytes(file), {ignoreEncryption: true});
  const parseRanges = (spec, max) => {
    const pages = new Set();
    for (const part of spec.split(',')) {
      const p = part.trim();
      if (!p) continue;
      const m = /^(\d+)(?:-(\d+))?$/.exec(p);
      if (!m) throw new Error('Bad range: ' + p);
      let a = +m[1], b = m[2] ? +m[2] : a;
      if (a < 1 || b > max || a > b) throw new Error('Pages go from 1 to ' + max);
      for (let i = a; i <= b; i++) pages.add(i - 1);
    }
    if (!pages.size) throw new Error('Pick at least one page.');
    return [...pages].sort((x, y) => x - y);
  };
  const fmtBytes = async (f, label) => f.size;

  T.push({ id: 'merge-pdf', fields: [
      { key: 'files', label: 'PDFs in merge order', type: 'file', accept: 'application/pdf,.pdf', multiple: true },
      { key: 'order', label: 'Order (1-based file numbers, e.g. "3,1,2" — blank for as listed)', type: 'text', placeholder: '3,1,2' }],
    button: 'Merge',
    run: async (v, out) => {
      const files = v.files;
      if (files.length < 2) throw new Error('Choose at least two PDFs.');
      const order = v.order.trim() ? v.order.split(',').map(s => +s.trim() - 1) : files.map((_, i) => i);
      if (order.some(i => !(i >= 0 && i < files.length))) throw new Error('Order references a file number that does not exist.');
      const merged = await pdfLib.PDFDocument.create();
      for (const i of order) {
        const src = await pdfDoc(files[i]);
        (await merged.copyPages(src, src.getPageIndices())).forEach(p => merged.addPage(p));
      }
      const bytes = await merged.save();
      NT.download('merged.pdf', bytes, 'application/pdf');
      out.innerHTML = '<p class="ok-msg">' + files.length + ' PDFs merged into <b>merged.pdf</b> (' + merged.getPageCount() + ' pages, ' + kb(bytes.length) + ').</p>';
    }});

  T.push({ id: 'split-pdf', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' },
      { key: 'ranges', label: 'Pages or ranges to extract', type: 'text', placeholder: '1-3, 5, 8-10' },
      { key: 'separate', label: 'Download each page as its own file', type: 'checkbox' }],
    button: 'Extract',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const src = await pdfDoc(f);
      const pages = parseRanges(v.ranges, src.getPageCount());
      if (v.separate) {
        for (const p of pages) {
          const doc = await pdfLib.PDFDocument.create();
          doc.addPage(await doc.copyPages(src, [p])[0]);
          NT.download(f.name.replace(/\.pdf$/i, '') + '-p' + (p + 1) + '.pdf', await doc.save(), 'application/pdf');
        }
        out.innerHTML = '<p class="ok-msg">' + pages.length + ' single-page PDFs downloaded.</p>';
      } else {
        const doc = await pdfLib.PDFDocument.create();
        (await doc.copyPages(src, pages)).forEach(p => doc.addPage(p));
        const bytes = await doc.save();
        NT.download(f.name.replace(/\.pdf$/i, '') + '-extract.pdf', bytes, 'application/pdf');
        out.innerHTML = '<p class="ok-msg">Extracted ' + pages.length + ' pages (' + kb(bytes.length) + ').</p>';
      }
    }});

  T.push({ id: 'compress-pdf', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' }],
    button: 'Compress',
    note: 'Re-saves with object streams, which trims structural overhead. Embedded photos are not downsampled, so image-heavy PDFs shrink little — try pdf-to-images or print-to-PDF for those.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const doc = await pdfDoc(f);
      const bytes = await doc.save({useObjectStreams: true});
      NT.download(f.name.replace(/\.pdf$/i, '') + '-compressed.pdf', bytes, 'application/pdf');
      out.innerHTML = NT.kv([
        ['Before', kb(f.size)], ['After', kb(bytes.length)],
        ['Change', (bytes.length <= f.size ? '−' : '+') + Math.abs(100 - 100 * bytes.length / f.size).toFixed(1) + '%'],
        ['Pages', doc.getPageCount()]]);
    }});

  T.push({ id: 'pdf-to-images', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' },
      { key: 'pages', label: 'Pages (blank = all)', type: 'text', placeholder: '1-3' },
      { key: 'fmt', label: 'Format', type: 'select', options: ['PNG', 'JPEG'], value: 'PNG' },
      { key: 'scale', label: 'Resolution scale (2 = crisp)', type: 'number', value: 2, min: 0.5, max: 4, step: '0.5' }],
    button: 'Render pages',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const pdfjs = await loadPdfjs();
      const pdf = await pdfjs.getDocument({data: await pdfBytes(f)}).promise;
      const pages = v.pages.trim() ? parseRanges(v.pages, pdf.numPages) : [...Array(pdf.numPages).keys()];
      out.innerHTML = '<p>Rendering ' + pages.length + ' page' + (pages.length === 1 ? '' : 's') + '…</p>';
      for (const p of pages) {
        const page = await pdf.getPage(p + 1);
        const vp = page.getViewport({scale: +v.scale || 2});
        const canvas = document.createElement('canvas');
        canvas.width = vp.width; canvas.height = vp.height;
        await page.render({canvasContext: canvas.getContext('2d'), viewport: vp}).promise;
        const blob = await new Promise(res => canvas.toBlob(res, 'image/' + v.fmt.toLowerCase(), .92));
        NT.download(f.name.replace(/\.pdf$/i, '') + '-p' + (p + 1) + '.' + v.fmt.toLowerCase(), blob, 'image/' + v.fmt.toLowerCase());
        out.innerHTML = '<p>Rendered ' + (pages.indexOf(p) + 1) + ' of ' + pages.length + '…</p>';
      }
      out.innerHTML = '<p class="ok-msg">' + pages.length + ' image' + (pages.length === 1 ? '' : 's') + ' downloaded.</p>';
    }});

  T.push({ id: 'images-to-pdf', fields: [
      { key: 'files', label: 'Images (JPEG/PNG), in order', type: 'file', accept: 'image/jpeg,image/png', multiple: true },
      { key: 'size', label: 'Page size', type: 'select', options: [['fit', 'Fit to image'], ['a4', 'A4'], ['letter', 'US Letter']] },
      { key: 'margin', label: 'Margin (pt, A4/Letter only)', type: 'number', value: 24 }],
    button: 'Create PDF',
    run: async (v, out) => {
      if (!v.files.length) throw new Error('Choose at least one image.');
      const doc = await pdfLib.PDFDocument.create();
      for (const f of v.files) {
        let img;
        if (/\.png$/i.test(f.name) || f.type === 'image/png') img = await doc.embedPng(await NT.readFile(f));
        else img = await doc.embedJpg(await NT.readFile(f));
        if (v.size === 'fit') {
          const p = doc.addPage([img.width, img.height]);
          p.drawImage(img, {x: 0, y: 0, width: img.width, height: img.height});
        } else {
          const [pw, ph] = v.size === 'a4' ? [595.28, 841.89] : [612, 792];
          const p = doc.addPage([pw, ph]);
          const m = Math.max(0, +v.margin || 0);
          const s = Math.min((pw - 2 * m) / img.width, (ph - 2 * m) / img.height);
          p.drawImage(img, {x: (pw - img.width * s) / 2, y: (ph - img.height * s) / 2, width: img.width * s, height: img.height * s});
        }
      }
      const bytes = await doc.save();
      NT.download('images.pdf', bytes, 'application/pdf');
      out.innerHTML = '<p class="ok-msg">' + v.files.length + ' image' + (v.files.length === 1 ? '' : 's') + ' → images.pdf (' + kb(bytes.length) + ').</p>';
    }});

  T.push({ id: 'rotate-pdf', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' },
      { key: 'angle', label: 'Rotate by', type: 'select', options: [['90', '90° clockwise'], ['180', '180°'], ['270', '90° counter-clockwise']] },
      { key: 'pages', label: 'Pages (blank = all)', type: 'text', placeholder: '1, 4-6' }],
    button: 'Rotate',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const doc = await pdfDoc(f);
      const pages = v.pages.trim() ? parseRanges(v.pages, doc.getPageCount()) : doc.getPageIndices();
      for (const p of pages) doc.getPages()[p].setRotation(pdfLib.degrees((doc.getPages()[p].getRotation().angle + +v.angle) % 360));
      const bytes = await doc.save();
      NT.download(f.name.replace(/\.pdf$/i, '') + '-rotated.pdf', bytes, 'application/pdf');
      out.innerHTML = '<p class="ok-msg">' + pages.length + ' page' + (pages.length === 1 ? '' : 's') + ' rotated by ' + v.angle + '°.</p>';
    }});

  T.push({ id: 'delete-pdf-pages', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' },
      { key: 'pages', label: 'Pages to delete', type: 'text', placeholder: '2, 5-7' }],
    button: 'Delete pages',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const doc = await pdfDoc(f);
      const kill = parseRanges(v.pages, doc.getPageCount());
      if (kill.length >= doc.getPageCount()) throw new Error('That would delete every page.');
      for (const p of [...kill].reverse()) doc.removePage(p);
      const bytes = await doc.save();
      NT.download(f.name.replace(/\.pdf$/i, '') + '-trimmed.pdf', bytes, 'application/pdf');
      out.innerHTML = '<p class="ok-msg">Deleted ' + kill.length + ' page' + (kill.length === 1 ? '' : 's') + '; ' + doc.getPageCount() + ' remain.</p>';
    }});

  T.push({ id: 'pdf-watermark', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' },
      { key: 'text', label: 'Watermark text', type: 'text', placeholder: 'CONFIDENTIAL', value: 'CONFIDENTIAL' },
      { key: 'size', label: 'Font size', type: 'number', value: 48 },
      { key: 'opacity', label: 'Opacity (0–1)', type: 'number', value: .15, min: .02, max: 1, step: '0.01' },
      { key: 'angle', label: 'Angle (degrees)', type: 'number', value: 45 },
      { key: 'color', label: 'Colour', type: 'color', value: '#888888' }],
    button: 'Stamp',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const doc = await pdfDoc(f);
      const font = await doc.embedFont(pdfLib.StandardFonts.HelveticaBold);
      const r = parseInt(v.color.slice(1, 3), 16) / 255, g = parseInt(v.color.slice(3, 5), 16) / 255, b = parseInt(v.color.slice(5, 7), 16) / 255;
      for (const page of doc.getPages()) {
        const {width, height} = page.getSize();
        const tw = font.widthOfTextAtSize(v.text, +v.size);
        page.drawText(v.text, {
          x: width / 2 - tw / 2 * Math.cos(v.angle * Math.PI / 180),
          y: height / 2 - tw / 2 * Math.sin(v.angle * Math.PI / 180),
          size: +v.size, font, color: pdfLib.rgb(r, g, b), opacity: +v.opacity,
          rotate: pdfLib.degrees(+v.angle)});
      }
      const bytes = await doc.save();
      NT.download(f.name.replace(/\.pdf$/i, '') + '-watermarked.pdf', bytes, 'application/pdf');
      out.innerHTML = '<p class="ok-msg">Stamped ' + doc.getPageCount() + ' page' + (doc.getPageCount() === 1 ? '' : 's') + '.</p>';
    }});

  T.push({ id: 'pdf-metadata', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' }],
    button: 'Read',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const pdfjs = await loadPdfjs();
      const pdf = await pdfjs.getDocument({data: await pdfBytes(f)}).promise;
      const meta = await pdf.getMetadata();
      const i = meta.info || {};
      out.innerHTML = NT.kv([
        ['File', f.name], ['Size', kb(f.size)],
        ['Pages', pdf.numPages],
        ['Title', i.Title || '—'], ['Author', i.Author || '—'],
        ['Subject', i.Subject || '—'], ['Producer', i.Producer || '—'],
        ['Creator', i.Creator || '—'],
        ['Created', i.CreationDate ? new Date(i.CreationDate).toLocaleString() : '—'],
        ['Modified', i.ModDate ? new Date(i.ModDate).toLocaleString() : '—'],
        ['Encrypted', meta.encryptionFilename || i.IsEncrypted ? 'yes' : 'no']]);
    }});

  T.push({ id: 'word-to-pdf', fields: [
      { key: 'file', label: '.docx file', type: 'file', accept: '.docx' }],
    button: 'Convert',
    note: 'Text and paragraph structure are carried over (headings become larger type). Images, tables and columns are not converted.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a .docx file.');
      if (!/\.docx$/i.test(f.name)) throw new Error('That is not a .docx file.');
      const u8 = new Uint8Array(await NT.readFile(f));
      // read word/document.xml through the ZIP central directory
      let eo = -1;
      for (let i = u8.length - 22; i >= 0; i--) if (u8[i] === 0x50 && u8[i + 1] === 0x4B && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) { eo = i; break; }
      if (eo < 0) throw new Error('Could not read word/document.xml — is this a valid .docx?');
      const dv = new DataView(u8.buffer);
      const count = dv.getUint16(eo + 10, true);
      let pos = dv.getUint32(eo + 16, true);
      const dec = new TextDecoder();
      let xmlText = null;
      for (let i = 0; i < count; i++) {
        const method = dv.getUint16(pos + 10, true);
        const csize = dv.getUint32(pos + 20, true);
        const nlen = dv.getUint16(pos + 28, true);
        const elen = dv.getUint16(pos + 30, true);
        const clen = dv.getUint16(pos + 32, true);
        const lho = dv.getUint32(pos + 42, true);
        const name = dec.decode(u8.slice(pos + 46, pos + 46 + nlen));
        if (name === 'word/document.xml') {
          const lnlen = dv.getUint16(lho + 26, true);
          const lelen = dv.getUint16(lho + 28, true);
          const start = lho + 30 + lnlen + lelen;
          const data = u8.slice(start, start + csize);
          if (method === 0) xmlText = dec.decode(data);
          else if (method === 8) {
            const ds = new DecompressionStream('deflate-raw');
            xmlText = dec.decode(await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer());
          }
          break;
        }
        pos += 46 + nlen + elen + clen;
      }
      if (!xmlText) throw new Error('Could not read word/document.xml — is this a valid .docx?');
      const docxml = new DOMParser().parseFromString(xmlText, 'text/xml');
      const paras = [...docxml.getElementsByTagName('*')].filter(e => e.tagName.endsWith(':p') || e.tagName === 'p');
      const lines = paras.map(p => {
        const style = [...p.getElementsByTagName('*')].find(e => e.tagName.endsWith(':pStyle'));
        const text = [...p.getElementsByTagName('*')].filter(e => e.tagName.endsWith(':t') || e.tagName === 't').map(t => t.textContent).join('');
        return {text, style: style ? style.getAttribute('w:val') || style.getAttribute('val') : ''};
      });
      const doc = await pdfLib.PDFDocument.create();
      const body = await doc.embedFont(pdfLib.StandardFonts.Helvetica);
      const head = await doc.embedFont(pdfLib.StandardFonts.HelveticaBold);
      let page = doc.addPage([595.28, 841.89]);
      let y = 800;
      for (const {text, style} of lines) {
        if (!text) { y -= 10; continue; }
        const isH = /^heading/i.test(style) || /^title/i.test(style);
        const size = isH ? (style.toLowerCase().includes('1') ? 20 : 16) : 11;
        const font = isH ? head : body;
        const lh = size * 1.4;
        let line = '';
        for (const word of text.split(' ')) {
          if (font.widthOfTextAtSize(line + word, size) > 547) {
            if (y < 40) { page = doc.addPage([595.28, 841.89]); y = 800; }
            page.drawText(line, {x: 24, y, size, font}); y -= lh;
            line = '';
          }
          line += word + ' ';
        }
        if (line.trim()) { if (y < 40) { page = doc.addPage([595.28, 841.89]); y = 800; } page.drawText(line.trim(), {x: 24, y, size, font}); y -= lh + (isH ? 6 : 0); }
      }
      const bytes = await doc.save();
      NT.download(f.name.replace(/\.docx$/i, '') + '.pdf', bytes, 'application/pdf');
      out.innerHTML = '<p class="ok-msg">Converted to <b>' + NT.esc(f.name.replace(/\.docx$/i, '')) + '.pdf</b> — ' + doc.getPageCount() + ' page' + (doc.getPageCount() === 1 ? '' : 's') + '.</p>';
    }});

  T.push({ id: 'pdf-to-text', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' },
      { key: 'pages', label: 'Pages (blank = all)', type: 'text', placeholder: '1-5' }],
    button: 'Extract text',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const pdfjs = await loadPdfjs();
      const pdf = await pdfjs.getDocument({data: await pdfBytes(f)}).promise;
      const pages = v.pages.trim() ? parseRanges(v.pages, pdf.numPages) : [...Array(pdf.numPages).keys()];
      const parts = [];
      for (const p of pages) {
        const page = await pdf.getPage(p + 1);
        const tc = await page.getTextContent();
        parts.push('--- Page ' + (p + 1) + ' ---\n' + tc.items.map(i => i.str).join(' '));
      }
      const text = parts.join('\n\n');
      out.innerHTML = '<p>' + text.length.toLocaleString() + ' characters from ' + pages.length + ' page' + (pages.length === 1 ? '' : 's') + '.</p>' +
        '<div class="out" style="max-height:360px;overflow:auto"><pre>' + NT.esc(text.slice(0, 20000)) + '</pre></div>';
      out.appendChild(btn('Download .txt', () => NT.download(f.name.replace(/\.pdf$/i, '') + '.txt', text, 'text/plain')));
    }});

  T.push({ id: 'pdf-page-numbers', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' },
      { key: 'format', label: 'Format', type: 'select', options: [['1', '1'], ['Page 1', 'Page 1'], ['1 / N', '1 / N']], value: '1 / N' },
      { key: 'pos', label: 'Position', type: 'select', options: [['bc', 'Bottom centre'], ['br', 'Bottom right'], ['bl', 'Bottom left']] },
      { key: 'start', label: 'Start numbering at', type: 'number', value: 1 }],
    button: 'Add folios',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const doc = await pdfDoc(f);
      const font = await doc.embedFont(pdfLib.StandardFonts.Helvetica);
      const pages = doc.getPages();
      pages.forEach((page, i) => {
        const n = i + (+v.start || 1);
        const label = v.format === '1' ? String(n) : v.format === 'Page 1' ? 'Page ' + n : n + ' / ' + (pages.length + (+v.start || 1) - 1);
        const size = 9;
        const tw = font.widthOfTextAtSize(label, size);
        const {width} = page.getSize();
        const x = v.pos === 'bc' ? (width - tw) / 2 : v.pos === 'br' ? width - tw - 36 : 36;
        page.drawText(label, {x, y: 22, size, font, color: pdfLib.rgb(.25, .25, .25)});
      });
      const bytes = await doc.save();
      NT.download(f.name.replace(/\.pdf$/i, '') + '-numbered.pdf', bytes, 'application/pdf');
      out.innerHTML = '<p class="ok-msg">Numbered ' + pages.length + ' page' + (pages.length === 1 ? '' : 's') + '.</p>';
    }});

  T.push({ id: 'extract-pdf-images', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' },
      { key: 'pages', label: 'Pages (blank = all)', type: 'text', placeholder: '1-3' }],
    button: 'Extract images',
    note: 'Finds bitmap images embedded in the PDF. Vector graphics and some oddly-encoded images cannot be exported as-is; those pages are reported.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const pdfjs = await loadPdfjs();
      const pdf = await pdfjs.getDocument({data: await pdfBytes(f)}).promise;
      const pages = v.pages.trim() ? parseRanges(v.pages, pdf.numPages) : [...Array(pdf.numPages).keys()];
      let found = 0, skipped = 0;
      out.innerHTML = '<p>Scanning ' + pages.length + ' page' + (pages.length === 1 ? '' : 's') + '…</p>';
      for (const p of pages) {
        const page = await pdf.getPage(p + 1);
        const ops = await page.getOperatorList();
        for (let i = 0; i < ops.fnArray.length; i++) {
          if (ops.fnArray[i] !== pdfjs.OPS.paintImageXObject) continue;
          const name = ops.argsArray[i][0];
          try {
            const img = name.startsWith('g_') ? await new Promise(res => page.objs.get(name, res)) : await page.objs.get(name);
            if (!img || !img.width) { skipped++; continue; }
            const canvas = document.createElement('canvas');
            canvas.width = img.width; canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            const bitmap = img.bitmap || img;
            ctx.drawImage(bitmap, 0, 0);
            const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
            NT.download(f.name.replace(/\.pdf$/i, '') + '-p' + (p + 1) + '-img' + (++found) + '.png', blob, 'image/png');
          } catch { skipped++; }
        }
      }
      out.innerHTML = found
        ? '<p class="ok-msg">' + found + ' image' + (found === 1 ? '' : 's') + ' downloaded' + (skipped ? '; ' + skipped + ' embedded object(s) could not be exported.' : '.') + '</p>'
        : '<p>No exportable bitmap images found' + (skipped ? ' (' + skipped + ' object(s) skipped — likely vector art)' : '') + '.</p>';
    }});

  T.push({ id: 'pdf-size-check', fields: [
      { key: 'file', label: 'PDF', type: 'file', accept: 'application/pdf,.pdf' }],
    button: 'Analyse',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const pdfjs = await loadPdfjs();
      const pdf = await pdfjs.getDocument({data: await pdfBytes(f)}).promise;
      const stats = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        let images = 0;
        const ops = await page.getOperatorList();
        for (const fn of ops.fnArray) if (fn === pdfjs.OPS.paintImageXObject) images++;
        stats.push({page: i, images, chars: tc.items.reduce((a, x) => a + x.str.length, 0)});
      }
      const heavy = [...stats].sort((a, b) => b.images - a.images || b.chars - a.chars).slice(0, 5);
      out.innerHTML = NT.kv([
        ['File', f.name], ['Size', kb(f.size)], ['Pages', pdf.numPages],
        ['Average size per page', kb(f.size / pdf.numPages)]]) +
        '<p style="margin:14px 0 6px"><b>Heaviest pages</b> (most images/text):</p><div class="out"><table><tr><th>Page</th><th>Images</th><th>Text chars</th></tr>' +
        heavy.map(s => '<tr><td>' + s.page + '</td><td>' + s.images + '</td><td>' + s.chars.toLocaleString() + '</td></tr>').join('') + '</table></div>' +
        '<p class="note">Pages with many embedded images dominate PDF size. Extract or re-export them as JPEG to shrink the file.</p>';
    }});

  T.push({ id: 'pdf-unlock', fields: [
      { key: 'file', label: 'Password-protected PDF', type: 'file', accept: 'application/pdf,.pdf' },
      { key: 'pw', label: 'Password', type: 'text' }],
    button: 'Unlock',
    note: 'Removes the open-password from a PDF you can already open. The rebuilt copy renders each page to an image, so text becomes non-selectable — use it for archiving, not editing.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a PDF.');
      const pdfjs = await loadPdfjs();
      let pdf;
      try {
        pdf = await pdfjs.getDocument({data: await pdfBytes(f), password: v.pw || ''}).promise;
      } catch (e) { throw new Error('Wrong password or unreadable PDF.'); }
      const doc = await pdfLib.PDFDocument.create();
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({scale: 2});
        const canvas = document.createElement('canvas');
        canvas.width = vp.width; canvas.height = vp.height;
        await page.render({canvasContext: canvas.getContext('2d'), viewport: vp}).promise;
        const jpg = await new Promise(res => canvas.toBlob(res, 'image/jpeg', .9));
        const img = await doc.embedJpg(await jpg.arrayBuffer());
        const p = doc.addPage([img.width, img.height]);
        p.drawImage(img, {x: 0, y: 0, width: img.width, height: img.height});
        out.innerHTML = '<p>Rebuilding page ' + i + ' of ' + pdf.numPages + '…</p>';
      }
      const bytes = await doc.save();
      NT.download(f.name.replace(/\.pdf$/i, '') + '-unlocked.pdf', bytes, 'application/pdf');
      out.innerHTML = '<p class="ok-msg">Unlocked copy downloaded (' + pdf.numPages + ' pages).</p>';
    }});
})();
