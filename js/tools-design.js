/* Design tools: colour palettes, CSS generators, sizing calculators and SVG makers. */
(function () {
  const add = TK.reg('Design');
  const code = TK.code, err = TK.err, esc = TK.esc, copyBtn = TK.copyBtn;
  const IN = (value, key, label, type) => ({ key: key || 'text', label: label || 'Value', type: type || 'text', value: value == null ? '' : String(value) });
  const NUMF = (value, key, label, extra) => Object.assign({ key: key || 'value', label: label || 'Value', type: 'number', value: value == null ? 1 : value, step: 1 }, extra || {});
  const SEL = (value, key, label, options) => ({ key: key || 'mode', label: label || 'Mode', type: 'select', value: value, options: options.map(o => Array.isArray(o) ? o : [o, o]) });
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 6, value: value == null ? '' : value });
  const CHK = (value, key, label) => ({ key: key, label: label, type: 'checkbox', value: !!value });
  const COLOR = (value, key, label) => ({ key: key || 'color', label: label || 'Colour', type: 'color', value: value || '#3b82f6' });

  function parseHex(v, alphaDefault) {
    let s = String(v == null ? '' : v).trim().replace(/^#/, '');
    if (/^[0-9a-f]{3,4}$/i.test(s)) s = s.split('').map(c => c + c).join('');
    if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(s)) throw new Error('Enter a hex colour such as #3b82f6.');
    return {
      r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16),
      a: s.length === 8 ? parseInt(s.slice(6, 8), 16) / 255 : (alphaDefault == null ? 1 : alphaDefault)
    };
  }
  function toHex(c) {
    const h = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return '#' + h(c.r) + h(c.g) + h(c.b);
  }
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const mix = (a, b, w) => ({ r: a.r + (b.r - a.r) * w, g: a.g + (b.g - a.g) * w, b: a.b + (b.b - a.b) * w, a: (a.a == null ? 1 : a.a) + ((b.a == null ? 1 : b.a) - (a.a == null ? 1 : a.a)) * w });
  function rgbToHsl(c) {
    const r = c.r / 255, g = c.g / 255, b = c.b / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h, s: s * 100, l: l * 100 };
  }
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360; s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255, a: 1 };
  }
  function luminance(c) {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function contrast(a, b) {
    const l1 = luminance(a), l2 = luminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  const swatchRow = items => '<div class="out" style="display:flex;flex-wrap:wrap;gap:8px;padding:12px">' +
    items.map(it => '<div style="flex:1 1 90px;min-width:78px"><div style="height:56px;border-radius:8px;border:1px solid rgba(0,0,0,.12);background:' + esc(it.color) + '"></div><code style="display:block;margin-top:4px;font-size:12px">' + esc(it.label) + '</code></div>').join('') + '</div>';
  const outCode = (out, text, extra) => { out.innerHTML = code(text) + (extra || ''); if (text) copyBtn(out, text); };
  const cssPreview = (css, inner) => '<div class="out" style="padding:16px"><style>' + css + '</style>' + (inner || '<div class="dsgn-preview">Preview</div>') + '</div>';

  const NAMED = {
    black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00', cyan: '#00ffff', magenta: '#ff00ff',
    gray: '#808080', silver: '#c0c0c0', maroon: '#800000', olive: '#808000', lime: '#00ff00', aqua: '#00ffff', teal: '#008080', navy: '#000080',
    fuchsia: '#ff00ff', purple: '#800080', orange: '#ffa500', pink: '#ffc0cb', brown: '#a52a2a', gold: '#ffd700', indigo: '#4b0082', violet: '#ee82ee',
    coral: '#ff7f50', crimson: '#dc143c', tomato: '#ff6347', salmon: '#fa8072', khaki: '#f0e68c', turquoise: '#40e0d0', skyblue: '#87ceeb',
    steelblue: '#4682b4', royalblue: '#4169e1', seagreen: '#2e8b57', forestgreen: '#228b22', orchid: '#da70d6', plum: '#dda0dd', tan: '#d2b48c',
    chocolate: '#d2691e', firebrick: '#b22222', midnightblue: '#191970', slategray: '#708090', lightgray: '#d3d3d3', darkgray: '#a9a9a9',
    beige: '#f5f5dc', ivory: '#fffff0', lavender: '#e6e6fa', mintcream: '#f5fffa', peachpuff: '#ffdab9', rebeccapurple: '#663399'
  };
  const namedList = Object.entries(NAMED).map(([name, hx]) => ({ name, hex: hx, rgb: parseHex(hx) }));

  add('color-shades', 'Colour Shades Generator', 'Create a 50–900 scale of tints and shades from any hex colour.', {
    fields: [COLOR('#3b82f6', 'color', 'Base colour')],
    run(v, out) {
      try {
        const base = parseHex(v.color), names = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'];
        const list = names.map((n, i) => {
          const t = (i - 4) / 5;
          const c = t < 0 ? mix(base, { r: 255, g: 255, b: 255 }, -t * 0.92) : mix(base, { r: 0, g: 0, b: 0 }, t * 0.78);
          return { label: n + ' · ' + toHex(c), color: toHex(c) };
        });
        outCode(out, list.map(x => x.label.split(' · ')[0] + ': ' + x.color).join('\n'), swatchRow(list));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('color-complementary', 'Complementary Colour Finder', 'Find the complement, split-complementary and inverted partners of a colour.', {
    fields: [COLOR('#3b82f6', 'color', 'Base colour')],
    run(v, out) {
      try {
        const base = parseHex(v.color), hsl = rgbToHsl(base);
        const mk = (dh, dl) => hslToRgb(hsl.h + dh, hsl.s, clamp(hsl.l + (dl || 0), 0, 100));
        const items = [
          { label: 'Base ' + toHex(base), color: toHex(base) },
          { label: 'Complement ' + toHex(mk(180)), color: toHex(mk(180)) },
          { label: 'Split A ' + toHex(mk(150)), color: toHex(mk(150)) },
          { label: 'Split B ' + toHex(mk(210)), color: toHex(mk(210)) }
        ];
        outCode(out, items.map(x => x.label).join('\n'), swatchRow(items));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('color-analogous', 'Analogous Colour Palette', 'Build an analogous palette from neighbouring hues on the colour wheel.', {
    fields: [COLOR('#3b82f6', 'color', 'Base colour'), NUMF(30, 'step', 'Hue step (degrees)', { min: 5, max: 60 })],
    run(v, out) {
      try {
        const base = parseHex(v.color), hsl = rgbToHsl(base), step = clamp(+v.step || 30, 5, 60);
        const items = [-2, -1, 0, 1, 2].map(k => {
          const c = hslToRgb(hsl.h + k * step, hsl.s, clamp(hsl.l + (k === 0 ? 0 : 6), 5, 95));
          return { label: (k > 0 ? '+' : '') + (k * step) + '° ' + toHex(c), color: toHex(c) };
        });
        outCode(out, items.map(x => x.label).join('\n'), swatchRow(items));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('color-triadic', 'Triadic Palette Generator', 'Get three evenly spaced colours from a base hue.', {
    fields: [COLOR('#3b82f6', 'color', 'Base colour')],
    run(v, out) {
      try {
        const base = parseHex(v.color), hsl = rgbToHsl(base);
        const items = [0, 120, 240].map(d => { const c = hslToRgb(hsl.h + d, hsl.s, hsl.l); return { label: '+' + d + '° ' + toHex(c), color: toHex(c) }; });
        outCode(out, items.map(x => x.label).join('\n'), swatchRow(items));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('color-tetradic', 'Tetradic Palette Generator', 'Create a four-colour rectangle or square harmony scheme.', {
    fields: [COLOR('#3b82f6', 'color', 'Base colour'), SEL('square', 'mode', 'Scheme', [['square', 'Square (90° steps)'], ['rectangle', 'Rectangle (30/180/210°)']])],
    run(v, out) {
      try {
        const base = parseHex(v.color), hsl = rgbToHsl(base);
        const steps = v.mode === 'rectangle' ? [0, 30, 180, 210] : [0, 90, 180, 270];
        const items = steps.map(d => { const c = hslToRgb(hsl.h + d, hsl.s, hsl.l); return { label: '+' + d + '° ' + toHex(c), color: toHex(c) }; });
        outCode(out, items.map(x => x.label).join('\n'), swatchRow(items));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('color-mixer', 'Colour Mixer', 'Blend two colours by weight and generate steps between them.', {
    fields: [COLOR('#3b82f6', 'a', 'First colour'), COLOR('#ec4899', 'b', 'Second colour'), NUMF(50, 'weight', 'Second colour weight (%)', { min: 0, max: 100 }), NUMF(5, 'steps', 'Gradient steps', { min: 2, max: 12 })],
    run(v, out) {
      try {
        const a = parseHex(v.a), b = parseHex(v.b), w = clamp(+v.weight || 0, 0, 100) / 100, n = clamp(Math.floor(+v.steps || 5), 2, 12);
        const blended = mix(a, b, w), blendedHex = toHex(blended);
        const items = []; for (let i = 0; i < n; i++) { const c = toHex(mix(a, b, i / (n - 1))); items.push({ label: c, color: c }); }
        outCode(out, 'Blended: ' + blendedHex + '\n' + items.map(x => x.color).join(' → '), swatchRow(items));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('color-contrast-checker', 'Colour Contrast Checker', 'Check WCAG contrast ratio and AA/AAA pass status for text and background colours.', {
    fields: [COLOR('#1d4ed8', 'fg', 'Text colour'), COLOR('#ffffff', 'bg', 'Background colour')],
    run(v, out) {
      try {
        const fg = parseHex(v.fg), bg = parseHex(v.bg), ratio = contrast(fg, bg);
        const level = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA large text only' : 'Fails WCAG AA';
        const rows = [
          ['Text colour', toHex(fg)], ['Background', toHex(bg)], ['Contrast ratio', ratio.toFixed(2) + ':1'],
          ['Normal text (4.5:1)', ratio >= 4.5 ? 'Pass AA' : 'Fail'], ['Large text (3:1)', ratio >= 3 ? 'Pass AA' : 'Fail'],
          ['Enhanced (7:1)', ratio >= 7 ? 'Pass AAA' : 'Fail'], ['Overall', level]
        ];
        out.innerHTML = '<div class="out" style="padding:18px;border-radius:10px;background:' + toHex(bg) + ';color:' + toHex(fg) + ';font-size:20px;font-weight:600">Sample text on background</div>' + NT.kv(rows);
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('color-inverter', 'Colour Inverter', 'Invert a hex colour (negative) and show its RGB values.', {
    fields: [COLOR('#3b82f6', 'color', 'Colour')],
    run(v, out) {
      try {
        const c = parseHex(v.color), inv = { r: 255 - c.r, g: 255 - c.g, b: 255 - c.b };
        outCode(out, toHex(inv), swatchRow([{ label: toHex(c), color: toHex(c) }, { label: toHex(inv), color: toHex(inv) }]) + NT.kv([['Original', toHex(c)], ['Inverted', toHex(inv)], ['RGB', inv.r + ', ' + inv.g + ', ' + inv.b]]));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('hex-to-rgba', 'HEX to RGBA Converter', 'Convert a hex colour and opacity into an rgba() value.', {
    fields: [COLOR('#3b82f6', 'color', 'Hex colour'), NUMF(0.8, 'alpha', 'Opacity (0–1)', { min: 0, max: 1, step: 0.05 })],
    run(v, out) {
      try {
        const c = parseHex(v.color), a = clamp(+v.alpha, 0, 1);
        const val = 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', ' + Number(a.toFixed(3)) + ')';
        outCode(out, val, swatchRow([{ label: val, color: val }]));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('rgba-to-hex', 'RGBA to HEX Converter', 'Convert rgba() or rgb() values into a hex colour, optionally compositing alpha on white.', {
    fields: [IN('rgba(59, 130, 246, 0.8)', 'rgba', 'RGBA value'), COLOR('#ffffff', 'bg', 'Background for transparency')],
    run(v, out) {
      const m = String(v.rgba || '').trim().match(/^rgba?\(\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*[, ]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i);
      if (!m) { out.innerHTML = err('Enter a value like rgba(59, 130, 246, 0.8).'); return; }
      try {
        let a = m[4] == null ? 1 : (m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
        const c = { r: clamp(+m[1], 0, 255), g: clamp(+m[2], 0, 255), b: clamp(+m[3], 0, 255) }, bg = parseHex(v.bg);
        const flat = mix(bg, c, clamp(a, 0, 1));
        outCode(out, toHex(flat), NT.kv([['RGBA', v.rgba], ['Alpha', Number(clamp(a, 0, 1).toFixed(3))], ['Hex (composited)', toHex(flat)], ['Hex with alpha', toHex(c) + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, '0')]]));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('tailwind-colors', 'Tailwind Palette Generator', 'Generate a Tailwind-style 50–950 colour scale as CSS variables.', {
    fields: [COLOR('#3b82f6', 'color', 'Base colour'), IN('brand', 'name', 'Variable prefix')],
    run(v, out) {
      try {
        const base = parseHex(v.color), hsl = rgbToHsl(base), name = String(v.name || 'brand').replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'brand';
        const keys = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
        const lines = keys.map((k, i) => {
          const l = 97 - i * (i < 8 ? 7.5 : 8), s = clamp(hsl.s * (i < 2 ? 0.7 : 1), 0, 100);
          const c = i === 5 ? base : hslToRgb(hsl.h, s, l);
          return '  --' + name + '-' + k + ': ' + toHex(c) + ';';
        });
        const css = ':root {\n' + lines.join('\n') + '\n}';
        const items = keys.map((k, i) => ({ label: k + ' ' + lines[i].split(': ')[1].replace(';', ''), color: lines[i].split(': ')[1].replace(';', '').trim() }));
        outCode(out, css, swatchRow(items));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('random-palette-generator', 'Random Palette Generator', 'Generate a deterministic harmonious palette from a seed phrase.', {
    fields: [IN('noerror', 'seed', 'Seed phrase'), SEL('pastel', 'style', 'Style', [['pastel', 'Pastel'], ['vibrant', 'Vibrant'], ['earthy', 'Earthy'], ['monochrome', 'Monochrome']]), NUMF(5, 'count', 'Colours', { min: 3, max: 8 })],
    run(v, out) {
      let seed = 2166136261; for (const ch of String(v.seed || 'seed')) { seed ^= ch.charCodeAt(0); seed = Math.imul(seed, 16777619); }
      const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      const n = clamp(Math.floor(+v.count || 5), 3, 8), baseH = rnd() * 360;
      const items = [];
      for (let i = 0; i < n; i++) {
        let h, s, l;
        if (v.style === 'monochrome') { h = baseH; s = 25 + rnd() * 30; l = 20 + i * (60 / Math.max(1, n - 1)); }
        else if (v.style === 'pastel') { h = baseH + i * (360 / n) + rnd() * 18; s = 55 + rnd() * 20; l = 76 + rnd() * 10; }
        else if (v.style === 'earthy') { h = (baseH % 60) + [25, 80, 120, 35, 15][i % 5] + rnd() * 12; s = 28 + rnd() * 25; l = 38 + rnd() * 28; }
        else { h = baseH + i * (360 / n) * 0.85 + rnd() * 20; s = 72 + rnd() * 20; l = 46 + rnd() * 14; }
        const hx = toHex(hslToRgb(h, s, l)); items.push({ label: hx, color: hx });
      }
      outCode(out, items.map(x => x.color).join(', '), swatchRow(items));
    }
  });
  add('color-name-finder', 'Closest Colour Name', 'Find the nearest CSS named colour to any hex value.', {
    fields: [COLOR('#3b82f6', 'color', 'Colour')],
    run(v, out) {
      try {
        const c = parseHex(v.color);
        const sorted = namedList.map(n => { const d = Math.pow(n.rgb.r - c.r, 2) + Math.pow(n.rgb.g - c.g, 2) + Math.pow(n.rgb.b - c.b, 2); return { n, d }; }).sort((a, b) => a.d - b.d);
        const top = sorted.slice(0, 5);
        out.innerHTML = NT.kv([['Input', toHex(c) + ' (' + c.r + ', ' + c.g + ', ' + c.b + ')'], ['Closest name', top[0].n.name], ['Closest hex', top[0].n.hex]]) + swatchRow(top.map(x => ({ label: x.n.name + ' ' + x.n.hex, color: x.n.hex })));
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });

  add('css-gradient-generator', 'CSS Gradient Generator', 'Build linear, radial or conic CSS gradients with a live preview.', {
    fields: [SEL('linear', 'type', 'Gradient type', [['linear', 'Linear'], ['radial', 'Radial'], ['conic', 'Conic']]), NUMF(135, 'angle', 'Angle (linear/conic)', { min: 0, max: 360 }), COLOR('#3b82f6', 'c1', 'Start colour'), COLOR('#ec4899', 'c2', 'End colour'), NUMF(50, 'stop', 'Mid-stop position (%)', { min: 0, max: 100 }), CHK(true, 'mid', 'Include a middle stop')],
    run(v, out) {
      try {
        const a = toHex(parseHex(v.c1)), b = toHex(parseHex(v.c2));
        const stops = v.mid ? a + ' 0%, ' + toHex(mix(parseHex(v.c1), parseHex(v.c2), 0.5)) + ' ' + clamp(+v.stop, 0, 100) + '%, ' + b + ' 100%' : a + ' 0%, ' + b + ' 100%';
        const ang = clamp(+v.angle || 0, 0, 360);
        const value = v.type === 'radial' ? 'radial-gradient(circle at center, ' + stops + ')' : v.type === 'conic' ? 'conic-gradient(from ' + ang + 'deg, ' + stops + ')' : 'linear-gradient(' + ang + 'deg, ' + stops + ')';
        const css = 'background: ' + value + ';';
        const safeVal = value.replace(/</g, '');
        outCode(out, css, '<div class="out" style="height:140px;border-radius:10px;background:' + safeVal + '"></div>');
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('css-pattern-generator', 'CSS Pattern Generator', 'Generate repeating CSS background patterns: stripes, dots, checks and grids.', {
    fields: [SEL('stripes', 'kind', 'Pattern', [['stripes', 'Diagonal stripes'], ['dots', 'Polka dots'], ['checks', 'Checkerboard'], ['grid', 'Graph grid'], ['waves', 'Zigzag']]), COLOR('#3b82f6', 'c1', 'Ink colour'), COLOR('#ffffff', 'c2', 'Background colour'), NUMF(16, 'size', 'Tile size (px)', { min: 4, max: 80 })],
    run(v, out) {
      try {
        const a = toHex(parseHex(v.c1)), b = toHex(parseHex(v.c2)), s = clamp(Math.round(+v.size || 16), 4, 80);
        let img;
        if (v.kind === 'stripes') img = 'repeating-linear-gradient(45deg, ' + a + ' 0 ' + Math.round(s / 2) + 'px, ' + b + ' ' + Math.round(s / 2) + 'px ' + s + 'px)';
        else if (v.kind === 'dots') img = 'radial-gradient(' + a + ' ' + Math.max(1, Math.round(s / 5)) + 'px, transparent ' + Math.max(2, Math.round(s / 5) + 1) + 'px), ' + b;
        else if (v.kind === 'checks') img = 'repeating-conic-gradient(' + a + ' 0% 25%, ' + b + ' 0% 50%)';
        else if (v.kind === 'waves') img = 'repeating-linear-gradient(135deg, ' + a + ' 0 ' + Math.round(s / 3) + 'px, transparent ' + Math.round(s / 3) + 'px ' + Math.round(s * 2 / 3) + 'px), repeating-linear-gradient(45deg, ' + a + ' 0 ' + Math.round(s / 3) + 'px, ' + b + ' ' + Math.round(s / 3) + 'px ' + Math.round(s * 2 / 3) + 'px)';
        else img = 'linear-gradient(' + b + ' 1px, transparent 1px), linear-gradient(90deg, ' + b + ' 1px, transparent 1px), ' + a;
        const size = v.kind === 'dots' ? s + 'px ' + s + 'px' : v.kind === 'checks' || v.kind === 'grid' ? s + 'px ' + s + 'px' : 'auto';
        const css = 'background-color: ' + (v.kind === 'grid' ? b : b) + ';\nbackground-image: ' + img + ';\nbackground-size: ' + size + ';';
        const safe = img.replace(/</g, '');
        outCode(out, css, '<div class="out" style="height:140px;border-radius:10px;border:1px solid rgba(0,0,0,.1);background-color:' + b + ';background-image:' + safe + ';background-size:' + size + '"></div>');
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('box-shadow-generator', 'Box Shadow Generator', 'Design a layered CSS box-shadow with an instant preview.', {
    fields: [NUMF(4, 'x', 'Offset X (px)', { min: -40, max: 40 }), NUMF(4, 'y', 'Offset Y (px)', { min: -40, max: 40 }), NUMF(18, 'blur', 'Blur (px)', { min: 0, max: 80 }), NUMF(0, 'spread', 'Spread (px)', { min: -30, max: 30 }), NUMF(0.25, 'alpha', 'Shadow opacity', { min: 0, max: 1, step: 0.05 }), CHK(false, 'inset', 'Inset shadow')],
    run(v, out) {
      const col = 'rgba(0, 0, 0, ' + clamp(+v.alpha, 0, 1).toFixed(2) + ')';
      const val = (v.inset ? 'inset ' : '') + Math.round(+v.x || 0) + 'px ' + Math.round(+v.y || 0) + 'px ' + Math.max(0, Math.round(+v.blur || 0)) + 'px ' + Math.round(+v.spread || 0) + 'px ' + col;
      outCode(out, 'box-shadow: ' + val + ';', '<div class="out" style="padding:48px 24px"><div style="height:70px;border-radius:12px;background:#ffffff;box-shadow:' + val + '"></div></div>');
    }
  });
  add('text-shadow-generator', 'Text Shadow Generator', 'Create a CSS text-shadow with offset, blur and colour.', {
    fields: [NUMF(2, 'x', 'Offset X (px)', { min: -20, max: 20 }), NUMF(2, 'y', 'Offset Y (px)', { min: -20, max: 20 }), NUMF(4, 'blur', 'Blur (px)', { min: 0, max: 30 }), COLOR('#0f172a', 'color', 'Shadow colour'), NUMF(0.5, 'alpha', 'Opacity', { min: 0, max: 1, step: 0.05 })],
    run(v, out) {
      try {
        const c = parseHex(v.color), col = 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', ' + clamp(+v.alpha, 0, 1).toFixed(2) + ')';
        const val = Math.round(+v.x || 0) + 'px ' + Math.round(+v.y || 0) + 'px ' + Math.max(0, Math.round(+v.blur || 0)) + 'px ' + col;
        outCode(out, 'text-shadow: ' + val + ';', '<div class="out" style="padding:28px;text-align:center;font-size:36px;font-weight:800;color:#0f172a;text-shadow:' + val + '">Shadow preview</div>');
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('border-radius-generator', 'Border Radius Generator', 'Build rounded or elliptical corner radii and copy the CSS.', {
    fields: [NUMF(18, 'tl', 'Top left (px)', { min: 0, max: 200 }), NUMF(18, 'tr', 'Top right (px)', { min: 0, max: 200 }), NUMF(18, 'br', 'Bottom right (px)', { min: 0, max: 200 }), NUMF(18, 'bl', 'Bottom left (px)', { min: 0, max: 200 }), CHK(false, 'elliptical', 'Elliptical corners')],
    run(v, out) {
      const p = k => Math.max(0, Math.round(+v[k] || 0)) + 'px';
      const val = p('tl') + ' ' + p('tr') + ' ' + p('br') + ' ' + p('bl') + (v.elliptical ? ' / ' + Math.round(Math.max(0, +v.br || 0) / 2) + 'px ' + Math.round(Math.max(0, +v.tl || 0) / 2) + 'px' : '');
      outCode(out, 'border-radius: ' + val + ';', '<div class="out" style="padding:28px"><div style="height:110px;background:linear-gradient(135deg,#3b82f6,#8b5cf6);border-radius:' + val + '"></div></div>');
    }
  });
  add('glassmorphism-generator', 'Glassmorphism CSS Generator', 'Generate frosted-glass card CSS with blur, tint and border.', {
    fields: [COLOR('#ffffff', 'tint', 'Glass tint'), NUMF(0.25, 'alpha', 'Tint opacity', { min: 0, max: 1, step: 0.05 }), NUMF(18, 'blur', 'Blur (px)', { min: 0, max: 40 }), NUMF(18, 'radius', 'Corner radius (px)', { min: 0, max: 48 })],
    run(v, out) {
      try {
        const c = parseHex(v.tint), rgba = 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', ' + clamp(+v.alpha, 0, 1).toFixed(2) + ')';
        const blur = Math.max(0, Math.round(+v.blur || 0)), rad = Math.max(0, Math.round(+v.radius || 0));
        const css = '.glass {\n  background: ' + rgba + ';\n  backdrop-filter: blur(' + blur + 'px);\n  -webkit-backdrop-filter: blur(' + blur + 'px);\n  border: 1px solid rgba(255, 255, 255, 0.4);\n  border-radius: ' + rad + 'px;\n  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);\n}';
        const safe = esc(css);
        out.innerHTML = code(css) + '<div class="out" style="padding:28px;border-radius:10px;background:linear-gradient(135deg,#3b82f6,#ec4899,#f59e0b)"><div style="padding:26px;color:#fff;font-weight:700;background:' + rgba + ';backdrop-filter:blur(' + blur + 'px);-webkit-backdrop-filter:blur(' + blur + 'px);border:1px solid rgba(255,255,255,.4);border-radius:' + rad + 'px;box-shadow:0 8px 32px rgba(0,0,0,.18)">Glass card preview</div></div>';
        copyBtn(out, css);
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('neumorphism-generator', 'Neumorphism CSS Generator', 'Create soft extruded or inset UI surfaces with dual shadows.', {
    fields: [COLOR('#e8edf5', 'surface', 'Surface colour'), NUMF(10, 'size', 'Shadow distance (px)', { min: 2, max: 30 }), NUMF(20, 'radius', 'Corner radius (px)', { min: 0, max: 50 }), SEL('raised', 'mode', 'Style', [['raised', 'Raised'], ['inset', 'Pressed / inset']])],
    run(v, out) {
      try {
        const c = parseHex(v.surface), d = clamp(Math.round(+v.size || 10), 2, 30), rad = clamp(Math.round(+v.radius || 20), 0, 50);
        const light = toHex(mix(c, { r: 255, g: 255, b: 255 }, 0.75)), dark = toHex(mix(c, { r: 0, g: 0, b: 0 }, 0.22));
        const sh = v.mode === 'inset' ? 'inset ' + d + 'px ' + d + 'px ' + (d * 2) + 'px ' + dark + ', inset -' + d + 'px -' + d + 'px ' + (d * 2) + 'px ' + light : d + 'px ' + d + 'px ' + (d * 2) + 'px ' + dark + ', -' + d + 'px -' + d + 'px ' + (d * 2) + 'px ' + light;
        const surface = toHex(c);
        const css = '.soft {\n  background: ' + surface + ';\n  border-radius: ' + rad + 'px;\n  box-shadow: ' + sh + ';\n}';
        out.innerHTML = code(css) + '<div class="out" style="padding:30px;background:' + surface + ';border-radius:10px"><div style="height:86px;border-radius:' + rad + 'px;background:' + surface + ';box-shadow:' + sh + ';display:flex;align-items:center;justify-content:center;font-weight:700;color:#475569">Soft UI</div></div>';
        copyBtn(out, css);
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('css-button-generator', 'CSS Button Generator', 'Style a button with padding, radius, colours, shadow and hover states.', {
    fields: [COLOR('#3b82f6', 'bg', 'Background'), COLOR('#ffffff', 'fg', 'Text colour'), NUMF(12, 'radius', 'Radius (px)', { min: 0, max: 40 }), NUMF(12, 'padX', 'Horizontal padding (px)', { min: 4, max: 48 }), NUMF(12, 'padY', 'Vertical padding (px)', { min: 4, max: 32 }), NUMF(15, 'size', 'Font size (px)', { min: 10, max: 28 }), CHK(true, 'shadow', 'Add shadow')],
    run(v, out) {
      try {
        const bg = toHex(parseHex(v.bg)), fg = toHex(parseHex(v.fg)), hover = toHex(mix(parseHex(v.bg), { r: 0, g: 0, b: 0 }, 0.14));
        const rad = Math.max(0, Math.round(+v.radius || 0)), px = Math.max(4, Math.round(+v.padX || 12)), py = Math.max(4, Math.round(+v.padY || 12)), fs = Math.max(10, Math.round(+v.size || 15));
        const shadow = v.shadow ? '0 6px 16px ' + toHex(mix(parseHex(v.bg), { r: 0, g: 0, b: 0 }, 0.2)) + '66' : 'none';
        const css = '.btn {\n  display: inline-block;\n  padding: ' + py + 'px ' + px + 'px;\n  font: 600 ' + fs + 'px/1.2 system-ui, sans-serif;\n  color: ' + fg + ';\n  background: ' + bg + ';\n  border: none;\n  border-radius: ' + rad + 'px;\n  box-shadow: ' + shadow + ';\n  cursor: pointer;\n  transition: background .15s ease, transform .15s ease;\n}\n.btn:hover { background: ' + hover + '; transform: translateY(-1px); }\n.btn:active { transform: translateY(0); }';
        out.innerHTML = code(css) + '<div class="out" style="padding:24px;text-align:center"><button type="button" style="padding:' + py + 'px ' + px + 'px;font:600 ' + fs + 'px/1.2 system-ui,sans-serif;color:' + fg + ';background:' + bg + ';border:none;border-radius:' + rad + 'px;box-shadow:' + shadow + ';cursor:pointer">Button preview</button></div>';
        copyBtn(out, css);
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('css-filter-generator', 'CSS Filter Generator', 'Combine brightness, contrast, saturation, blur and hue-rotate into a filter rule.', {
    fields: [NUMF(100, 'brightness', 'Brightness (%)', { min: 0, max: 200 }), NUMF(100, 'contrast', 'Contrast (%)', { min: 0, max: 200 }), NUMF(110, 'saturate', 'Saturate (%)', { min: 0, max: 300 }), NUMF(0, 'blur', 'Blur (px)', { min: 0, max: 10, step: 0.5 }), NUMF(0, 'hue', 'Hue rotate (deg)', { min: 0, max: 360 }), NUMF(0, 'gray', 'Grayscale (%)', { min: 0, max: 100 })],
    run(v, out) {
      const parts = ['brightness(' + clamp(+v.brightness || 0, 0, 200) + '%)', 'contrast(' + clamp(+v.contrast || 0, 0, 200) + '%)', 'saturate(' + clamp(+v.saturate || 0, 0, 300) + '%)'];
      if (+v.blur > 0) parts.push('blur(' + clamp(+v.blur, 0, 10) + 'px)');
      if (+v.hue) parts.push('hue-rotate(' + clamp(+v.hue, 0, 360) + 'deg)');
      if (+v.gray) parts.push('grayscale(' + clamp(+v.gray, 0, 100) + '%)');
      const val = parts.join(' ');
      outCode(out, 'filter: ' + val + ';', '<div class="out" style="padding:20px;display:flex;gap:16px;flex-wrap:wrap"><div style="width:120px;height:80px;border-radius:8px;background:linear-gradient(135deg,#3b82f6,#ec4899,#f59e0b)"></div><div style="width:120px;height:80px;border-radius:8px;background:linear-gradient(135deg,#3b82f6,#ec4899,#f59e0b);filter:' + val + '"></div></div>');
    }
  });
  add('css-animation-generator', 'CSS Animation Generator', 'Generate ready-to-use @keyframes and animation CSS presets.', {
    fields: [SEL('fadeIn', 'preset', 'Animation', [['fadeIn', 'Fade in'], ['slideUp', 'Slide up'], ['pulse', 'Pulse'], ['spin', 'Spin'], ['bounce', 'Bounce'], ['shake', 'Shake']]), NUMF(0.8, 'duration', 'Duration (seconds)', { min: 0.1, max: 10, step: 0.1 }), SEL('ease', 'easing', 'Timing function', ['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out']), CHK(false, 'infinite', 'Repeat infinitely')],
    run(v, out) {
      const frames = {
        fadeIn: '@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }',
        slideUp: '@keyframes slide-up { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }',
        pulse: '@keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.08); } }',
        spin: '@keyframes spin { to { transform: rotate(360deg); } }',
        bounce: '@keyframes bounce { 0%, 100% { transform: translateY(0); } 40% { transform: translateY(-18px); } 60% { transform: translateY(-9px); } }',
        shake: '@keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }'
      };
      const kf = frames[v.preset] || frames.fadeIn, name = kf.match(/@keyframes ([\w-]+)/)[1];
      const dur = clamp(+v.duration || 0.8, 0.1, 10), ease = ['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out'].includes(v.easing) ? v.easing : 'ease';
      const css = kf + '\n\n.animated {\n  animation: ' + name + ' ' + dur + 's ' + ease + ' ' + (v.infinite ? 'infinite' : '1') + ' both;\n}';
      out.innerHTML = code(css) + '<div class="out" style="padding:28px;text-align:center"><style>' + kf + '</style><div style="display:inline-block;padding:14px 24px;border-radius:10px;background:#3b82f6;color:#fff;font-weight:700;animation:' + name + ' ' + dur + 's ' + ease + ' ' + (v.infinite ? 'infinite' : '1') + ' both">Animated</div></div>';
      copyBtn(out, css);
    }
  });
})();

/* Sizing calculators, CSS layout helpers and SVG generators. */
(function () {
  const add = TK.reg('Design');
  const code = TK.code, err = TK.err, copyBtn = TK.copyBtn;
  const IN = (value, key, label, type) => ({ key: key || 'text', label: label || 'Value', type: type || 'text', value: value == null ? '' : String(value) });
  const NUMF = (value, key, label, extra) => Object.assign({ key: key || 'value', label: label || 'Value', type: 'number', value: value == null ? 1 : value, step: 1 }, extra || {});
  const SEL = (value, key, label, options) => ({ key: key || 'mode', label: label || 'Mode', type: 'select', value: value, options: options.map(o => Array.isArray(o) ? o : [o, o]) });
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 6, value: value == null ? '' : value });
  const COLOR = (value, key, label) => ({ key: key || 'color', label: label || 'Colour', type: 'color', value: value || '#3b82f6' });
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const r2 = x => Number(Number(x).toFixed(2));
  const svgPreview = svg => '<div class="out" style="padding:14px;background:#f8fafc;text-align:center"><img alt="SVG preview" style="max-width:100%;height:auto" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '"></div>';
  const outCode = (out, text, extra) => { out.innerHTML = code(text) + (extra || ''); copyBtn(out, text); };
  const safeColor = (v, fallback) => /^#[0-9a-f]{3,8}$/i.test(String(v || '').trim()) ? String(v).trim() : (fallback || '#3b82f6');

  add('px-to-rem-converter', 'PX to REM Converter', 'Convert CSS pixel values to rem units using a root font size.', {
    fields: [NUMF(24, 'px', 'Pixels (px)', { min: 0, max: 10000, step: 0.5 }), NUMF(16, 'base', 'Root font size (px)', { min: 1, max: 64 })],
    run(v, out) {
      const px = Math.max(0, +v.px || 0), base = Math.max(1, +v.base || 16);
      outCode(out, r2(px / base) + 'rem', NT.kv([['Pixels', px + 'px'], ['Root size', base + 'px'], ['REM', r2(px / base) + 'rem'], ['Formula', px + ' ÷ ' + base]]));
    }
  });
  add('rem-to-px-converter', 'REM to PX Converter', 'Convert rem values to pixels using a root font size.', {
    fields: [NUMF(1.5, 'rem', 'REM value', { min: 0, max: 1000, step: 0.05 }), NUMF(16, 'base', 'Root font size (px)', { min: 1, max: 64 })],
    run(v, out) {
      const rem = Math.max(0, +v.rem || 0), base = Math.max(1, +v.base || 16);
      outCode(out, r2(rem * base) + 'px', NT.kv([['REM', rem + 'rem'], ['Root size', base + 'px'], ['Pixels', r2(rem * base) + 'px'], ['Formula', rem + ' × ' + base]]));
    }
  });
  add('modular-scale-generator', 'Modular Type Scale Generator', 'Create a typographic scale from a base size and ratio.', {
    fields: [NUMF(16, 'base', 'Base size (px)', { min: 8, max: 48 }), SEL('1.25', 'ratio', 'Scale ratio', [['1.125', 'Major second (1.125)'], ['1.2', 'Minor third (1.2)'], ['1.25', 'Major third (1.25)'], ['1.333', 'Perfect fourth (1.333)'], ['1.414', 'Augmented fourth (1.414)'], ['1.5', 'Perfect fifth (1.5)'], ['1.618', 'Golden ratio (1.618)']]), NUMF(3, 'down', 'Steps down', { min: 0, max: 5 }), NUMF(6, 'up', 'Steps up', { min: 0, max: 10 })],
    run(v, out) {
      const base = clamp(+v.base || 16, 8, 48), ratio = parseFloat(v.ratio) || 1.25;
      const down = clamp(Math.floor(+v.down || 0), 0, 5), up = clamp(Math.floor(+v.up || 0), 0, 10), rows = [];
      for (let i = -down; i <= up; i++) { const size = base * Math.pow(ratio, i); rows.push([(i > 0 ? '+' : '') + i, r2(size) + 'px', r2(size / 16) + 'rem']); }
      out.innerHTML = TK.table(['Step', 'Size', 'REM (16px)'], rows);
    }
  });
  add('aspect-ratio-calculator', 'Aspect Ratio Calculator', 'Solve width or height from a ratio such as 16:9 and preview the box.', {
    fields: [IN('16:9', 'ratio', 'Aspect ratio (W:H)'), NUMF(1280, 'width', 'Known width (px)', { min: 1, max: 10000 }), NUMF(720, 'height', 'Known height (px)', { min: 1, max: 10000 })],
    run(v, out) {
      const m = String(v.ratio || '').match(/^\s*([\d.]+)\s*[:x/]\s*([\d.]+)\s*$/i);
      if (!m || +m[1] <= 0 || +m[2] <= 0) { out.innerHTML = err('Use a ratio like 16:9 or 4:3.'); return; }
      const rw = +m[1], rh = +m[2], w = Math.max(1, +v.width || 1), h = Math.max(1, +v.height || 1);
      const hFromW = w * rh / rw, wFromH = h * rw / rh, decimal = rw / rh;
      out.innerHTML = NT.kv([['Ratio', rw + ':' + rh + ' (' + r2(decimal) + ')'], ['Height for ' + w + 'px width', r2(hFromW) + 'px'], ['Width for ' + h + 'px height', r2(wFromH) + 'px'], ['CSS property', 'aspect-ratio: ' + rw + ' / ' + rh + ';']]) +
        '<div class="out" style="padding:16px"><div style="width:' + Math.min(280, w) + 'px;max-width:100%;aspect-ratio:' + rw + ' / ' + rh + ';background:linear-gradient(135deg,#3b82f6,#8b5cf6);border-radius:8px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700">' + rw + ':' + rh + '</div></div>';
    }
  });
  add('golden-ratio-calculator', 'Golden Ratio Calculator', 'Split a length into golden-ratio segments or extend it by phi.', {
    fields: [NUMF(1000, 'value', 'Total length', { min: 0, max: 100000 })],
    run(v, out) {
      const n = Math.max(0, +v.value || 0), phi = (1 + Math.sqrt(5)) / 2;
      const a = n / phi, b = n - a;
      out.innerHTML = TK.table(['Segment', 'Value', 'Share'], [['Longer segment (a)', r2(a), '61.8%'], ['Shorter segment (b)', r2(b), '38.2%'], ['Total', r2(n), '100%'], ['Extended (× φ)', r2(n * phi), '—']]);
    }
  });
  add('layout-grid-calculator', 'Layout Grid Calculator', 'Work out column width, content width and gutters for a responsive grid.', {
    fields: [NUMF(1200, 'container', 'Container width (px)', { min: 100, max: 4000 }), NUMF(12, 'columns', 'Columns', { min: 1, max: 24 }), NUMF(24, 'gutter', 'Gutter (px)', { min: 0, max: 100 }), NUMF(24, 'margin', 'Outer margin (px)', { min: 0, max: 200 })],
    run(v, out) {
      const cw = Math.max(100, +v.container || 0), cols = clamp(Math.floor(+v.columns || 1), 1, 24), gut = Math.max(0, +v.gutter || 0), mar = Math.max(0, +v.margin || 0);
      const inner = cw - mar * 2, totalGut = gut * (cols - 1), colW = (inner - totalGut) / cols;
      out.innerHTML = TK.table(['Measure', 'Value'], [['Container', r2(cw) + 'px'], ['Content width', r2(inner) + 'px'], ['Column width', r2(colW) + 'px'], ['Gutters', cols + ' columns, ' + r2(totalGut) + 'px total'], ['CSS', 'grid-template-columns: repeat(' + cols + ', 1fr); gap: ' + gut + 'px;']]);
    }
  });
  add('spacing-scale-generator', 'Spacing Scale Generator', 'Generate a consistent spacing scale in pixels and rem.', {
    fields: [NUMF(4, 'base', 'Base unit (px)', { min: 1, max: 16 }), SEL('2', 'factor', 'Growth', [['1.5', '×1.5'], ['2', '×2'], ['1.25', '×1.25']]), NUMF(7, 'steps', 'Steps', { min: 3, max: 12 }), IN('space', 'prefix', 'CSS variable prefix')],
    run(v, out) {
      const base = clamp(+v.base || 4, 1, 16), factor = parseFloat(v.factor) || 2, steps = clamp(Math.floor(+v.steps || 7), 3, 12);
      const name = String(v.prefix || 'space').replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'space', rows = [];
      for (let i = 0; i < steps; i++) { const px = base * Math.pow(factor, i); rows.push([i, r2(px) + 'px', r2(px / 16) + 'rem', '--' + name + '-' + i]); }
      out.innerHTML = TK.table(['Step', 'Pixels', 'REM', 'Variable'], rows);
    }
  });
  add('line-height-calculator', 'Line Height Calculator', 'Find the unitless line-height or pixel line-height for readable body text.', {
    fields: [NUMF(16, 'size', 'Font size (px)', { min: 8, max: 96 }), NUMF(1.5, 'ratio', 'Line height ratio', { min: 1, max: 3, step: 0.05 })],
    run(v, out) {
      const size = Math.max(8, +v.size || 16), ratio = clamp(+v.ratio || 1.5, 1, 3), px = size * ratio;
      outCode(out, 'font-size: ' + r2(size) + 'px;\nline-height: ' + r2(ratio) + ';', NT.kv([['Font size', r2(size) + 'px'], ['Ratio', r2(ratio)], ['Line height', r2(px) + 'px'], ['CSS', 'line-height: ' + r2(ratio) + ';']]));
    }
  });
  add('fluid-type-calculator', 'Fluid Typography Calculator', 'Generate a clamp() font-size that scales smoothly between two viewports.', {
    fields: [NUMF(16, 'minSize', 'Min font size (px)', { min: 8, max: 72 }), NUMF(28, 'maxSize', 'Max font size (px)', { min: 8, max: 144 }), NUMF(360, 'minVw', 'Min viewport (px)', { min: 200, max: 2000 }), NUMF(1200, 'maxVw', 'Max viewport (px)', { min: 200, max: 3000 })],
    run(v, out) {
      let mn = Math.max(8, +v.minSize || 16), mx = Math.max(8, +v.maxSize || 28), vmin = Math.max(200, +v.minVw || 360), vmax = Math.max(200, +v.maxVw || 1200);
      if (vmin >= vmax) { out.innerHTML = err('Max viewport must be larger than min viewport.'); return; }
      const slope = (mx - mn) / (vmax - vmin), intercept = mn - slope * vmin;
      const vwPart = slope * 100, clampCss = 'font-size: clamp(' + r2(mn) + 'px, ' + r2(intercept) + 'px + ' + r2(vwPart) + 'vw, ' + r2(mx) + 'px);';
      outCode(out, clampCss, NT.kv([['Min size', r2(mn) + 'px'], ['Max size', r2(mx) + 'px'], ['Viewport range', vmin + 'px → ' + vmax + 'px'], ['Slope', r2(vwPart) + 'vw'], ['Midpoint example', r2(intercept + slope * (vmin + vmax) / 2) + 'px']]));
    }
  });
  add('css-grid-generator', 'CSS Grid Generator', 'Write CSS grid layout rules from column, row and gap settings.', {
    fields: [NUMF(3, 'columns', 'Columns', { min: 1, max: 12 }), NUMF(2, 'rows', 'Rows', { min: 1, max: 12 }), NUMF(16, 'gap', 'Gap (px)', { min: 0, max: 80 }), SEL('1fr', 'track', 'Column sizing', [['1fr', 'Equal (1fr)'], ['auto', 'Auto'], ['minmax(0, 1fr)', 'minmax(0, 1fr)']]), SEL('stretch', 'align', 'Align items', ['stretch', 'start', 'center', 'end'])],
    run(v, out) {
      const cols = clamp(Math.floor(+v.columns || 1), 1, 12), rows = clamp(Math.floor(+v.rows || 1), 1, 12), gap = Math.max(0, +v.gap || 0);
      const css = '.grid {\n  display: grid;\n  grid-template-columns: repeat(' + cols + ', ' + v.track + ');\n  grid-template-rows: repeat(' + rows + ', minmax(60px, auto));\n  gap: ' + gap + 'px;\n  align-items: ' + v.align + ';\n}';
      outCode(out, css);
    }
  });
  add('css-flexbox-generator', 'CSS Flexbox Generator', 'Create flex container CSS with direction, alignment, wrap and gap.', {
    fields: [SEL('row', 'direction', 'Direction', ['row', 'row-reverse', 'column', 'column-reverse']), SEL('space-between', 'justify', 'Justify content', ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly']), SEL('center', 'align', 'Align items', ['stretch', 'flex-start', 'center', 'flex-end', 'baseline']), SEL('wrap', 'wrap', 'Wrap', ['nowrap', 'wrap', 'wrap-reverse']), NUMF(16, 'gap', 'Gap (px)', { min: 0, max: 80 })],
    run(v, out) {
      const gap = Math.max(0, +v.gap || 0);
      const css = '.flex {\n  display: flex;\n  flex-direction: ' + v.direction + ';\n  justify-content: ' + v.justify + ';\n  align-items: ' + v.align + ';\n  flex-wrap: ' + v.wrap + ';\n  gap: ' + gap + 'px;\n}';
      outCode(out, css);
    }
  });

  add('svg-placeholder-generator', 'SVG Placeholder Generator', 'Create a labelled SVG placeholder image with custom size, colours and text.', {
    fields: [NUMF(600, 'width', 'Width', { min: 16, max: 2000 }), NUMF(400, 'height', 'Height', { min: 16, max: 2000 }), COLOR('#e2e8f0', 'bg', 'Background'), COLOR('#475569', 'fg', 'Text colour'), IN('600 × 400', 'label', 'Label')],
    run(v, out) {
      const w = clamp(Math.round(+v.width || 600), 16, 2000), h = clamp(Math.round(+v.height || 400), 16, 2000);
      const bg = safeColor(v.bg, '#e2e8f0'), fg = safeColor(v.fg, '#475569'), label = String(v.label == null ? '' : v.label).replace(/[<>&"]/g, '');
      const fs = Math.max(12, Math.round(Math.min(w, h) / 9));
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><rect width="100%" height="100%" fill="' + bg + '"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="' + fg + '" font-family="system-ui,sans-serif" font-size="' + fs + '" font-weight="600">' + label + '</text></svg>';
      outCode(out, svg, svgPreview(svg));
    }
  });
  add('svg-blob-generator', 'SVG Blob Generator', 'Generate an organic smooth SVG blob from a seed and point count.', {
    fields: [NUMF(300, 'size', 'Canvas size', { min: 60, max: 800 }), NUMF(7, 'points', 'Points', { min: 4, max: 12 }), NUMF(28, 'variance', 'Radius variance (%)', { min: 0, max: 60 }), NUMF(42, 'seed', 'Seed', { min: 0, max: 9999 }), COLOR('#6366f1', 'fill', 'Fill colour')],
    run(v, out) {
      const size = clamp(Math.round(+v.size || 300), 60, 800), n = clamp(Math.floor(+v.points || 7), 4, 12), vary = clamp(+v.variance || 0, 0, 60) / 100;
      let s = (Math.floor(+v.seed || 0) * 9301 + 49297) % 233280;
      const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      const cx = size / 2, cy = size / 2, baseR = size * 0.36, pts = [];
      for (let i = 0; i < n; i++) { const ang = (i / n) * Math.PI * 2, r = baseR * (1 + (rnd() * 2 - 1) * vary); pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]); }
      const f = x => r2(x);
      let d = 'M' + f((pts[0][0] + pts[n - 1][0]) / 2) + ',' + f((pts[0][1] + pts[n - 1][1]) / 2);
      for (let i = 0; i < n; i++) { const p = pts[i], nx = pts[(i + 1) % n]; d += ' Q' + f(p[0]) + ',' + f(p[1]) + ' ' + f((p[0] + nx[0]) / 2) + ',' + f((p[1] + nx[1]) / 2); }
      d += ' Z';
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '"><path d="' + d + '" fill="' + safeColor(v.fill, '#6366f1') + '"/></svg>';
      outCode(out, svg, svgPreview(svg));
    }
  });
  add('svg-wave-generator', 'SVG Wave Generator', 'Create layered wave divider SVGs for website sections.', {
    fields: [NUMF(600, 'width', 'Width', { min: 100, max: 2000 }), NUMF(120, 'height', 'Height', { min: 20, max: 600 }), NUMF(2, 'waves', 'Layers', { min: 1, max: 4 }), NUMF(28, 'amplitude', 'Amplitude', { min: 2, max: 100 }), COLOR('#3b82f6', 'color', 'Wave colour')],
    run(v, out) {
      const w = clamp(Math.round(+v.width || 600), 100, 2000), h = clamp(Math.round(+v.height || 120), 20, 600), n = clamp(Math.floor(+v.waves || 2), 1, 4), amp = clamp(+v.amplitude || 28, 2, 100);
      const col = safeColor(v.color, '#3b82f6'), parts = [];
      for (let i = 0; i < n; i++) {
        const y = h * (0.42 + i * 0.12), peak = Math.min(h - 4, y + amp), trough = Math.max(0, y - amp), op = r2(1 - i * 0.18);
        const d = 'M0 ' + r2(h) + ' L0 ' + r2(y) + ' C' + r2(w * 0.25) + ' ' + r2(trough) + ' ' + r2(w * 0.35) + ' ' + r2(peak) + ' ' + r2(w * 0.5) + ' ' + r2(y) + ' C' + r2(w * 0.65) + ' ' + r2(trough) + ' ' + r2(w * 0.78) + ' ' + r2(peak) + ' ' + r2(w) + ' ' + r2(y) + ' L' + r2(w) + ' ' + r2(h) + ' Z';
        parts.push('<path d="' + d + '" fill="' + col + '" fill-opacity="' + op + '"/>');
      }
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + parts.join('') + '</svg>';
      outCode(out, svg, svgPreview(svg));
    }
  });
  add('svg-grid-generator', 'SVG Grid Pattern Generator', 'Generate a tiled SVG grid pattern useful for charts and backgrounds.', {
    fields: [NUMF(40, 'size', 'Grid spacing', { min: 4, max: 120 }), NUMF(200, 'width', 'Width', { min: 50, max: 1000 }), NUMF(200, 'height', 'Height', { min: 50, max: 1000 }), COLOR('#cbd5e1', 'stroke', 'Line colour')],
    run(v, out) {
      const s = clamp(Math.round(+v.size || 40), 4, 120), w = clamp(Math.round(+v.width || 200), 50, 1000), h = clamp(Math.round(+v.height || 200), 50, 1000), col = safeColor(v.stroke, '#cbd5e1');
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><defs><pattern id="grid" width="' + s + '" height="' + s + '" patternUnits="userSpaceOnUse"><path d="M ' + s + ' 0 L 0 0 0 ' + s + '" fill="none" stroke="' + col + '" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/></svg>';
      outCode(out, svg, svgPreview(svg));
    }
  });
  add('svg-star-generator', 'SVG Star Generator', 'Draw a star rating or decorative SVG star with custom points and colours.', {
    fields: [NUMF(5, 'points', 'Points', { min: 3, max: 16 }), NUMF(100, 'outer', 'Outer radius', { min: 10, max: 400 }), NUMF(45, 'inner', 'Inner radius', { min: 4, max: 200 }), COLOR('#f59e0b', 'fill', 'Fill')],
    run(v, out) {
      const n = clamp(Math.floor(+v.points || 5), 3, 16), ro = clamp(+v.outer || 100, 10, 400), ri = clamp(+v.inner || 45, 4, 200), pad = 4, size = ro * 2 + pad * 2, c = size / 2;
      const pts = [];
      for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, ang = -Math.PI / 2 + i * Math.PI / n; pts.push(r2(c + Math.cos(ang) * r) + ',' + r2(c + Math.sin(ang) * r)); }
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + r2(size) + '" height="' + r2(size) + '" viewBox="0 0 ' + r2(size) + ' ' + r2(size) + '"><polygon points="' + pts.join(' ') + '" fill="' + safeColor(v.fill, '#f59e0b') + '"/></svg>';
      outCode(out, svg, svgPreview(svg));
    }
  });
  add('svg-arrow-generator', 'SVG Arrow Generator', 'Generate a clean line arrow SVG pointing in any direction.', {
    fields: [SEL('right', 'dir', 'Direction', ['right', 'left', 'up', 'down']), NUMF(48, 'size', 'Size', { min: 16, max: 300 }), NUMF(4, 'stroke', 'Stroke width', { min: 1, max: 20 }), COLOR('#0f172a', 'color', 'Stroke colour')],
    run(v, out) {
      const s = clamp(Math.round(+v.size || 48), 16, 300), sw = clamp(+v.stroke || 4, 1, 20), col = safeColor(v.color, '#0f172a');
      const rot = { right: 0, down: 90, left: 180, up: 270 }[v.dir] || 0;
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 48 48"><g transform="rotate(' + rot + ' 24 24)" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"><path d="M8 24 H40"/><path d="M28 12 L40 24 L28 36"/></g></svg>';
      outCode(out, svg, svgPreview(svg));
    }
  });
  add('css-triangle-generator', 'CSS Triangle Generator', 'Generate pure-CSS triangles with border shorthand.', {
    fields: [SEL('up', 'dir', 'Direction', ['up', 'down', 'left', 'right']), NUMF(40, 'size', 'Size (px)', { min: 4, max: 200 }), COLOR('#3b82f6', 'color', 'Colour')],
    run(v, out) {
      const s = clamp(Math.round(+v.size || 40), 4, 200), col = safeColor(v.color, '#3b82f6');
      const side = s + 'px solid transparent';
      let b;
      if (v.dir === 'down') b = 'border-left: ' + side + ';\n  border-right: ' + side + ';\n  border-top: ' + s + 'px solid ' + col + ';';
      else if (v.dir === 'left') b = 'border-top: ' + side + ';\n  border-bottom: ' + side + ';\n  border-right: ' + s + 'px solid ' + col + ';';
      else if (v.dir === 'right') b = 'border-top: ' + side + ';\n  border-bottom: ' + side + ';\n  border-left: ' + s + 'px solid ' + col + ';';
      else b = 'border-left: ' + side + ';\n  border-right: ' + side + ';\n  border-bottom: ' + s + 'px solid ' + col + ';';
      const css = '.triangle {\n  width: 0;\n  height: 0;\n  ' + b + '\n}';
      out.innerHTML = code(css) + '<div class="out" style="padding:24px;text-align:center"><div style="display:inline-block;width:0;height:0;' + b.replace(/\n\s*/g, '') + '"></div></div>';
      copyBtn(out, css);
    }
  });
  add('svg-minifier', 'SVG Minifier', 'Strip comments and redundant whitespace from SVG markup.', {
    fields: [TA('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">\n  <!-- a circle -->\n  <circle cx="50" cy="50" r="40" fill="#3b82f6" />\n</svg>', 'svg', 'SVG code', 8)],
    run(v, out) {
      const input = String(v.svg || '').trim();
      if (!/<svg[\s>]/i.test(input)) { out.innerHTML = err('Paste SVG markup starting with <svg>.'); return; }
      const min = input
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/>\s+</g, '><')
        .replace(/\s{2,}/g, ' ')
        .replace(/\s+\/?>/g, m => m.trim().endsWith('/>') ? '/>' : '>')
        .trim();
      outCode(out, min, NT.kv([['Original', input.length + ' chars'], ['Minified', min.length + ' chars'], ['Saved', input.length ? Math.round((1 - min.length / input.length) * 100) + '%' : '0%']]));
    }
  });
  add('svg-to-data-uri', 'SVG to Data URI', 'Turn SVG markup into a CSS background data URI (URL-encoded or base64).', {
    fields: [TA('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="12" fill="#3b82f6"/></svg>', 'svg', 'SVG code', 6), SEL('encoded', 'mode', 'Encoding', [['encoded', 'URL-encoded'], ['base64', 'Base64']])],
    run(v, out) {
      const input = String(v.svg || '').trim();
      if (!/<svg[\s>]/i.test(input)) { out.innerHTML = err('Paste SVG markup starting with <svg>.'); return; }
      let data;
      if (v.mode === 'base64') {
        const bytes = new TextEncoder().encode(input); let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
        data = 'data:image/svg+xml;base64,' + btoa(bin);
      } else {
        data = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(input).replace(/'/g, '%27');
      }
      outCode(out, 'background-image: url("' + data + '");', '<div class="out" style="padding:16px;background:repeating-conic-gradient(#e2e8f0 0% 25%, #fff 0% 50%) 0 0/16px 16px"><div style="height:72px;background-image:url(&quot;' + data.replace(/"/g, '%22') + '&quot;);background-repeat:no-repeat;background-position:center"></div></div>');
    }
  });
  add('favicon-link-generator', 'Favicon Link Tag Generator', 'Generate HTML link tags for favicons and touch icons at any base path.', {
    fields: [IN('/favicon.ico', 'base', 'Icon folder or file path'), IN('#ffffff', 'theme', 'Theme colour')],
    run(v, out) {
      const base = String(v.base || '/').trim().replace(/\/+$/, '');
      const dir = /\.(ico|png|svg)$/i.test(base) ? base.replace(/\/[^/]+$/, '') || '' : base;
      const p = n => (dir ? dir + '/' + n : n);
      const theme = /^#[0-9a-f]{3,8}$/i.test(String(v.theme || '').trim()) ? String(v.theme).trim() : '#ffffff';
      const html = '<link rel="icon" href="' + p('favicon.ico') + '" sizes="any">\n' +
        '<link rel="icon" type="image/svg+xml" href="' + p('favicon.svg') + '">\n' +
        '<link rel="apple-touch-icon" href="' + p('apple-touch-icon.png') + '">\n' +
        '<link rel="manifest" href="' + p('site.webmanifest') + '">\n' +
        '<meta name="theme-color" content="' + theme + '">';
      outCode(out, html);
    }
  });
  add('css-clip-path-generator', 'CSS Clip-Path Generator', 'Generate polygon or shape clip-path CSS presets with a live preview.', {
    fields: [SEL('triangle', 'shape', 'Shape', [['triangle', 'Triangle'], ['diamond', 'Diamond'], ['pentagon', 'Pentagon'], ['hexagon', 'Hexagon'], ['star', 'Star'], ['arrow', 'Arrow right'], ['circle', 'Circle'], ['ellipse', 'Ellipse']]), COLOR('#8b5cf6', 'color', 'Fill colour')],
    run(v, out) {
      const paths = {
        triangle: 'polygon(50% 0%, 100% 100%, 0% 100%)',
        diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
        pentagon: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)',
        hexagon: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
        star: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
        arrow: 'polygon(0% 20%, 60% 20%, 60% 0%, 100% 50%, 60% 100%, 60% 80%, 0% 80%)',
        circle: 'circle(45% at 50% 50%)',
        ellipse: 'ellipse(45% 35% at 50% 50%)'
      };
      const val = paths[v.shape] || paths.triangle, col = safeColor(v.color, '#8b5cf6');
      const css = '.clipped {\n  background: ' + col + ';\n  clip-path: ' + val + ';\n}';
      outCode(out, css, '<div class="out" style="padding:24px;text-align:center"><div style="display:inline-block;width:150px;height:110px;background:' + col + ';clip-path:' + val + '"></div></div>');
    }
  });
  add('css-toggle-generator', 'CSS Toggle Switch Generator', 'Generate an accessible-looking CSS toggle switch with custom size and colour.', {
    fields: [NUMF(52, 'width', 'Width (px)', { min: 28, max: 120 }), NUMF(28, 'height', 'Height (px)', { min: 16, max: 64 }), COLOR('#3b82f6', 'on', 'On colour'), COLOR('#cbd5e1', 'off', 'Off colour')],
    run(v, out) {
      const w = clamp(Math.round(+v.width || 52), 28, 120), h = clamp(Math.round(+v.height || 28), 16, 64), on = safeColor(v.on, '#3b82f6'), off = safeColor(v.off, '#cbd5e1');
      const knob = Math.max(8, h - 8);
      const css = '.switch {\n  appearance: none;\n  width: ' + w + 'px;\n  height: ' + h + 'px;\n  border-radius: 999px;\n  background: ' + off + ';\n  position: relative;\n  cursor: pointer;\n  transition: background .2s ease;\n}\n.switch::after {\n  content: "";\n  position: absolute;\n  top: 4px;\n  left: 4px;\n  width: ' + knob + 'px;\n  height: ' + knob + 'px;\n  border-radius: 50%;\n  background: #fff;\n  box-shadow: 0 1px 3px rgba(0,0,0,.3);\n  transition: transform .2s ease;\n}\n.switch:checked { background: ' + on + '; }\n.switch:checked::after { transform: translateX(' + (w - knob - 8) + 'px); }';
      out.innerHTML = code(css) + '<div class="out" style="padding:20px;text-align:center"><style>.dsn-switch{appearance:none;width:' + w + 'px;height:' + h + 'px;border-radius:999px;background:' + on + ';position:relative;border:none;cursor:pointer;display:inline-block;vertical-align:middle}.dsn-switch::after{content:"";position:absolute;top:4px;left:4px;width:' + knob + 'px;height:' + knob + 'px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transform:translateX(' + (w - knob - 8) + 'px)}</style><button type="button" class="dsn-switch" aria-label="Toggle switch preview" aria-pressed="true"></button></div>';
      copyBtn(out, css);
    }
  });
})();
