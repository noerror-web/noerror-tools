/* Extra everyday tools: converters, date helpers, math and health calculators. */
(function () {
  const add = TK.reg('Everyday');
  const code = TK.code, err = TK.err;
  const IN = (value, key, label, type) => ({ key: key || 'text', label: label || 'Value', type: type || 'text', value: value == null ? '' : value });
  const NUM = (value, key, label, extra) => Object.assign({ key: key || 'value', label: label || 'Value', type: 'number', value: value == null ? 1 : value, step: 'any' }, extra || {});
  const SEL = (value, key, label, options) => ({ key: key || 'mode', label: label || 'Mode', type: 'select', value: value, options: options.map(o => Array.isArray(o) ? o : [o, o]) });

  function linearTool(id, name, desc, units, from, to, val) {
    add(id, name, desc, {
      fields: [NUM(val == null ? 1 : val), SEL(from, 'from', 'From', units.map(([k, l]) => [k, l])), SEL(to, 'to', 'To', units.map(([k, l]) => [k, l]))],
      run(v, out) {
        const x = parseFloat(v.value); if (!isFinite(x)) { out.innerHTML = err('Enter a number.'); return; }
        const f = Object.fromEntries(units.map(([k, , factor]) => [k, factor])), l = Object.fromEntries(units.map(([k, lab]) => [k, lab]));
        const r = x * f[v.from] / f[v.to];
        out.innerHTML = NT.kv([['Input', TK.num(x, 8) + ' ' + l[v.from]], ['Result', TK.num(r, 8) + ' ' + l[v.to]], ['Conversion', '1 ' + l[v.from] + ' = ' + TK.num(f[v.from] / f[v.to], 8) + ' ' + l[v.to]]]);
      }
    });
  }

  linearTool('length-converter', 'Length Converter', 'Convert between metres, feet, miles and other length units.', [['m', 'Metres (m)', 1], ['km', 'Kilometres (km)', 1000], ['cm', 'Centimetres (cm)', 0.01], ['mm', 'Millimetres (mm)', 0.001], ['um', 'Micrometres (µm)', 1e-6], ['mi', 'Miles (mi)', 1609.344], ['yd', 'Yards (yd)', 0.9144], ['ft', 'Feet (ft)', 0.3048], ['in', 'Inches (in)', 0.0254], ['nmi', 'Nautical miles (nmi)', 1852]], 'm', 'ft', 10);
  linearTool('weight-converter', 'Weight Converter', 'Convert between kilograms, pounds, ounces and other mass units.', [['kg', 'Kilograms (kg)', 1], ['g', 'Grams (g)', 0.001], ['mg', 'Milligrams (mg)', 1e-6], ['t', 'Metric tonnes (t)', 1000], ['lb', 'Pounds (lb)', 0.45359237], ['oz', 'Ounces (oz)', 0.028349523125], ['st', 'Stone (st)', 6.35029318]], 'kg', 'lb', 70);
  linearTool('area-converter', 'Area Converter', 'Convert between square metres, square feet, acres and hectares.', [['m2', 'Square metres (m²)', 1], ['km2', 'Square kilometres (km²)', 1e6], ['cm2', 'Square centimetres (cm²)', 0.0001], ['ha', 'Hectares (ha)', 10000], ['acre', 'Acres', 4046.8564224], ['ft2', 'Square feet (ft²)', 0.09290304], ['in2', 'Square inches (in²)', 0.00064516], ['yd2', 'Square yards (yd²)', 0.83612736], ['mi2', 'Square miles (mi²)', 2589988.110336]], 'm2', 'ft2', 100);
  linearTool('volume-converter', 'Volume Converter', 'Convert between litres, gallons, cups and other volume units.', [['l', 'Litres (L)', 1], ['ml', 'Millilitres (mL)', 0.001], ['m3', 'Cubic metres (m³)', 1000], ['gal', 'US gallons', 3.785411784], ['qt', 'US quarts', 0.946352946], ['pt', 'US pints', 0.473176473], ['cup', 'US cups', 0.2365882365], ['floz', 'US fluid ounces', 0.0295735295625], ['tbsp', 'Tablespoons', 0.01478676478125], ['tsp', 'Teaspoons', 0.00492892159375]], 'l', 'gal', 1);
  linearTool('speed-converter', 'Speed Converter', 'Convert between km/h, mph, m/s, knots and more.', [['ms', 'Metres per second (m/s)', 1], ['kmh', 'Kilometres per hour (km/h)', 0.2777777778], ['mph', 'Miles per hour (mph)', 0.44704], ['knot', 'Knots', 0.5144444444], ['fts', 'Feet per second (ft/s)', 0.3048], ['mach', 'Mach (sea level)', 340.29]], 'kmh', 'mph', 100);
  linearTool('time-converter', 'Time Unit Converter', 'Convert between seconds, minutes, hours, days, weeks and years.', [['s', 'Seconds', 1], ['ms', 'Milliseconds', 0.001], ['us', 'Microseconds', 1e-6], ['ns', 'Nanoseconds', 1e-9], ['min', 'Minutes', 60], ['h', 'Hours', 3600], ['day', 'Days', 86400], ['week', 'Weeks', 604800], ['month', 'Months (30.44 days)', 2629800], ['year', 'Years (365.25 days)', 31557600]], 'h', 'min', 2);
  linearTool('data-converter', 'Data Size Converter', 'Convert between bytes, KB, MB, GB and binary KiB/MiB/GiB.', [['bit', 'Bits', 0.125], ['B', 'Bytes', 1], ['KB', 'Kilobytes (1000)', 1000], ['MB', 'Megabytes (1000²)', 1e6], ['GB', 'Gigabytes (1000³)', 1e9], ['TB', 'Terabytes (1000⁴)', 1e12], ['KiB', 'Kibibytes (1024)', 1024], ['MiB', 'Mebibytes (1024²)', 1048576], ['GiB', 'Gibibytes (1024³)', 1073741824], ['TiB', 'Tebibytes (1024⁴)', 1099511627776]], 'MB', 'MiB', 100);
  linearTool('pressure-converter', 'Pressure Converter', 'Convert between pascals, bars, PSI, atmospheres and more.', [['pa', 'Pascals (Pa)', 1], ['kpa', 'Kilopascals (kPa)', 1000], ['bar', 'Bars', 100000], ['psi', 'Pounds per square inch (psi)', 6894.757293], ['atm', 'Atmospheres (atm)', 101325], ['torr', 'Torr', 133.322368], ['mmhg', 'mmHg', 133.322387]], 'bar', 'psi', 1);
  linearTool('energy-converter', 'Energy Converter', 'Convert between joules, calories, kWh, BTU and more.', [['j', 'Joules (J)', 1], ['kj', 'Kilojoules (kJ)', 1000], ['cal', 'Calories (cal)', 4.184], ['kcal', 'Kilocalories (kcal)', 4184], ['wh', 'Watt-hours (Wh)', 3600], ['kwh', 'Kilowatt-hours (kWh)', 3.6e6], ['btu', 'British thermal units (BTU)', 1055.05585262], ['ev', 'Electronvolts (eV)', 1.602176634e-19]], 'kcal', 'kj', 500);
  linearTool('power-converter', 'Power Converter', 'Convert between watts, kilowatts, horsepower and more.', [['w', 'Watts (W)', 1], ['kw', 'Kilowatts (kW)', 1000], ['mw', 'Megawatts (MW)', 1e6], ['hp', 'Mechanical horsepower', 745.6998716], ['btuh', 'BTU per hour', 0.29307107], ['cals', 'Calories per second', 4.184]], 'kw', 'hp', 1);
  linearTool('angle-converter', 'Angle Converter', 'Convert between degrees, radians, gradians and turns.', [['deg', 'Degrees (°)', 1], ['rad', 'Radians (rad)', 57.295779513], ['grad', 'Gradians (grad)', 0.9], ['turn', 'Turns', 360], ['arcmin', 'Arcminutes', 1 / 60], ['arcsec', 'Arcseconds', 1 / 3600]], 'deg', 'rad', 180);
  linearTool('frequency-converter', 'Frequency Converter', 'Convert between hertz, kHz, MHz, GHz and RPM.', [['hz', 'Hertz (Hz)', 1], ['khz', 'Kilohertz (kHz)', 1000], ['mhz', 'Megahertz (MHz)', 1e6], ['ghz', 'Gigahertz (GHz)', 1e9], ['rpm', 'Revolutions per minute (rpm)', 1 / 60]], 'mhz', 'ghz', 2400);
  linearTool('cooking-converter', 'Cooking Measurement Converter', 'Convert cups, tablespoons, teaspoons, millilitres and fluid ounces.', [['cup', 'Cups (US)', 236.5882365], ['tbsp', 'Tablespoons', 14.78676478125], ['tsp', 'Teaspoons', 4.92892159375], ['ml', 'Millilitres (mL)', 1], ['floz', 'Fluid ounces (US)', 29.5735295625], ['pint', 'Pints (US)', 473.176473], ['quart', 'Quarts (US)', 946.352946], ['gallon', 'Gallons (US)', 3785.411784], ['liter', 'Litres (L)', 1000]], 'cup', 'ml', 1);

  add('temperature-converter', 'Temperature Converter', 'Convert between Celsius, Fahrenheit and Kelvin.', {
    fields: [NUM(100), SEL('c', 'from', 'From', [['c', 'Celsius (°C)'], ['f', 'Fahrenheit (°F)'], ['k', 'Kelvin (K)']]), SEL('f', 'to', 'To', [['c', 'Celsius (°C)'], ['f', 'Fahrenheit (°F)'], ['k', 'Kelvin (K)']])],
    run(v, out) {
      const x = parseFloat(v.value); if (!isFinite(x)) { out.innerHTML = err('Enter a number.'); return; }
      const c = v.from === 'c' ? x : v.from === 'f' ? (x - 32) * 5 / 9 : x - 273.15;
      const r = v.to === 'c' ? c : v.to === 'f' ? c * 9 / 5 + 32 : c + 273.15;
      out.innerHTML = NT.kv([['Input', TK.num(x, 4) + '°' + v.from.toUpperCase()], ['Result', TK.num(r, 4) + '°' + v.to.toUpperCase()], ['In Celsius', TK.num(c, 4) + ' °C'], ['In Fahrenheit', TK.num(c * 9 / 5 + 32, 4) + ' °F'], ['In Kelvin', TK.num(c + 273.15, 4) + ' K']]);
    }
  });
  add('fuel-economy-converter', 'Fuel Economy Converter', 'Convert between L/100 km, km/L, US mpg and UK mpg.', {
    fields: [NUM(7), SEL('l100', 'from', 'From', [['l100', 'Litres per 100 km (L/100km)'], ['kmpl', 'Kilometres per litre (km/L)'], ['mpgus', 'Miles per US gallon (mpg)'], ['mpguk', 'Miles per UK gallon (mpg)']]), SEL('mpgus', 'to', 'To', [['l100', 'Litres per 100 km (L/100km)'], ['kmpl', 'Kilometres per litre (km/L)'], ['mpgus', 'Miles per US gallon (mpg)'], ['mpguk', 'Miles per UK gallon (mpg)']])],
    run(v, out) {
      const x = parseFloat(v.value); if (!isFinite(x) || x <= 0) { out.innerHTML = err('Enter a positive number.'); return; }
      const toK = (n, u) => u === 'kmpl' ? n : u === 'mpgus' ? n * 0.4251437075 : u === 'mpguk' ? n * 0.3540061899 : 100 / n;
      const fromK = (k, u) => u === 'kmpl' ? k : u === 'mpgus' ? k / 0.4251437075 : u === 'mpguk' ? k / 0.3540061899 : 100 / k;
      const k = toK(x, v.from), r = fromK(k, v.to);
      out.innerHTML = NT.kv([['Input', TK.num(x, 4) + ' ' + v.from], ['Result', TK.num(r, 4) + ' ' + v.to], ['km per litre', TK.num(k, 3)], ['L per 100 km', TK.num(100 / k, 3)], ['US mpg', TK.num(k / 0.4251437075, 3)], ['UK mpg', TK.num(k / 0.3540061899, 3)]]);
    }
  });
  add('paper-size-reference', 'Paper Size Reference', 'Look up A-series, Letter and Legal paper dimensions in mm, inches and pixels.', {
    fields: [SEL('A4', 'size', 'Paper size', [['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4'], ['A5', 'A5'], ['A6', 'A6'], ['Letter', 'Letter (US)'], ['Legal', 'Legal (US)'], ['Tabloid', 'Tabloid / Ledger']]), NUM(300, 'dpi', 'Resolution (DPI)', { min: 36, max: 1200 })],
    run(v, out) {
      const P = { A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420], A4: [210, 297], A5: [148, 210], A6: [105, 148], Letter: [215.9, 279.4], Legal: [215.9, 355.6], Tabloid: [279.4, 431.8] };
      const d = P[v.size] || P.A4, dpi = Math.max(36, Math.min(1200, +v.dpi || 300));
      const px = n => Math.round(n / 25.4 * dpi);
      out.innerHTML = NT.kv([['Size', v.size || 'A4'], ['Width', d[0] + ' mm / ' + (d[0] / 25.4).toFixed(2) + ' in'], ['Height', d[1] + ' mm / ' + (d[1] / 25.4).toFixed(2) + ' in'], ['Pixels at ' + dpi + ' DPI', px(d[0]) + ' × ' + px(d[1]) + ' px'], ['Area', (d[0] * d[1] / 100).toFixed(1) + ' cm²']]);
    }
  });

  function baseTool(id, name, desc, fromBase, toBase, example) {
    add(id, name, desc, {
      fields: [IN(example, 'text', 'Value')],
      run(v, out) {
        const raw = String(v.text || '').trim().replace(/^0x/i, '').replace(/^0b/i, '').replace(/^0o/i, '');
        if (!raw) { out.innerHTML = err('Enter a value.'); return; }
        const digits = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0, fromBase);
        const s = raw.toUpperCase();
        if ([...s].some(c => digits.indexOf(c) < 0)) { out.innerHTML = err('Invalid base-' + fromBase + ' digits. Allowed: ' + digits); return; }
        let n = 0n; for (const c of s) n = n * BigInt(fromBase) + BigInt(digits.indexOf(c));
        out.innerHTML = NT.kv([['Input (base ' + fromBase + ')', raw], ['Result (base ' + toBase + ')', n.toString(toBase).toUpperCase()], ['Decimal', n.toString(10)]]);
      }
    });
  }
  baseTool('decimal-to-binary', 'Decimal to Binary', 'Convert a decimal number to binary (base 2).', 10, 2, '255');
  baseTool('binary-to-decimal', 'Binary to Decimal', 'Convert a binary number to decimal (base 10).', 2, 10, '11111111');
  baseTool('decimal-to-hex', 'Decimal to Hexadecimal', 'Convert a decimal number to hexadecimal (base 16).', 10, 16, '255');
  baseTool('hex-to-decimal', 'Hexadecimal to Decimal', 'Convert a hexadecimal number to decimal (base 10).', 16, 10, 'FF');
  baseTool('decimal-to-octal', 'Decimal to Octal', 'Convert a decimal number to octal (base 8).', 10, 8, '255');
  baseTool('octal-to-decimal', 'Octal to Decimal', 'Convert an octal number to decimal (base 10).', 8, 10, '377');
  baseTool('binary-to-hex', 'Binary to Hexadecimal', 'Convert a binary number to hexadecimal.', 2, 16, '11111111');
  baseTool('hex-to-binary', 'Hexadecimal to Binary', 'Convert a hexadecimal number to binary.', 16, 2, 'FF');
})();

(function () {
  const add = TK.reg('Everyday');
  const code = TK.code, err = TK.err;
  const NUM = (value, key, label, extra) => Object.assign({ key: key || 'value', label: label || 'Value', type: 'number', value: value == null ? 1 : value, step: 'any' }, extra || {});
  const IN = (value, key, label, type) => ({ key: key || 'text', label: label || 'Value', type: type || 'text', value: value == null ? '' : value });
  const SEL = (value, key, label, options) => ({ key: key || 'mode', label: label || 'Mode', type: 'select', value: value, options: options.map(o => Array.isArray(o) ? o : [o, o]) });
  const pd = s => { const m = String(s || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) throw new Error('Enter a valid date (YYYY-MM-DD).'); const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) throw new Error('That date does not exist.'); return d; };
  const iso = d => d.toISOString().slice(0, 10);
  const todayU = () => { const n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); };
  const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const safe = fn => (v, out) => { try { fn(v, out); } catch (e) { out.innerHTML = err(e.message || String(e)); } };

  add('days-until', 'Days Until Date', 'Count the days from today until a chosen date.', {
    fields: [IN('2027-01-01', 'date', 'Target date', 'date')],
    run: safe((v, out) => {
      const target = pd(v.date), today = todayU(), days = Math.round((target - today) / 864e5);
      out.innerHTML = NT.kv([['Target date', iso(target)], ['Days from today', days], ['Weeks', (Math.abs(days) / 7).toFixed(1)], ['Status', days > 0 ? days + ' days remaining' : days === 0 ? 'Today' : Math.abs(days) + ' days ago']]);
    })
  });
  add('add-business-days', 'Add Business Days', 'Add working days (Monday–Friday) to a date.', {
    fields: [IN('2026-12-19', 'date', 'Start date', 'date'), NUM(10, 'days', 'Business days to add', { min: -5000, max: 5000 })],
    run: safe((v, out) => {
      let d = pd(v.date), n = Math.floor(+v.days || 0); const step = n < 0 ? -1 : 1; let left = Math.abs(n);
      while (left > 0) { d = new Date(d.getTime() + step * 864e5); const w = d.getUTCDay(); if (w !== 0 && w !== 6) left--; }
      out.innerHTML = NT.kv([['Start date', iso(pd(v.date))], ['Business days', n], ['Result', iso(d)], ['Weekday', WD[d.getUTCDay()]]]);
    })
  });
  add('week-number', 'Week Number Calculator', 'Find the ISO week number and ISO year for any date.', {
    fields: [IN('2026-12-19', 'date', 'Date', 'date')],
    run: safe((v, out) => {
      const d = pd(v.date); const t = new Date(d.getTime()); t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
      const ys = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); const week = Math.ceil((((t - ys) / 864e5) + 1) / 7);
      out.innerHTML = NT.kv([['Date', iso(d)], ['ISO week', week], ['ISO year', t.getUTCFullYear()], ['Day of year', Math.floor((d - new Date(Date.UTC(d.getUTCFullYear(), 0, 1))) / 864e5) + 1]]);
    })
  });
  add('day-of-week', 'Day of Week Calculator', 'Show the weekday and calendar details for a date.', {
    fields: [IN('2026-12-19', 'date', 'Date', 'date')],
    run: safe((v, out) => {
      const d = pd(v.date), y = d.getUTCFullYear(), m = d.getUTCMonth();
      const doy = Math.floor((d - new Date(Date.UTC(y, 0, 1))) / 864e5) + 1, dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      out.innerHTML = NT.kv([['Date', iso(d)], ['Weekday', WD[d.getUTCDay()]], ['Day of year', doy + ' of ' + (new Date(Date.UTC(y, 11, 31)) - new Date(Date.UTC(y, 0, 1)) > 0 ? 365 + (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 1 : 0) : 365)], ['Quarter', 'Q' + (Math.floor(m / 3) + 1)], ['Days in month', dim], ['Leap year?', (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 'Yes' : 'No']]);
    })
  });
  add('leap-year-checker', 'Leap Year Checker', 'Check whether a year is a leap year and find the next one.', {
    fields: [NUM(2024, 'year', 'Year', { min: 1, max: 9999 })],
    run(v, out) {
      const y = Math.floor(+v.year || 0), leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
      let next = y + 1; while (!(next % 4 === 0 && (next % 100 !== 0 || next % 400 === 0))) next++;
      out.innerHTML = NT.kv([['Year', y], ['Leap year?', leap ? 'YES ✓ (366 days)' : 'No (365 days)'], ['Next leap year', next]]);
    }
  });
  add('date-formatter', 'Date Formatter', 'Format a date in ISO, long, short, US and European styles.', {
    fields: [IN('2026-12-19', 'date', 'Date', 'date')],
    run: safe((v, out) => {
      const d = pd(v.date), y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate(), pad = n => String(n).padStart(2, '0');
      out.innerHTML = TK.table(['Style', 'Formatted date'], [['ISO 8601', iso(d)], ['Long', day + ' ' + MN[m] + ' ' + y], ['US short', pad(m + 1) + '/' + pad(day) + '/' + y], ['European short', pad(day) + '/' + pad(m + 1) + '/' + y], ['Weekday, long', WD[d.getUTCDay()] + ', ' + day + ' ' + MN[m] + ' ' + y], ['Year-month', y + '-' + pad(m + 1)], ['Unix timestamp (UTC midnight)', Math.floor(d.getTime() / 1000)]]);
    })
  });
  add('add-months-to-date', 'Add Months to Date', 'Add or subtract months from a date, clamping end-of-month days.', {
    fields: [IN('2026-01-31', 'date', 'Start date', 'date'), NUM(1, 'months', 'Months to add (negative to subtract)', { min: -1200, max: 1200 })],
    run: safe((v, out) => {
      const d = pd(v.date), n = Math.floor(+v.months || 0);
      const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
      const dim = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
      const r = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d.getUTCDate(), dim)));
      out.innerHTML = NT.kv([['Start date', iso(d)], ['Months added', n], ['Result', iso(r)], ['Weekday', WD[r.getUTCDay()]]]);
    })
  });
  add('calendar-generator', 'Monthly Calendar Generator', 'Print a month as a clean Monday-first calendar grid.', {
    fields: [NUM(12, 'month', 'Month (1–12)', { min: 1, max: 12 }), NUM(2026, 'year', 'Year', { min: 1900, max: 2200 })],
    run(v, out) {
      const m = Math.max(1, Math.min(12, Math.floor(+v.month || 1))), y = Math.max(1900, Math.min(2200, Math.floor(+v.year || 2026)));
      const first = new Date(Date.UTC(y, m - 1, 1)), dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const start = (first.getUTCDay() + 6) % 7; const rows = []; let row = Array(start).fill('  ');
      for (let d = 1; d <= dim; d++) { row.push(String(d).padStart(2, ' ')); if (row.length === 7) { rows.push(row); row = []; } }
      if (row.length) rows.push([...row, ...Array(7 - row.length).fill('  ')]);
      const head = MN[m - 1] + ' ' + y + ' (Mon–Sun)';
      const text = head + '\nMo Tu We Th Fr Sa Su\n' + rows.map(r => r.join(' ')).join('\n');
      out.innerHTML = code(text) + NT.kv([['Days in month', dim], ['Starts on', WD[first.getUTCDay()]], ['Ends on', WD[new Date(Date.UTC(y, m - 1, dim)).getUTCDay()]]]);
    }
  });
  add('time-duration-calculator', 'Time Duration Calculator', 'Calculate hours and minutes between two clock times, minus breaks.', {
    fields: [IN('09:30', 'start', 'Start time (HH:MM)'), IN('17:45', 'end', 'End time (HH:MM)'), NUM(30, 'brk', 'Break (minutes)', { min: 0, max: 720 })],
    run(v, out) {
      const pt = s => { const m = String(s || '').trim().match(/^(\d{1,2}):(\d{2})$/); if (!m || +m[1] > 23 || +m[2] > 59) throw new Error('Use HH:MM (24-hour).'); return +m[1] * 60 + +m[2]; };
      try {
        let mins = pt(v.end) - pt(v.start); if (mins < 0) mins += 1440; mins -= Math.max(0, +v.brk || 0); if (mins < 0) mins = 0;
        out.innerHTML = NT.kv([['Duration', Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min'], ['Total minutes', mins], ['Decimal hours', (mins / 60).toFixed(2)]]);
      } catch (e) { out.innerHTML = err(e.message); }
    }
  });
  add('zodiac-sign', 'Zodiac Sign Calculator', 'Find the Western zodiac sign for a birth date.', {
    fields: [IN('1990-07-23', 'date', 'Birth date', 'date')],
    run: safe((v, out) => {
      const d = pd(v.date), k = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
      const z = [[119, 'Capricorn', 'Earth', 'Cardinal'], [218, 'Aquarius', 'Air', 'Fixed'], [320, 'Pisces', 'Water', 'Mutable'], [419, 'Aries', 'Fire', 'Cardinal'], [520, 'Taurus', 'Earth', 'Fixed'], [620, 'Gemini', 'Air', 'Mutable'], [722, 'Cancer', 'Water', 'Cardinal'], [822, 'Leo', 'Fire', 'Fixed'], [922, 'Virgo', 'Earth', 'Mutable'], [1022, 'Libra', 'Air', 'Cardinal'], [1121, 'Scorpio', 'Water', 'Fixed'], [1221, 'Sagittarius', 'Fire', 'Mutable'], [1232, 'Capricorn', 'Earth', 'Cardinal']];
      const zz = z.find(x => k <= x[0]);
      out.innerHTML = NT.kv([['Birth date', iso(d)], ['Sign', zz[1]], ['Element', zz[2]], ['Modality', zz[3]]]);
    })
  });
  add('anniversary-calculator', 'Anniversary Calculator', 'Count years together and days until the next anniversary.', {
    fields: [IN('2015-06-15', 'date', 'Anniversary date', 'date')],
    run: safe((v, out) => {
      const d = pd(v.date), today = todayU(), y = today.getUTCFullYear();
      let next = new Date(Date.UTC(y, d.getUTCMonth(), d.getUTCDate()));
      if (next < today) next = new Date(Date.UTC(y + 1, d.getUTCMonth(), d.getUTCDate()));
      const days = Math.round((next - today) / 864e5);
      const years = y - d.getUTCFullYear() - (today.getUTCMonth() * 100 + today.getUTCDate() < d.getUTCMonth() * 100 + d.getUTCDate() ? 1 : 0);
      out.innerHTML = NT.kv([['Started', iso(d)], ['Years completed', Math.max(0, years)], ['Next anniversary', iso(next)], ['Days until next', days], ['Next milestone', (Math.max(0, years) + 1) + ' years']]);
    })
  });
  add('sleep-calculator', 'Sleep Calculator', 'Find good bedtimes for a chosen wake-up time based on 90-minute sleep cycles.', {
    fields: [IN('07:00', 'wake', 'Wake-up time (HH:MM)')],
    run(v, out) {
      const m = String(v.wake || '').trim().match(/^(\d{1,2}):(\d{2})$/); if (!m || +m[1] > 23 || +m[2] > 59) { out.innerHTML = err('Use HH:MM (24-hour).'); return; }
      const w = (+m[1]) * 60 + (+m[2]), rows = [];
      for (let c = 6; c >= 3; c--) { const t = (w - (c * 90 + 15) + 1440 * 3) % 1440; rows.push([c + ' cycles (' + (c * 1.5) + ' h sleep)', String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')]); }
      out.innerHTML = TK.table(['Plan', 'Go to bed at'], rows) + '<p class="note">Includes about 15 minutes to fall asleep. Try to keep a consistent schedule.</p>';
    }
  });

  add('expression-calculator', 'Expression Calculator', 'Evaluate arithmetic expressions with parentheses and common math functions.', {
    fields: [IN('2 + 3 * (4 - 1) ^ 2', 'expr', 'Expression')],
    run(v, out) {
      const s = String(v.expr || '').replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/');
      const parser = () => {
        let i = 0;
        const err2 = m => { throw new Error(m); };
        const peek = () => s[i], eat = () => s[i++];
        const expr = () => { let x = term(); while (peek() === '+' || peek() === '-') { const op = eat(); const y = term(); x = op === '+' ? x + y : x - y; } return x; };
        const term = () => { let x = unary(); while (peek() === '*' || peek() === '/' || peek() === '%') { const op = eat(); const y = unary(); x = op === '*' ? x * y : op === '/' ? x / y : x % y; } return x; };
        const unary = () => { if (peek() === '-') { eat(); return -unary(); } if (peek() === '+') { eat(); return unary(); } return power(); };
        const power = () => { const x = primary(); if (peek() === '^') { eat(); return Math.pow(x, unary()); } return x; };
        const primary = () => {
          if (peek() === '(') { eat(); const x = expr(); if (peek() !== ')') err2('Missing closing parenthesis'); eat(); return x; }
          if (/[a-z]/i.test(peek() || '')) { let n = ''; while (/[a-z]/i.test(s[i] || '')) n += eat(); n = n.toLowerCase(); if (n === 'pi') return Math.PI; if (n === 'e') return Math.E; const fns = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, log: Math.log10, ln: Math.log, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil }; if (!(n in fns)) err2('Unknown function: ' + n); if (peek() !== '(') err2('Expected ( after ' + n); eat(); const a = expr(); if (peek() !== ')') err2('Missing )'); eat(); return fns[n](a); }
          let num = ''; while (/[\d.]/.test(s[i] || '')) num += eat(); if (!num || num === '.' || (num.match(/\./g) || []).length > 1) err2('Unexpected value near position ' + i); return parseFloat(num);
        };
        const r = expr(); if (i < s.length) err2('Unexpected character: ' + s[i]); return r;
      };
      try { const r = parser(); if (!isFinite(r)) { out.innerHTML = err('Result is not a finite number.'); return; } out.innerHTML = NT.kv([['Expression', v.expr], ['Result', TK.num(r, 10)]]); }
      catch (e) { out.innerHTML = err('Could not evaluate: ' + e.message); }
    }
  });
  add('quadratic-solver', 'Quadratic Equation Solver', 'Solve ax² + bx + c = 0 with real or complex roots.', {
    fields: [NUM(1, 'a', 'a'), NUM(-3, 'b', 'b'), NUM(2, 'c', 'c')],
    run(v, out) {
      const a = +v.a, b = +v.b, c = +v.c; if (!isFinite(a) || !isFinite(b) || !isFinite(c)) { out.innerHTML = err('Enter numbers for a, b and c.'); return; }
      if (a === 0) { if (b === 0) out.innerHTML = err('Not a quadratic equation.'); else out.innerHTML = NT.kv([['Equation', 'linear'], ['Root', TK.num(-c / b, 6)]]); return; }
      const D = b * b - 4 * a * c, rows = [['a, b, c', a + ', ' + b + ', ' + c], ['Discriminant', TK.num(D, 6)]];
      if (D >= 0) { rows.push(['Root 1', TK.num((-b + Math.sqrt(D)) / (2 * a), 6)], ['Root 2', TK.num((-b - Math.sqrt(D)) / (2 * a), 6)]); }
      else { const re = TK.num(-b / (2 * a), 6), im = TK.num(Math.sqrt(-D) / (2 * a), 6); rows.push(['Root 1', re + ' + ' + im + 'i'], ['Root 2', re + ' − ' + im + 'i'], ['Nature', 'Two complex roots']); }
      if (D === 0) rows.push(['Nature', 'One repeated real root']);
      out.innerHTML = NT.kv(rows);
    }
  });
  add('ratio-calculator', 'Ratio Calculator', 'Solve a proportion a : b = c : x.', {
    fields: [NUM(2, 'a', 'a'), NUM(3, 'b', 'b'), NUM(4, 'c', 'c')],
    run(v, out) { const a = +v.a, b = +v.b, c = +v.c; if (!a) { out.innerHTML = err('a must not be zero.'); return; } const x = b * c / a; out.innerHTML = NT.kv([['Proportion', a + ' : ' + b + ' = ' + c + ' : x'], ['x', TK.num(x, 6)], ['Check', TK.num(a / b, 6) + ' = ' + TK.num(c / x, 6)]]); }
  });
  add('fraction-to-decimal', 'Fraction to Decimal', 'Convert a fraction to a decimal and mixed number.', {
    fields: [NUM(3, 'num', 'Numerator'), NUM(8, 'den', 'Denominator')],
    run(v, out) {
      const n = Math.trunc(+v.num), d = Math.trunc(+v.den); if (!d) { out.innerHTML = err('Denominator must not be zero.'); return; }
      const whole = Math.trunc(n / d), rem = Math.abs(n % d);
      out.innerHTML = NT.kv([['Fraction', n + '/' + d], ['Decimal', String(n / d)], ['Mixed number', rem ? whole + ' ' + rem + '/' + Math.abs(d) : String(whole)], ['Percentage', TK.num(n / d * 100, 4) + '%']]);
    }
  });
  add('decimal-to-fraction', 'Decimal to Fraction', 'Convert a decimal number to a simplified fraction.', {
    fields: [IN('0.375', 'text', 'Decimal number')],
    run(v, out) {
      const raw = String(v.text || '').trim(); if (!/^-?\d+(\.\d+)?$/.test(raw)) { out.innerHTML = err('Enter a decimal number such as 0.375.'); return; }
      const neg = raw.startsWith('-'), abs = neg ? raw.slice(1) : raw, dec = (abs.split('.')[1] || '').length;
      const den = Math.pow(10, dec), num = Math.round(parseFloat(abs) * den);
      const gcd = (a, b) => b ? gcd(b, a % b) : a; const g = gcd(Math.abs(num), den) || 1;
      const whole = Math.trunc(num / den), rem = num % den;
      out.innerHTML = NT.kv([['Decimal', raw], ['Fraction', (neg ? '-' : '') + (num / g) + '/' + (den / g)], ['Mixed number', rem ? (neg ? '-' : '') + whole + ' ' + (rem / g) + '/' + (den / g) : (neg ? '-' : '') + whole], ['Percentage', TK.num(parseFloat(raw) * 100, 6) + '%']]);
    }
  });
  add('simplify-fraction', 'Fraction Simplifier', 'Reduce a fraction to its lowest terms.', {
    fields: [NUM(12, 'num', 'Numerator'), NUM(18, 'den', 'Denominator')],
    run(v, out) {
      const n = Math.trunc(+v.num), d = Math.trunc(+v.den); if (!d) { out.innerHTML = err('Denominator must not be zero.'); return; }
      const gcd = (a, b) => b ? gcd(b, a % b) : a; const g = gcd(Math.abs(n), Math.abs(d)) || 1;
      out.innerHTML = NT.kv([['Original', n + '/' + d], ['Simplified', (n / g) + '/' + (d / g)], ['Decimal', TK.num(n / d, 6)], ['GCD', g]]);
    }
  });
  add('prime-checker', 'Prime Number Checker', 'Check whether a whole number is prime.', {
    fields: [NUM(97, 'n', 'Number', { min: 0, max: 1e12 })],
    run(v, out) {
      const n = Math.floor(+v.n); if (!isFinite(n) || n < 0) { out.innerHTML = err('Enter a non-negative whole number.'); return; }
      let prime = n >= 2; if (prime) { for (let i = 2; i * i <= n; i++) if (n % i === 0) { prime = false; break; } }
      out.innerHTML = NT.kv([['Number', n], ['Prime?', prime ? 'YES ✓' : 'No'], ['Even?', n % 2 === 0 ? 'Yes' : 'No'], ['Square root', TK.num(Math.sqrt(Math.max(0, n)), 4)]]);
    }
  });
  add('prime-factorization', 'Prime Factorization', 'Break a number down into its prime factors.', {
    fields: [NUM(84, 'n', 'Number', { min: 2, max: 1e12 })],
    run(v, out) {
      let n = Math.floor(+v.n); if (!isFinite(n) || n < 2) { out.innerHTML = err('Enter a whole number of 2 or more.'); return; }
      const orig = n, groups = [];
      for (let p = 2; p * p <= n; p += p === 2 ? 1 : 2) { let c = 0; while (n % p === 0) { n /= p; c++; } if (c) groups.push([p, c]); }
      if (n > 1) groups.push([n, 1]);
      out.innerHTML = NT.kv([['Number', orig], ['Factorization', groups.map(([p, c]) => c > 1 ? p + '^' + c : String(p)).join(' × ')], ['Prime factors', groups.map(x => x[0]).join(', ')], ['Distinct primes', groups.length]]);
    }
  });
  add('gcd-lcm-calculator', 'GCD & LCM Calculator', 'Find the greatest common divisor and least common multiple.', {
    fields: [NUM(12, 'a', 'First number', { min: 0, max: 1e12 }), NUM(18, 'b', 'Second number', { min: 0, max: 1e12 })],
    run(v, out) {
      const a = Math.abs(Math.floor(+v.a)), b = Math.abs(Math.floor(+v.b)); if (!isFinite(a) || !isFinite(b)) { out.innerHTML = err('Enter two whole numbers.'); return; }
      const gcd = (x, y) => y ? gcd(y, x % y) : x; const g = gcd(a, b);
      out.innerHTML = NT.kv([['Numbers', a + ' and ' + b], ['GCD', g], ['LCM', a && b ? a / g * b : 0]]);
    }
  });
  add('factorial-calculator', 'Factorial Calculator', 'Calculate n! using exact big integers.', {
    fields: [NUM(10, 'n', 'Number', { min: 0, max: 1000 })],
    run(v, out) {
      const n = Math.floor(+v.n); if (!isFinite(n) || n < 0 || n > 1000) { out.innerHTML = err('Enter a whole number between 0 and 1000.'); return; }
      let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i;
      outTextFn(out, n + '! = ' + r.toString());
    }
  });
  function outTextFn(out, text) { out.innerHTML = code(text); }
  add('fibonacci-generator', 'Fibonacci Generator', 'Generate the first N Fibonacci numbers.', {
    fields: [NUM(10, 'n', 'How many numbers', { min: 1, max: 200 })],
    run(v, out) {
      const n = Math.max(1, Math.min(200, Math.floor(+v.n || 10))); const a = [0n, 1n]; while (a.length < n) a.push(a[a.length - 1] + a[a.length - 2]);
      const list = a.slice(0, n).map(String); outTextFn(out, list.join(', ')); out.innerHTML += NT.kv([['Count', n], ['Last number', list[list.length - 1]], ['Sum', list.reduce((s, x) => s + BigInt(x), 0n).toString()]]);
    }
  });
  add('circle-calculator', 'Circle Calculator', 'Compute diameter, circumference and area from a radius.', {
    fields: [NUM(5, 'r', 'Radius')],
    run(v, out) { const r = +v.r; if (!(r >= 0)) { out.innerHTML = err('Enter a non-negative radius.'); return; } out.innerHTML = NT.kv([['Radius', TK.num(r, 6)], ['Diameter', TK.num(2 * r, 6)], ['Circumference', TK.num(2 * Math.PI * r, 6)], ['Area', TK.num(Math.PI * r * r, 6)]]); }
  });
  add('rectangle-calculator', 'Rectangle Calculator', 'Find the area, perimeter and diagonal of a rectangle.', {
    fields: [NUM(4, 'w', 'Width'), NUM(3, 'h', 'Height')],
    run(v, out) { const w = +v.w, h = +v.h; if (!(w >= 0) || !(h >= 0)) { out.innerHTML = err('Enter non-negative width and height.'); return; } out.innerHTML = NT.kv([['Area', TK.num(w * h, 6)], ['Perimeter', TK.num(2 * (w + h), 6)], ['Diagonal', TK.num(Math.hypot(w, h), 6)]]); }
  });
  add('triangle-calculator', 'Triangle Calculator', 'Check a triangle by its sides and compute perimeter, area and angles.', {
    fields: [NUM(3, 'a', 'Side a'), NUM(4, 'b', 'Side b'), NUM(5, 'c', 'Side c')],
    run(v, out) {
      const a = +v.a, b = +v.b, c = +v.c; if (!(a > 0 && b > 0 && c > 0) || a + b <= c || a + c <= b || b + c <= a) { out.innerHTML = err('These sides cannot form a triangle.'); return; }
      const p = a + b + c, s = p / 2, area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
      const ang = (x, y, z) => Math.acos(Math.max(-1, Math.min(1, (y * y + z * z - x * x) / (2 * y * z)))) * 180 / Math.PI;
      out.innerHTML = NT.kv([['Type', a === b && b === c ? 'Equilateral' : a === b || b === c || a === c ? 'Isosceles' : 'Scalene'], ['Perimeter', TK.num(p, 6)], ['Area', TK.num(area, 6)], ['Angles (A, B, C)', TK.num(ang(a, b, c), 2) + '°, ' + TK.num(ang(b, a, c), 2) + '°, ' + TK.num(ang(c, a, b), 2) + '°']]);
    }
  });
  add('cylinder-volume-calculator', 'Cylinder Calculator', 'Calculate cylinder volume, surface area and base area.', {
    fields: [NUM(3, 'r', 'Radius'), NUM(5, 'h', 'Height')],
    run(v, out) { const r = +v.r, h = +v.h; if (!(r >= 0) || !(h >= 0)) { out.innerHTML = err('Enter non-negative values.'); return; } out.innerHTML = NT.kv([['Volume', TK.num(Math.PI * r * r * h, 6)], ['Lateral surface', TK.num(2 * Math.PI * r * h, 6)], ['Total surface', TK.num(2 * Math.PI * r * (r + h), 6)], ['Base area', TK.num(Math.PI * r * r, 6)]]); }
  });
  add('sphere-volume-calculator', 'Sphere Calculator', 'Calculate sphere volume and surface area from the radius.', {
    fields: [NUM(3, 'r', 'Radius')],
    run(v, out) { const r = +v.r; if (!(r >= 0)) { out.innerHTML = err('Enter a non-negative radius.'); return; } out.innerHTML = NT.kv([['Volume', TK.num(4 / 3 * Math.PI * r * r * r, 6)], ['Surface area', TK.num(4 * Math.PI * r * r, 6)], ['Diameter', TK.num(2 * r, 6)]]); }
  });
  add('cone-volume-calculator', 'Cone Calculator', 'Calculate cone volume, slant height and surface area.', {
    fields: [NUM(3, 'r', 'Radius'), NUM(4, 'h', 'Height')],
    run(v, out) { const r = +v.r, h = +v.h; if (!(r >= 0) || !(h >= 0)) { out.innerHTML = err('Enter non-negative values.'); return; } const l = Math.hypot(r, h); out.innerHTML = NT.kv([['Volume', TK.num(Math.PI * r * r * h / 3, 6)], ['Slant height', TK.num(l, 6)], ['Lateral surface', TK.num(Math.PI * r * l, 6)], ['Total surface', TK.num(Math.PI * r * (r + l), 6)]]); }
  });
  add('pythagorean-calculator', 'Pythagorean Theorem Calculator', 'Find the hypotenuse of a right triangle from two legs.', {
    fields: [NUM(3, 'a', 'Leg a'), NUM(4, 'b', 'Leg b')],
    run(v, out) { const a = +v.a, b = +v.b; if (!(a >= 0) || !(b >= 0)) { out.innerHTML = err('Enter non-negative legs.'); return; } out.innerHTML = NT.kv([['Legs', a + ' and ' + b], ['Hypotenuse c', TK.num(Math.hypot(a, b), 6)], ['Formula', 'c = √(a² + b²)']]); }
  });
  add('slope-calculator', 'Slope & Line Calculator', 'Find slope, angle, distance, midpoint and equation of a line through two points.', {
    fields: [NUM(1, 'x1', 'x₁'), NUM(2, 'y1', 'y₁'), NUM(4, 'x2', 'x₂'), NUM(6, 'y2', 'y₂')],
    run(v, out) {
      const x1 = +v.x1, y1 = +v.y1, x2 = +v.x2, y2 = +v.y2; if ([x1, y1, x2, y2].some(x => !isFinite(x))) { out.innerHTML = err('Enter four numbers.'); return; }
      if (x1 === x2) { out.innerHTML = NT.kv([['Slope', 'Undefined (vertical line)'], ['Equation', 'x = ' + x1], ['Distance', TK.num(Math.abs(y2 - y1), 6)], ['Midpoint', '(' + x1 + ', ' + TK.num((y1 + y2) / 2, 4) + ')']]); return; }
      const m = (y2 - y1) / (x2 - x1), b = y1 - m * x1;
      out.innerHTML = NT.kv([['Slope (m)', TK.num(m, 6)], ['Angle', TK.num(Math.atan(m) * 180 / Math.PI, 3) + '°'], ['Distance', TK.num(Math.hypot(x2 - x1, y2 - y1), 6)], ['Midpoint', '(' + TK.num((x1 + x2) / 2, 4) + ', ' + TK.num((y1 + y2) / 2, 4) + ')'], ['Equation', 'y = ' + TK.num(m, 4) + 'x ' + (b >= 0 ? '+ ' : '− ') + TK.num(Math.abs(b), 4)]]);
    }
  });

  add('bmr-calculator', 'BMR Calculator', 'Estimate daily calories burned at rest with the Mifflin–St Jeor formula.', {
    fields: [SEL('male', 'sex', 'Sex', [['male', 'Male'], ['female', 'Female']]), NUM(30, 'age', 'Age (years)', { min: 1, max: 120 }), NUM(70, 'weight', 'Weight (kg)', { min: 1, max: 500 }), NUM(175, 'height', 'Height (cm)', { min: 50, max: 260 })],
    run(v, out) { const w = +v.weight, h = +v.height, a = +v.age; const bmr = 10 * w + 6.25 * h - 5 * a + (v.sex === 'female' ? -161 : 5); out.innerHTML = NT.kv([['BMR', TK.num(bmr, 0) + ' kcal/day'], ['Per week at rest', TK.num(bmr * 7, 0) + ' kcal']]); }
  });
  add('calorie-calculator', 'Daily Calorie Needs (TDEE)', 'Estimate maintenance calories from BMR and activity level.', {
    fields: [SEL('male', 'sex', 'Sex', [['male', 'Male'], ['female', 'Female']]), NUM(30, 'age', 'Age (years)', { min: 1, max: 120 }), NUM(70, 'weight', 'Weight (kg)', { min: 1, max: 500 }), NUM(175, 'height', 'Height (cm)', { min: 50, max: 260 }), SEL('moderate', 'activity', 'Activity level', [['sedentary', 'Sedentary (little exercise)'], ['light', 'Light (1–3 days/week)'], ['moderate', 'Moderate (3–5 days/week)'], ['active', 'Active (6–7 days/week)'], ['athlete', 'Very active / physical job']])],
    run(v, out) {
      const w = +v.weight, h = +v.height, a = +v.age, bmr = 10 * w + 6.25 * h - 5 * a + (v.sex === 'female' ? -161 : 5);
      const f = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, athlete: 1.9 }[v.activity] || 1.55, tdee = bmr * f;
      out.innerHTML = NT.kv([['BMR', TK.num(bmr, 0) + ' kcal/day'], ['Maintenance (TDEE)', TK.num(tdee, 0) + ' kcal/day'], ['Gentle loss (~0.25 kg/week)', TK.num(tdee - 250, 0) + ' kcal/day'], ['Loss (~0.5 kg/week)', TK.num(tdee - 500, 0) + ' kcal/day'], ['Lean gain', TK.num(tdee + 300, 0) + ' kcal/day']]);
    }
  });
  add('ideal-weight-calculator', 'Ideal Weight Calculator', 'Estimate ideal body weight with four common clinical formulas.', {
    fields: [SEL('male', 'sex', 'Sex', [['male', 'Male'], ['female', 'Female']]), NUM(175, 'height', 'Height (cm)', { min: 120, max: 230 })],
    run(v, out) {
      const h = +v.height, inch = h / 2.54, over = Math.max(0, inch - 60), male = v.sex !== 'female';
      const kg = [['Devine', (male ? 50 : 45.5) + 2.3 * over], ['Robinson', (male ? 52 : 49) + (male ? 1.9 : 1.7) * over], ['Miller', (male ? 56.2 : 53.1) + (male ? 1.41 : 1.36) * over], ['Hamwi', (male ? 48 : 45.5) + (male ? 2.7 : 2.2) * over]];
      out.innerHTML = TK.table(['Formula', 'Ideal weight (kg)', 'Pounds'], kg.map(([k, x]) => [k, TK.num(x, 1), TK.num(x * 2.20462, 1)]));
    }
  });
  add('body-fat-calculator', 'Body Fat Calculator (US Navy)', 'Estimate body fat percentage from tape measurements.', {
    fields: [SEL('male', 'sex', 'Sex', [['male', 'Male'], ['female', 'Female']]), NUM(175, 'height', 'Height (cm)', { min: 100, max: 250 }), NUM(38, 'neck', 'Neck (cm)', { min: 15, max: 80 }), NUM(90, 'waist', 'Waist (cm)', { min: 40, max: 200 }), NUM(95, 'hip', 'Hip (cm, women only)', { min: 40, max: 200 })],
    run(v, out) {
      const h = +v.height, neck = +v.neck, waist = +v.waist, hip = +v.hip, male = v.sex !== 'female';
      const d = male ? waist - neck : waist + hip - neck; if (!(d > 0)) { out.innerHTML = err('Check your measurements: waist' + (male ? '' : ' + hip') + ' must be larger than neck.'); return; }
      const bf = male ? 495 / (1.0324 - 0.19077 * Math.log10(d) + 0.15456 * Math.log10(h)) - 450 : 495 / (1.29579 - 0.35004 * Math.log10(d) + 0.22100 * Math.log10(h)) - 450;
      const cat = male ? (bf < 6 ? 'Essential fat' : bf < 14 ? 'Athletic' : bf < 18 ? 'Fitness' : bf < 25 ? 'Average' : 'Obese') : (bf < 14 ? 'Essential fat' : bf < 21 ? 'Athletic' : bf < 25 ? 'Fitness' : bf < 32 ? 'Average' : 'Obese');
      out.innerHTML = NT.kv([['Body fat', TK.num(bf, 1) + '%'], ['Category', cat], ['Method', 'US Navy circumference formula (estimate)']]);
    }
  });
  add('water-intake-calculator', 'Daily Water Intake Calculator', 'Estimate how much water to drink based on weight and activity.', {
    fields: [NUM(70, 'weight', 'Weight (kg)', { min: 20, max: 400 }), NUM(30, 'activity', 'Exercise (minutes/day)', { min: 0, max: 600 })],
    run(v, out) { const w = +v.weight, a = +v.activity || 0; const ml = w * 33 + a / 30 * 350; out.innerHTML = NT.kv([['Daily water', TK.num(ml / 1000, 2) + ' litres'], ['Glasses (250 ml)', Math.ceil(ml / 250)], ['Cups (240 ml)', TK.num(ml / 240, 1)], ['Note', 'General estimate; needs vary with climate and health.']]); }
  });
  add('heart-rate-zones-calculator', 'Heart Rate Zones Calculator', 'Estimate training heart-rate zones from age (220 − age).', {
    fields: [NUM(30, 'age', 'Age (years)', { min: 10, max: 100 })],
    run(v, out) {
      const a = +v.age, max = 220 - a;
      const zones = [['Zone 1 · Recovery', 0.5, 0.6], ['Zone 2 · Endurance', 0.6, 0.7], ['Zone 3 · Aerobic', 0.7, 0.8], ['Zone 4 · Threshold', 0.8, 0.9], ['Zone 5 · Maximum', 0.9, 1.0]];
      out.innerHTML = NT.kv([['Estimated max heart rate', max + ' bpm']]) + TK.table(['Zone', 'Range (bpm)'], zones.map(([n, lo, hi]) => [n, Math.round(max * lo) + '–' + Math.round(max * hi)]));
    }
  });
  add('pregnancy-due-date-calculator', 'Pregnancy Due Date Calculator', 'Estimate a due date from the first day of the last menstrual period.', {
    fields: [IN('2026-01-01', 'lmp', 'First day of last period', 'date')],
    run: safe((v, out) => {
      const lmp = pd(v.lmp), due = new Date(lmp.getTime() + 280 * 864e5), today = todayU(), days = Math.round((today - lmp) / 864e5);
      const weeks = Math.floor(days / 7), left = Math.max(0, 40 - weeks);
      out.innerHTML = NT.kv([['Last period', iso(lmp)], ['Estimated due date', iso(due)], ['Weekday', WD[due.getUTCDay()]], ['Days from period to today', days], ['Estimated progress', days >= 0 ? weeks + ' weeks ' + (days % 7) + ' days' : 'Not started yet'], ['Weeks remaining', left + ' weeks (approx.)']]);
    })
  });
  add('pace-calculator', 'Running Pace Calculator', 'Calculate pace per kilometre and per mile from distance and time.', {
    fields: [NUM(5, 'dist', 'Distance (km)', { min: 0.01 }), NUM(0, 'h', 'Hours', { min: 0 }), NUM(25, 'm', 'Minutes', { min: 0, max: 59 }), NUM(0, 's', 'Seconds', { min: 0, max: 59 })],
    run(v, out) {
      const d = +v.dist, sec = (+v.h || 0) * 3600 + (+v.m || 0) * 60 + (+v.s || 0); if (!(d > 0) || !(sec > 0)) { out.innerHTML = err('Enter a positive distance and time.'); return; }
      const fmt = t => Math.floor(t / 60) + ':' + String(Math.round(t % 60)).padStart(2, '0');
      out.innerHTML = NT.kv([['Pace per km', fmt(sec / d) + ' min/km'], ['Pace per mile', fmt(sec / (d / 1.609344)) + ' min/mi'], ['Average speed', TK.num(d / (sec / 3600), 3) + ' km/h'], ['Average speed (mph)', TK.num(d / 1.609344 / (sec / 3600), 3) + ' mph']]);
    }
  });
  add('speed-distance-time-calculator', 'Speed, Distance & Time', 'Find average speed from a distance and time.', {
    fields: [NUM(120, 'dist', 'Distance (km)', { min: 0 }), NUM(1.5, 'hours', 'Time (hours)', { min: 0, step: 0.01 })],
    run(v, out) { const d = +v.dist, t = +v.hours; if (!(d >= 0) || !(t > 0)) { out.innerHTML = err('Enter a non-negative distance and positive time.'); return; } const kmh = d / t; out.innerHTML = NT.kv([['Speed', TK.num(kmh, 3) + ' km/h'], ['Metres per second', TK.num(kmh / 3.6, 3) + ' m/s'], ['Miles per hour', TK.num(kmh / 1.609344, 3) + ' mph'], ['Pace', Math.floor(3600 / kmh / 60) + ':' + String(Math.round((3600 / kmh) % 60)).padStart(2, '0') + ' min/km']]); }
  });
  add('fuel-cost-calculator', 'Fuel Cost Calculator', 'Estimate fuel needed and trip cost from distance, consumption and price.', {
    fields: [NUM(300, 'dist', 'Distance (km)', { min: 0 }), NUM(7, 'use', 'Consumption (L/100 km)', { min: 0 }), NUM(1.5, 'price', 'Fuel price per litre', { min: 0, step: 0.01 })],
    run(v, out) { const d = +v.dist, u = +v.use, p = +v.price; if ([d, u, p].some(x => !(x >= 0))) { out.innerHTML = err('Enter non-negative values.'); return; } const litres = d * u / 100, cost = litres * p; out.innerHTML = NT.kv([['Fuel needed', TK.num(litres, 2) + ' L'], ['Total cost', TK.num(cost, 2)], ['Cost per km', TK.num(d ? cost / d : 0, 3)], ['Cost per 100 km', TK.num(u * p, 2)], ['Litres per 100 km', TK.num(u, 2)]]); }
  });
})();
