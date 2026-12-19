/* Everyday tools — the 16 ids from data/tools.json. */
(function () {
  const T = NT.TOOL_DEFS;

  T.push({ id: 'age-calculator', live: true, fields: [
      { key: 'dob', label: 'Date of birth', type: 'date' },
      { key: 'on', label: 'Age at date (default today)', type: 'date' }],
    run(v, out) {
      if (!v.dob) { out.innerHTML = ''; return; }
      const dob = new Date(v.dob + 'T00:00'), end = v.on ? new Date(v.on + 'T00:00') : new Date();
      if (dob > end) { out.innerHTML = '<p class="err">Date of birth is after the target date.</p>'; return; }
      let y = end.getFullYear() - dob.getFullYear();
      let m = end.getMonth() - dob.getMonth();
      let d = end.getDate() - dob.getDate();
      if (d < 0) { m--; d += new Date(end.getFullYear(), end.getMonth(), 0).getDate(); }
      if (m < 0) { y--; m += 12; }
      const days = Math.floor((end - dob) / 864e5);
      out.innerHTML = NT.kv([
        ['Age', y + ' years, ' + m + ' months, ' + d + ' days'],
        ['Total days', days.toLocaleString()],
        ['Total weeks', Math.floor(days / 7).toLocaleString()],
        ['Total months', (y * 12 + m).toLocaleString()],
        ['Next birthday in', (() => {
          const nb = new Date(end.getFullYear(), dob.getMonth(), dob.getDate());
          if (nb <= end) nb.setFullYear(nb.getFullYear() + 1);
          return Math.ceil((nb - end) / 864e5) + ' days';
        })()]]);
    }});

  T.push({ id: 'date-difference', live: true, fields: [
      { key: 'a', label: 'From', type: 'date' }, { key: 'b', label: 'To', type: 'date' },
      { key: 'skip', label: 'Skip weekends (working days)', type: 'checkbox' }],
    run(v, out) {
      if (!v.a || !v.b) { out.innerHTML = ''; return; }
      const a = new Date(v.a + 'T00:00'), b = new Date(v.b + 'T00:00');
      const sign = b < a ? -1 : 1;
      let days = Math.round(Math.abs(b - a) / 864e5);
      let work = 0;
      const cur = new Date(Math.min(a, b));
      for (let i = 0; i < days; i++) { const wd = cur.getDay(); if (wd !== 0 && wd !== 6) work++; cur.setDate(cur.getDate() + 1); }
      const shown = v.skip ? work : days;
      out.innerHTML = NT.kv([
        ['Days', days.toLocaleString()],
        ['Working days (Mon–Fri)', work.toLocaleString()],
        ['Weeks', (days / 7).toFixed(2)],
        ['Months (approx)', (days / 30.44).toFixed(2)],
        ['Hours', (days * 24).toLocaleString()]]);
    }});

  T.push({ id: 'add-days', live: true, fields: [
      { key: 'from', label: 'Start date', type: 'date' },
      { key: 'amount', label: 'Amount', type: 'number', value: 30 },
      { key: 'unit', label: 'Unit', type: 'select', options: ['days', 'weeks', 'months', 'years'] },
      { key: 'dir', label: 'Direction', type: 'select', options: [['f', 'Forward'], ['b', 'Backward']] }],
    run(v, out) {
      if (!v.from) { out.innerHTML = ''; return; }
      const d = new Date(v.from + 'T00:00');
      const n = (+v.amount || 0) * (v.dir === 'b' ? -1 : 1);
      if (v.unit === 'days') d.setDate(d.getDate() + n);
      else if (v.unit === 'weeks') d.setDate(d.getDate() + n * 7);
      else if (v.unit === 'months') d.setMonth(d.getMonth() + n);
      else d.setFullYear(d.getFullYear() + n);
      const iso = d.toISOString().slice(0, 10);
      const wd = d.toLocaleDateString(undefined, {weekday: 'long'});
      out.innerHTML = NT.kv([['Result', iso], ['Day', wd], ['ISO', d.toISOString().slice(0, 10)]]);
    }});

  T.push({ id: 'unit-converter', live: true, fields: [
      { key: 'value', label: 'Value', type: 'number', value: 1 },
      { key: 'cat', label: 'Category', type: 'select', options: [['length', 'Length'], ['mass', 'Mass'], ['volume', 'Volume'], ['speed', 'Speed'], ['temp', 'Temperature'], ['data', 'Data']], value: 'length' },
      { key: 'from', label: 'From', type: 'select', options: [] },
      { key: 'to', label: 'To', type: 'select', options: [] },
      { key: 'precision', label: 'Decimal places', type: 'number', value: 4, min: 0, max: 10, step: 1 }],
    run(v, out, form) {
      const UNITS = {
        length: {m: 1, km: 1000, cm: .01, mm: .001, mi: 1609.344, yd: .9144, ft: .3048, in: .0254, nmi: 1852},
        mass: {kg: 1, g: .001, mg: 1e-6, t: 1000, lb: .45359237, oz: .028349523, st: 6.35029318},
        volume: {l: 1, ml: .001, 'm³': 1000, gal: 3.785411784, qt: .946352946, pt: .473176473, cup: .2365882365, 'fl oz': .0295735295625},
        speed: {'m/s': 1, 'km/h': .2777778, mph: .44704, kn: .5144444, 'ft/s': .3048},
        temp: {'°C': 1, '°F': 1, K: 1},
        data: {B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776, bit: .125}};
      const cat = v.cat, UN = UNITS[cat];
      const sel = k => form.querySelector('[data-key=' + k + ']');
      if (sel('from').dataset.cat !== cat) {
        sel('from').dataset.cat = cat; sel('to').dataset.cat = cat;
        for (const s of [sel('from'), sel('to')]) {
          s.innerHTML = Object.keys(UN).map(u => '<option value="' + NT.esc(u) + '">' + NT.esc(u) + '</option>').join('');
        }
        sel('to').selectedIndex = Math.min(1, sel('to').options.length - 1);
      }
      const from = sel('from').value, to = sel('to').value;
      const x = parseFloat(v.value);
      if (!isFinite(x)) { out.innerHTML = ''; return; }
      const p = Math.max(0, Math.min(10, parseInt(v.precision, 10) || 0));
      const fmt = n => n.toLocaleString(undefined, {maximumFractionDigits: p, minimumFractionDigits: 0});
      let r;
      if (cat === 'temp') {
        const c = from === '°C' ? x : from === '°F' ? (x - 32) * 5 / 9 : x - 273.15;
        r = to === '°C' ? c : to === '°F' ? c * 9 / 5 + 32 : c + 273.15;
      } else r = x * UN[from] / UN[to];
      out.innerHTML = NT.kv([[fmt(x) + ' ' + from, fmt(r) + ' ' + to]]) +
        '<div style="margin-top:10px"><button type="button" class="ghost" data-swap>Swap units</button></div>';
      out.querySelector('[data-swap]').addEventListener('click', () => {
        const f = sel('from'), t = sel('to');
        const tmp = f.value;
        f.value = t.value;
        t.value = tmp;
        form.dispatchEvent(new Event('input', {bubbles: true}));
      });
    }});

  T.push({ id: 'time-zone', live: true, fields: [
      { key: 'when', label: 'Moment (local)', type: 'text', placeholder: 'Leave blank for now' },
      { key: 'zones', label: 'Cities (IANA names, comma-separated)', type: 'textarea', rows: 4,
        value: 'America/New_York, Europe/London, Europe/Berlin, Asia/Kolkata, Asia/Tokyo, Australia/Sydney' }],
    run(v, out) {
      const when = v.when ? new Date(v.when) : new Date();
      if (isNaN(when)) { out.innerHTML = '<p class="err">Could not read that date/time.</p>'; return; }
      const zones = (v.zones || '').split(',').map(s => s.trim()).filter(Boolean);
      out.innerHTML = NT.kv([
        ['UTC', when.toUTCString()],
        ...zones.map(z => {
          let t;
          try { t = when.toLocaleString(undefined, {timeZone: z, dateStyle: 'medium', timeStyle: 'short'}); }
          catch { t = 'unknown zone'; }
          return [z, t];
        })]);
    }});

  T.push({ id: 'percentage-calculator', live: true, fields: [
      { key: 'a', label: 'Value A', type: 'number', placeholder: 'e.g. 25' },
      { key: 'b', label: 'Value B', type: 'number', placeholder: 'e.g. 200' }],
    run(v, out) {
      const a = parseFloat(v.a), b = parseFloat(v.b);
      if (!isFinite(a) || !isFinite(b)) { out.innerHTML = ''; return; }
      out.innerHTML = NT.kv([
        [a + '% of ' + b, (a / 100 * b).toLocaleString(undefined, {maximumFractionDigits: 4})],
        [a + ' is what % of ' + b + '?', (a / b * 100).toFixed(2) + '%'],
        ['Change ' + a + ' → ' + b, (b !== 0 ? ((b - a) / Math.abs(a) * 100).toFixed(2) : '∞') + '%'],
        [a + ' increased by ' + b + '%', (a * (1 + b / 100)).toLocaleString(undefined, {maximumFractionDigits: 4})],
        [a + ' decreased by ' + b + '%', (a * (1 - b / 100)).toLocaleString(undefined, {maximumFractionDigits: 4})]]);
    }});

  T.push({ id: 'tip-splitter', live: true, fields: [
      { key: 'bill', label: 'Bill', type: 'number', value: 100, step: '0.01' },
      { key: 'tip', label: 'Tip %', type: 'number', value: 15 },
      { key: 'tax', label: 'Tax already included?', type: 'checkbox', value: true },
      { key: 'people', label: 'People', type: 'number', value: 2, min: 1 }],
    run(v, out) {
      const bill = +v.bill, tip = +v.tip, p = Math.max(1, +v.people || 1);
      if (!isFinite(bill)) { out.innerHTML = ''; return; }
      const tipAmt = bill * tip / 100;
      const total = bill + tipAmt;
      out.innerHTML = NT.kv([
        ['Bill', bill.toLocaleString(undefined, {maximumFractionDigits: 2})],
        ['Tip (' + tip + '%)', tipAmt.toFixed(2)],
        ['Total', total.toFixed(2)],
        ['Per person', (total / p).toFixed(2)]]);
    }});

  T.push({ id: 'loan-calculator', live: true, fields: [
      { key: 'principal', label: 'Loan amount', type: 'number', value: 200000 },
      { key: 'rate', label: 'Annual interest rate %', type: 'number', value: 6, step: '0.01' },
      { key: 'years', label: 'Term (years)', type: 'number', value: 25 }],
    run(v, out) {
      const P = +v.principal, r = +v.rate / 1200, n = (+v.years || 0) * 12;
      if (!P || !n) { out.innerHTML = ''; return; }
      const m = r ? P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : P / n;
      out.innerHTML = NT.kv([
        ['Monthly payment', m.toFixed(2)],
        ['Total paid', (m * n).toFixed(2)],
        ['Total interest', (m * n - P).toFixed(2)],
        ['Interest as % of loan', ((m * n - P) / P * 100).toFixed(1) + '%'],
        ['Payments', n]]);
    }});

  T.push({ id: 'bmi-calculator', live: true, fields: [
      { key: 'w', label: 'Weight (kg)', type: 'number', value: 70, step: '0.1' },
      { key: 'h', label: 'Height (cm)', type: 'number', value: 175, step: '0.1' }],
    run(v, out) {
      const w = +v.w, h = +v.h / 100;
      if (!w || !h) { out.innerHTML = ''; return; }
      const bmi = w / (h * h);
      const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy range' : bmi < 30 ? 'Overweight' : 'Obese';
      const lo = (18.5 * h * h).toFixed(1), hi = (24.9 * h * h).toFixed(1);
      out.innerHTML = NT.kv([
        ['BMI', bmi.toFixed(1)], ['Category', cat],
        ['Healthy weight for this height', lo + '–' + hi + ' kg']]);
    }});

  T.push({ id: 'discount-calculator', live: true, fields: [
      { key: 'price', label: 'Original price', type: 'number', value: 80, step: '0.01' },
      { key: 'd1', label: 'Discount 1 %', type: 'number', value: 20 },
      { key: 'd2', label: 'Extra discount % (stacked)', type: 'number', value: 0 }],
    run(v, out) {
      const p = +v.price, d1 = +v.d1 || 0, d2 = +v.d2 || 0;
      if (!isFinite(p)) { out.innerHTML = ''; return; }
      const after1 = p * (1 - d1 / 100);
      const final = after1 * (1 - d2 / 100);
      out.innerHTML = NT.kv([
        ['After ' + d1 + '% off', after1.toFixed(2)],
        ...(d2 ? [['After extra ' + d2 + '% off', final.toFixed(2)]] : []),
        ['Effective discount', ((1 - final / p) * 100).toFixed(1) + '%'],
        ['You save', (p - final).toFixed(2)],
        ['Final price', final.toFixed(2)]]);
    }});

  T.push({ id: 'base-converter', live: true, fields: [
      { key: 'value', label: 'Value', type: 'text', placeholder: 'e.g. FF or 1010', value: '255' },
      { key: 'base', label: 'Input base', type: 'select', options: [['2', 'Binary (2)'], ['8', 'Octal (8)'], ['10', 'Decimal (10)'], ['16', 'Hex (16)']], value: '10' }],
    run(v, out) {
      const n = parseInt((v.value || '').replace(/\s/g, ''), +v.base);
      if (isNaN(n)) { out.innerHTML = '<p class="err">Not a valid base-' + v.base + ' number.</p>'; return; }
      out.innerHTML = NT.kv([
        ['Binary', n.toString(2)], ['Octal', n.toString(8)],
        ['Decimal', n.toLocaleString('en-US')], ['Hexadecimal', n.toString(16).toUpperCase()],
        ['Base 36', n.toString(36).toUpperCase()]]);
    }});

  T.push({ id: 'roman-numerals', live: true, fields: [
      { key: 'value', label: 'Number or Roman numeral', type: 'text', placeholder: '2026 or MMXXVI' }],
    run(v, out) {
      const val = (v.value || '').trim().toUpperCase();
      if (!val) { out.innerHTML = ''; return; }
      if (/^\d+$/.test(val)) {
        const n = +val;
        if (n < 1 || n > 3999) { out.innerHTML = '<p class="err">Roman numerals cover 1–3999.</p>'; return; }
        const M = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
        let s = '', x = n;
        for (const [v2, r] of M) while (x >= v2) { s += r; x -= v2; }
        out.innerHTML = NT.kv([['Roman numeral', s]]);
      } else {
        const V = {I:1,V:5,X:10,L:50,C:100,D:500,M:1000};
        if (!/^[MDCLXVI]+$/.test(val)) { out.innerHTML = '<p class="err">Not a Roman numeral or number.</p>'; return; }
        let total = 0;
        for (let i = 0; i < val.length; i++) total += V[val[i]] < V[val[i + 1]] ? -V[val[i]] : V[val[i]];
        out.innerHTML = NT.kv([['Number', total.toLocaleString('en-US')]]);
      }
    }});

  T.push({ id: 'vat-calculator', live: true, fields: [
      { key: 'amount', label: 'Amount', type: 'number', value: 100, step: '0.01' },
      { key: 'rate', label: 'Tax rate %', type: 'number', value: 20, step: '0.01' },
      { key: 'mode', label: 'Amount is', type: 'select', options: [['net', 'Excluding tax — add tax'], ['gross', 'Including tax — remove tax']] }],
    run(v, out) {
      const a = +v.amount, r = +v.rate / 100;
      if (!isFinite(a)) { out.innerHTML = ''; return; }
      const net = v.mode === 'net' ? a : a / (1 + r);
      const tax = v.mode === 'net' ? a * r : a - net;
      out.innerHTML = NT.kv([
        ['Net (before tax)', net.toFixed(2)],
        ['Tax at ' + (r * 100) + '%', tax.toFixed(2)],
        ['Gross (total)', (net + tax).toFixed(2)]]);
    }});

  T.push({ id: 'countdown', live: true, fields: [
      { key: 'target', label: 'Target date & time', type: 'text', placeholder: '2027-01-01T00:00', value: new Date(Date.now() + 864e5 * 30).toISOString().slice(0, 16) },
      { key: 'label', label: 'Event name (optional)', type: 'text', placeholder: 'Launch day' }],
    run(v, out, form) {
      const go = () => {
        const t = new Date(form.querySelector('[data-key=target]').value);
        if (isNaN(t)) { out.innerHTML = '<p class="err">Pick a valid date and time.</p>'; return; }
        const ms = t - new Date();
        const past = ms < 0;
        const a = Math.abs(ms);
        const d = Math.floor(a / 864e5), h = Math.floor(a / 36e5) % 24, m = Math.floor(a / 6e4) % 60, s = Math.floor(a / 1e3) % 60;
        out.innerHTML = NT.kv([
          [v.label || (past ? 'Since' : 'Until'), (past ? '−' : '') + d + 'd ' + h + 'h ' + m + 'm ' + s + 's'],
          ['Total days', (a / 864e5).toFixed(1)],
          ['Total hours', (a / 36e5).toFixed(1)]]);
      };
      go(); const iv = setInterval(() => { if (!out.isConnected) { clearInterval(iv); return; } go(); }, 1000);
    }});

  T.push({ id: 'random-number', fields: [
      { key: 'min', label: 'Minimum', type: 'number', value: 1 },
      { key: 'max', label: 'Maximum', type: 'number', value: 100 },
      { key: 'count', label: 'How many', type: 'number', value: 1, min: 1, max: 1000 },
      { key: 'uniq', label: 'No repeats', type: 'checkbox' },
      { key: 'sorted', label: 'Sort results', type: 'checkbox' }],
    run(v, out) {
      const lo = Math.ceil(+v.min), hi = Math.floor(+v.max), n = Math.min(+v.count || 1, 1000);
      if (hi < lo) { out.innerHTML = '<p class="err">Maximum is below minimum.</p>'; return; }
      let res = [];
      if (v.uniq) {
        if (hi - lo + 1 < n) { out.innerHTML = '<p class="err">Range only has ' + (hi - lo + 1) + ' unique values.</p>'; return; }
        const pool = Array.from({length: hi - lo + 1}, (_, i) => lo + i);
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
        res = pool.slice(0, n);
      } else res = Array.from({length: n}, () => lo + Math.floor(Math.random() * (hi - lo + 1)));
      if (v.sorted) res.sort((a, b) => a - b);
      out.innerHTML = '<div class="out"><pre style="font-size:18px">' + res.join(', ') + '</pre></div>';
    }});

  T.push({ id: 'working-days', fields: [
      { key: 'a', label: 'From', type: 'date' }, { key: 'b', label: 'To', type: 'date' },
      { key: 'holidays', label: 'Holidays (YYYY-MM-DD, comma-separated)', type: 'textarea', rows: 3, placeholder: '2027-01-01, 2027-12-25' }],
    run(v, out) {
      if (!v.a || !v.b) { out.innerHTML = ''; return; }
      const a = new Date(v.a + 'T00:00'), b = new Date(v.b + 'T00:00');
      const hol = new Set((v.holidays || '').split(',').map(s => s.trim()).filter(Boolean));
      let work = 0, weekend = 0, holiday = 0;
      const cur = new Date(Math.min(a, b)), end = new Date(Math.max(a, b));
      while (cur < end) {
        const iso = cur.toISOString().slice(0, 10);
        const wd = cur.getDay();
        if (hol.has(iso)) holiday++;
        else if (wd === 0 || wd === 6) weekend++;
        else work++;
        cur.setDate(cur.getDate() + 1);
      }
      out.innerHTML = NT.kv([
        ['Working days', work], ['Weekend days', weekend], ['Holidays skipped', holiday],
        ['Total days', Math.round((end - a) / 864e5)]]);
    }});
})();
