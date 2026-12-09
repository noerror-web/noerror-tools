/* Media tools — the 10 ids from data/tools.json. Web Audio, MediaRecorder, canvas; no ffmpeg. */
(function () {
  const T = NT.TOOL_DEFS;
  const btn = (label, fn) => {
    const b = document.createElement('button');
    b.className = 'ghost'; b.textContent = label; b.style.marginTop = '10px';
    b.addEventListener('click', fn);
    return b;
  };
  const fmtS = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + '.' + String(Math.floor((s % 1) * 10));
  const encodeWAV = buffer => {
    const chans = buffer.numberOfChannels, len = buffer.length;
    const out = new ArrayBuffer(44 + len * chans * 2);
    const dv = new DataView(out);
    const wr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    wr(0, 'RIFF'); dv.setUint32(4, 36 + len * chans * 2, true); wr(8, 'WAVEfmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, chans, true);
    dv.setUint32(24, buffer.sampleRate, true);
    dv.setUint32(28, buffer.sampleRate * chans * 2, true); dv.setUint16(32, chans * 2, true); dv.setUint16(34, 16, true);
    wr(36, 'data'); dv.setUint32(40, len * chans * 2, true);
    let o = 44;
    for (let i = 0; i < len; i++) for (let c = 0; c < chans; c++) {
      let x = buffer.getChannelData(c)[i];
      x = Math.max(-1, Math.min(1, x));
      dv.setInt16(o, x < 0 ? x * 32768 : x * 32767, true); o += 2;
    }
    return out;
  };
  const decodeAudio = async (file) => {
    const ac = new AudioContext();
    const buf = await ac.decodeAudioData(await NT.readFile(file));
    ac.close();
    return buf;
  };
  const recordFromVideo = async (file, out, opts) => {
    // Draw video frames (optionally scaled) into a canvas, record with MediaRecorder.
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.muted = true;
    await new Promise((res, rej) => { video.onloadedmetadata = res; video.onerror = () => rej(new Error('Could not read this video.')); });
    const tw = opts.width || video.videoWidth, th = opts.height || video.videoHeight;
    const c = document.createElement('canvas');
    c.width = tw % 2 ? tw - 1 : tw; c.height = th % 2 ? th - 1 : th;
    const ctx = c.getContext('2d');
    c.className = 'imgout'; c.style.maxWidth = '100%';
    out.innerHTML = '';
    out.appendChild(c);
    const prog = document.createElement('p');
    out.appendChild(prog);
    const stream = c.captureStream(30);
    const rec = new MediaRecorder(stream, {mimeType: opts.mimeType, videoBitsPerSecond: opts.bps});
    const chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    const done = new Promise(res => rec.onstop = res);
    video.currentTime = 0;
    await video.play();
    rec.start(500);
    const draw = () => {
      ctx.drawImage(video, 0, 0, c.width, c.height);
      prog.textContent = 'Encoding… ' + fmtS(video.currentTime) + ' / ' + fmtS(video.duration || 0);
      if (!video.ended && !video.paused) requestAnimationFrame(draw);
      else rec.state !== 'inactive' && rec.stop();
    };
    draw();
    await done;
    video.pause();
    return new Blob(chunks, {type: opts.mimeType});
  };

  // Minimal GIF89a encoder: fixed 6×6×6 colour cube palette + LZW.
  const GIF = (() => {
    const makeLCT = () => {
      const t = new Uint8Array(256 * 3);
      let i = 0;
      for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51) { t[i++] = r; t[i++] = g; t[i++] = b; }
      while (i < 768) t[i++] = 0;
      return t;
    };
    const LCT = makeLCT();
    const idx = (r, g, b) => {
      const q = x => x > 230 ? 5 : Math.round(x / 51);
      return q(r) * 36 + q(g) * 6 + q(b);
    };
    const LZW = (codes, minBits) => {
      const out = [];
      let cur = 0, curBits = 0;
      const emit = (n, bits) => {
        cur |= n << curBits; curBits += bits;
        while (curBits >= 8) { out.push(cur & 255); cur >>= 8; curBits -= 8; }
      };
      const clearCode = 1 << minBits, eoi = clearCode + 1;
      let codeSize = minBits + 1, dict = new Map(), next = eoi + 1;
      emit(clearCode, codeSize);
      if (!codes.length) { emit(eoi, codeSize); if (curBits) out.push(cur & 255); return out; }
      let w = codes[0];
      for (let i = 1; i < codes.length; i++) {
        const k = codes[i];
        const key = w + ',' + k;
        if (dict.has(key)) { w = dict.get(key); continue; }
        emit(w, codeSize);
        dict.set(key, next);
        if (next === (1 << codeSize) && codeSize < 12) codeSize++;
        next++;
        if (next > 4095) { emit(clearCode, codeSize); dict.clear(); next = eoi + 1; codeSize = minBits + 1; }
        w = k;
      }
      emit(w, codeSize);
      emit(eoi, codeSize);
      if (curBits) out.push(cur & 255);
      return out;
    };
    return function gif(frames, w, h, delayCs) {
      const chunks = [];
      const push = a => a.forEach(b => chunks.push(b));
      push([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, w & 255, w >> 8, h & 255, h >> 8, 0xF7, 0, 0]);
      push([...LCT]);
      push([0x21, 0xFF, 11, ...'NETSCAPE2.0'.split('').map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0]); // loop forever
      for (const frame of frames) {
        push([0x21, 0xF9, 4, 4, delayCs & 255, delayCs >> 8, 0, 0]);
        push([0x2C, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0]);
        const px = new Uint8Array(w * h);
        for (let i = 0, j = 0; j < px.length; i += 4, j++) px[j] = idx(frame.data[i], frame.data[i + 1], frame.data[i + 2]);
        const lzw = LZW([...px], 8);
        push([8]); // LZW minimum code size
        for (let i = 0; i < lzw.length; i += 255) {
          const block = lzw.slice(i, i + 255);
          push([block.length, ...block]);
        }
        push([0]);
      }
      push([0x3B]);
      return new Uint8Array(chunks);
    };
  })();

  const framesFromVideo = async (file, out, {fps, from, to, maxW}) => {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(file);
    video.muted = true;
    await new Promise((res, rej) => { video.onloadedmetadata = res; video.onerror = () => rej(new Error('Could not read this video.')); });
    const s = Math.min(1, maxW / video.videoWidth);
    const w = Math.round(video.videoWidth * s), h = Math.round(video.videoHeight * s);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const frames = [];
    const step = 1 / fps;
    for (let t = from; t < Math.min(to, video.duration); t += step) {
      await new Promise(res => {
        video.onseeked = res;
        video.currentTime = t;
      });
      ctx.drawImage(video, 0, 0, w, h);
      frames.push(ctx.getImageData(0, 0, w, h));
      out.innerHTML = '<p>Captured ' + frames.length + ' frames… (' + t.toFixed(1) + 's)</p>';
      if (frames.length > 300) break;
    }
    return {frames, w, h};
  };

  T.push({ id: 'video-to-gif', fields: [
      { key: 'file', label: 'Video', type: 'file', accept: 'video/*' },
      { key: 'from', label: 'Start (seconds)', type: 'number', value: 0 },
      { key: 'to', label: 'End (seconds)', type: 'number', value: 3 },
      { key: 'fps', label: 'Frames per second', type: 'number', value: 10, min: 2, max: 20 },
      { key: 'w', label: 'Width (px)', type: 'number', value: 360, min: 80, max: 800 }],
    button: 'Make GIF',
    note: 'Uses a fixed 216-colour palette, so gradients can band. Keep clips short and the width modest for a sensible file size.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a video.');
      const from = Math.max(0, +v.from);
      const {frames, w, h} = await framesFromVideo(f, out, {fps: +v.fps, from, to: from + Math.min(+v.to - from, 15), maxW: +v.w});
      if (frames.length < 2) throw new Error('Not enough frames captured — lengthen the clip.');
      out.innerHTML = '<p>Encoding ' + frames.length + ' frames…</p>';
      await new Promise(r => setTimeout(r, 30));
      const gif = GIF(frames, w, h, Math.round(100 / +v.fps));
      NT.download(f.name.replace(/\.\w+$/, '') + '.gif', gif, 'image/gif');
      out.innerHTML = '<p class="ok-msg">GIF ready: ' + frames.length + ' frames, ' + w + '×' + h + ', ' + (gif.length / 1024).toFixed(0) + ' KB — downloading.</p>';
    }});

  T.push({ id: 'gif-maker', fields: [
      { key: 'files', label: 'Frames (in order)', type: 'file', accept: 'image/*', multiple: true },
      { key: 'delay', label: 'Delay per frame (ms)', type: 'number', value: 200, min: 20 },
      { key: 'w', label: 'Width (px, first frame sets height)', type: 'number', value: 400, min: 80, max: 800 }],
    button: 'Make GIF',
    run: async (v, out) => {
      if (v.files.length < 2) throw new Error('Choose at least two images.');
      const w = +v.w;
      const frames = [];
      let h = null;
      for (const f of v.files) {
        const bmp = await createImageBitmap(new Blob([await NT.readFile(f)], {type: f.type || 'image/png'}));
        const s = w / bmp.width;
        h = h || Math.round(bmp.height * s);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(bmp, 0, 0, w, Math.round(bmp.height * s));
        frames.push(c.getContext('2d').getImageData(0, 0, w, h));
        out.innerHTML = '<p>Loaded ' + frames.length + '/' + v.files.length + ' frames…</p>';
      }
      const gif = GIF(frames, w, h, Math.round((+v.delay) / 10));
      NT.download('animation.gif', gif, 'image/gif');
      out.innerHTML = '<p class="ok-msg">GIF ready: ' + frames.length + ' frames, ' + (gif.length / 1024).toFixed(0) + ' KB — downloading.</p>';
    }});

  T.push({ id: 'audio-trimmer', fields: [
      { key: 'file', label: 'Audio file', type: 'file', accept: 'audio/*' },
      { key: 'start', label: 'Start (seconds)', type: 'number', value: 0, min: 0 },
      { key: 'end', label: 'End (seconds, blank = full)', type: 'number' },
      { key: 'fade', label: 'Fade in/out 0.2 s', type: 'checkbox', value: true }],
    button: 'Trim',
    note: 'Exports WAV (16-bit PCM). Browsers cannot encode MP3 natively, so lossless trimming means WAV output.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose an audio file.');
      const buf = await decodeAudio(f);
      const start = Math.max(0, +v.start), end = Math.min(buf.duration, v.end ? +v.end : buf.duration);
      if (end <= start) throw new Error('End must come after start.');
      const len = Math.floor((end - start) * buf.sampleRate);
      const cut = new AudioContext().createBuffer(buf.numberOfChannels, len, buf.sampleRate);
      for (let c = 0; c < buf.numberOfChannels; c++) {
        const src = buf.getChannelData(c).slice(Math.floor(start * buf.sampleRate), Math.floor(start * buf.sampleRate) + len);
        const dst = cut.getChannelData(c);
        dst.set(src);
        if (v.fade) {
          const fn = Math.min(len, buf.sampleRate * .2);
          for (let i = 0; i < fn; i++) { dst[i] *= i / fn; dst[len - 1 - i] *= i / fn; }
        }
      }
      NT.download(f.name.replace(/\.\w+$/, '') + '-trim.wav', encodeWAV(cut), 'audio/wav');
      out.innerHTML = NT.kv([
        ['Source', fmtS(buf.duration)], ['Trimmed', fmtS(cut.duration)],
        ['Output', 'WAV 16-bit ' + buf.sampleRate + ' Hz']]);
    }});

  T.push({ id: 'audio-converter', fields: [
      { key: 'file', label: 'Audio or video file', type: 'file', accept: 'audio/*,video/*' }],
    button: 'Convert to WAV',
    note: 'Decodes whatever your browser can play (MP3, M4A/AAC, OGG, FLAC, WAV, video soundtracks) and exports WAV. Encoding to MP3/AAC is not possible natively in the browser.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a file.');
      const buf = await decodeAudio(f);
      NT.download(f.name.replace(/\.\w+$/, '') + '.wav', encodeWAV(buf), 'audio/wav');
      out.innerHTML = NT.kv([
        ['Channels', buf.numberOfChannels], ['Sample rate', buf.sampleRate.toLocaleString() + ' Hz'],
        ['Duration', fmtS(buf.duration)], ['Output', 'WAV 16-bit']]);
    }});

  T.push({ id: 'mute-video', fields: [
      { key: 'file', label: 'Video', type: 'file', accept: 'video/*' }],
    button: 'Remove audio',
    note: 'Records the video track (30 fps) through a canvas into a WebM file without sound. Quality and container depend on your browser.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a video.');
      const blob = await recordFromVideo(f, out, {mimeType: 'video/webm'});
      NT.download(f.name.replace(/\.\w+$/, '') + '-muted.webm', blob, 'video/webm');
      out.innerHTML += '<p class="ok-msg">Silent WebM saved (' + (blob.size / 1048576).toFixed(1) + ' MB).</p>';
    }});

  T.push({ id: 'extract-audio', fields: [
      { key: 'file', label: 'Video file', type: 'file', accept: 'video/*' }],
    button: 'Extract',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a video.');
      let buf;
      try { buf = await decodeAudio(f); }
      catch { throw new Error('This file has no audio track the browser can decode. Try an MP4, WebM with AAC/Opus, or a separate audio file.'); }
      NT.download(f.name.replace(/\.\w+$/, '') + '.wav', encodeWAV(buf), 'audio/wav');
      out.innerHTML = NT.kv([
        ['Duration', fmtS(buf.duration)], ['Channels', buf.numberOfChannels],
        ['Output', 'WAV 16-bit ' + buf.sampleRate + ' Hz']]);
    }});

  T.push({ id: 'video-thumbnail', fields: [
      { key: 'file', label: 'Video', type: 'file', accept: 'video/*' },
      { key: 'at', label: 'Timestamp (seconds)', type: 'number', value: 1, min: 0 },
      { key: 'fmt', label: 'Format', type: 'select', options: ['png', 'jpeg'], value: 'jpeg' }],
    button: 'Grab frame',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a video.');
      const video = document.createElement('video');
      video.src = URL.createObjectURL(f);
      video.muted = true;
      await new Promise((res, rej) => { video.onloadedmetadata = res; video.onerror = () => rej(new Error('Could not read this video.')); });
      const at = Math.min(Math.max(0, +v.at), video.duration - .05);
      video.currentTime = at;
      await new Promise(res => video.onseeked = res);
      const c = document.createElement('canvas');
      c.width = video.videoWidth; c.height = video.videoHeight;
      c.getContext('2d').drawImage(video, 0, 0);
      c.className = 'imgout'; c.style.maxWidth = '100%';
      out.innerHTML = NT.kv([['Resolution', c.width + '×' + c.height], ['Timestamp', fmtS(at)]]);
      out.appendChild(c);
      const blob = await new Promise(res => c.toBlob(res, 'image/' + v.fmt, .92));
      out.appendChild(btn('Download ' + v.fmt.toUpperCase(), () => NT.download(f.name.replace(/\.\w+$/, '') + '-' + at.toFixed(1) + 's.' + v.fmt, blob, 'image/' + v.fmt)));
    }});

  T.push({ id: 'resize-video', fields: [
      { key: 'file', label: 'Video', type: 'file', accept: 'video/*' },
      { key: 'w', label: 'Target width (px)', type: 'number', value: 640, min: 120, max: 1920 }],
    button: 'Resize',
    note: 'Re-encodes through a canvas at 30 fps into WebM. Quality varies by browser; small files for chat apps are the goal.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a video.');
      const video = document.createElement('video');
      video.src = URL.createObjectURL(f);
      await new Promise((res, rej) => { video.onloadedmetadata = res; video.onerror = () => rej(new Error('Could not read this video.')); });
      const w = Math.min(+v.w, 1920), h = Math.round(video.videoHeight * w / video.videoWidth);
      const blob = await recordFromVideo(f, out, {mimeType: 'video/webm', width: w, height: h});
      NT.download(f.name.replace(/\.\w+$/, '') + '-' + w + 'p.webm', blob, 'video/webm');
      out.innerHTML += NT.kv([
        ['Before', video.videoWidth + '×' + video.videoHeight],
        ['After', cSize(blob)]]);
      function cSize(b) { return w + '×' + h + ' WebM, ' + (b.size / 1048576).toFixed(1) + ' MB'; }
    }});

  T.push({ id: 'compress-video', fields: [
      { key: 'file', label: 'Video', type: 'file', accept: 'video/*' },
      { key: 'mbps', label: 'Target bitrate (Mbps)', type: 'number', value: 1, min: .2, max: 8, step: '0.1' },
      { key: 'w', label: 'Scale width to (px)', type: 'number', value: 854 }],
    button: 'Compress',
    note: 'Re-encodes to WebM at the chosen bitrate. The final size is only known after encoding finishes.',
    run: async (v, out) => {
      const f = v.file[0];
      if (!f) throw new Error('Choose a video.');
      const video = document.createElement('video');
      video.src = URL.createObjectURL(f);
      await new Promise((res, rej) => { video.onloadedmetadata = res; video.onerror = () => rej(new Error('Could not read this video.')); });
      const w = Math.min(+v.w, 1920), h = Math.round(video.videoHeight * w / video.videoWidth);
      const blob = await recordFromVideo(f, out, {mimeType: 'video/webm', width: w, height: h, bps: +v.mbps * 1e6});
      NT.download(f.name.replace(/\.\w+$/, '') + '-small.webm', blob, 'video/webm');
      out.innerHTML += NT.kv([
        ['Original', video.videoWidth + '×' + video.videoHeight + ', ' + (f.size / 1048576).toFixed(1) + ' MB'],
        ['Compressed', w + '×' + h + ' @ ' + v.mbps + ' Mbps, ' + (blob.size / 1048576).toFixed(1) + ' MB']]);
    }});

  T.push({ id: 'subtitle-shift', fields: [
      { key: 'file', label: 'Subtitle file (.srt or .vtt)', type: 'file', accept: '.srt,.vtt,text/plain' },
      { key: 'text', label: '…or paste it', type: 'textarea', rows: 8, placeholder: '1\n00:00:01,000 --> 00:00:03,500\nHello!' },
      { key: 'shift', label: 'Shift by (seconds, negative to pull earlier)', type: 'number', value: 0, step: '0.1' },
      { key: 'scale', label: 'Time scale (1 = none, 1.02 = 2% longer)', type: 'number', value: 1, min: .5, max: 2, step: '0.01' }],
    button: 'Shift timings',
    run: async (v, out) => {
      const text = (v.file[0] ? await NT.readText(v.file[0]) : '') || v.text || '';
      if (!text.trim()) throw new Error('Choose a subtitle file or paste one.');
      const isVTT = /^\s*WEBVTT/.test(text);
      const t2ms = t => {
        const m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(t);
        if (!m) return null;
        return +m[1] * 36e5 + +m[2] * 6e4 + +m[3] * 1e3 + +m[4].padEnd(3, '0');
      };
      const ms2 = (ms, vtt) => {
        const h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60, msr = ms % 1000;
        return (vtt ? '' : '') + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + (vtt ? '.' : ',') + String(msr).padStart(3, '0');
      };
      const shift = +v.shift * 1000, scale = +v.scale;
      let count = 0;
      const outLines = text.split('\n').map(line => {
        const m = /(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3})/.exec(line);
        if (!m) return line;
        const a = t2ms(m[1]), b = t2ms(m[2]);
        count++;
        return ms2(Math.max(0, a * scale + shift), isVTT) + ' --> ' + ms2(Math.max(0, b * scale + shift), isVTT);
      }).join('\n');
      out.innerHTML = '<p>' + count + ' timed line' + (count === 1 ? '' : 's') + ' adjusted' +
        (shift ? ' by ' + (+v.shift > 0 ? '+' : '') + v.shift + ' s' : '') + (scale !== 1 ? ', scaled ×' + scale : '') + '.</p>' +
        '<div class="out" style="max-height:360px;overflow:auto"><pre>' + NT.esc(outLines) + '</pre></div>';
      const name = v.file[0] ? v.file[0].name : 'subtitles.' + (isVTT ? 'vtt' : 'srt');
      out.appendChild(btn('Download', () => NT.download(name.replace(/(\.\w+)?$/, m => m || (isVTT ? '.vtt' : '.srt')), outLines, 'text/plain')));
    }});
})();
