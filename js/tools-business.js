/* Business tools: document templates, finance calculators and small office generators. */
(function () {
  const add = TK.reg('Business');
  const code = TK.code, err = TK.err, esc = TK.esc, copyBtn = TK.copyBtn;
  const IN = (value, key, label, type) => ({ key: key || 'text', label: label || 'Value', type: type || 'text', value: value == null ? '' : String(value) });
  const NUMF = (value, key, label, extra) => Object.assign({ key: key || 'value', label: label || 'Value', type: 'number', value: value == null ? 0 : value, step: 1 }, extra || {});
  const SEL = (value, key, label, options) => ({ key: key || 'mode', label: label || 'Mode', type: 'select', value: value, options: options.map(o => Array.isArray(o) ? o : [o, o]) });
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 6, value: value == null ? '' : value });
  const CHK = (value, key, label) => ({ key: key, label: label, type: 'checkbox', value: !!value });
  const COLOR = (value, key, label) => ({ key: key || 'color', label: label || 'Colour', type: 'color', value: value || '#3b82f6' });
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
  const num = (x, d) => { const n = Number(x); return Number.isFinite(n) ? n : (d || 0); };
  const safeColor = (v, fallback) => /^#[0-9a-f]{3,8}$/i.test(String(v || '').trim()) ? String(v).trim() : (fallback || '#3b82f6');
  function money(n, currency) {
    const cur = /^[A-Z]{3}$/.test(String(currency || '')) ? String(currency) : 'USD';
    try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 2 }).format(Number(n) || 0); }
    catch (e) { return cur + ' ' + (Number(n) || 0).toFixed(2); }
  }
  const escAttr = s => esc(s).replace(/\n/g, ' ');
  const outCode = (out, text, extra) => { out.innerHTML = code(text) + (extra || ''); if (text) copyBtn(out, text); };

  /* ---------- Documents and templates ---------- */

  add('invoice-generator', 'Invoice Generator', 'Build a clean printable invoice with line items, tax and totals.', {
    fields: [
      IN('Noerror Studio', 'from', 'From (name / business)'), IN('Northwind Retail Ltd', 'to', 'Bill to'),
      IN('INV-2026-0001', 'number', 'Invoice number'), IN('2026-12-19', 'date', 'Invoice date'),
      TA('Website redesign | 1 | 1500\nMonthly hosting | 3 | 25', 'items', 'Line items (description | qty | unit price)', 4),
      NUMF(10, 'tax', 'Tax rate (%)', { min: 0, max: 100, step: 0.1 }), SEL('USD', 'currency', 'Currency', ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']),
      IN('Payment due within 14 days. Thank you for your business.', 'notes', 'Notes')
    ],
    run(v, out) {
      const lines = String(v.items || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
        const parts = l.split('|').map(p => p.trim());
        const desc = parts[0] || 'Item', qty = Math.max(0, num(parts[1], 1)), price = Math.max(0, num(parts[2], 0));
        return { desc, qty, price, total: qty * price };
      });
      if (!lines.length) { out.innerHTML = err('Add at least one line item in the form: description | quantity | unit price.'); return; }
      const subtotal = lines.reduce((s, l) => s + l.total, 0), taxRate = clamp(num(v.tax, 0), 0, 100), tax = subtotal * taxRate / 100, total = subtotal + tax;
      const cur = v.currency || 'USD';
      const rowsHtml = lines.map(l => '<tr><td style="padding:8px;border-bottom:1px solid #e2e8f0">' + esc(l.desc) + '</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right">' + esc(l.qty) + '</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right">' + esc(money(l.price, cur)) + '</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right">' + esc(money(l.total, cur)) + '</td></tr>').join('');
      const html = '<!doctype html><html><head><meta charset="utf-8"><title>Invoice ' + esc(v.number) + '</title></head><body style="font-family:system-ui,sans-serif;color:#0f172a;max-width:760px;margin:24px auto;padding:0 16px">' +
        '<h1 style="margin:0 0 4px">Invoice</h1><p style="margin:0 0 18px;color:#475569">' + esc(v.number) + ' · ' + esc(v.date) + '</p>' +
        '<div style="display:flex;gap:24px;flex-wrap:wrap;margin-bottom:18px"><div><strong>From</strong><br>' + esc(v.from).replace(/\n/g, '<br>') + '</div><div><strong>Bill to</strong><br>' + esc(v.to).replace(/\n/g, '<br>') + '</div></div>' +
        '<table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:8px;border-bottom:2px solid #0f172a">Description</th><th style="text-align:right;padding:8px;border-bottom:2px solid #0f172a">Qty</th><th style="text-align:right;padding:8px;border-bottom:2px solid #0f172a">Unit price</th><th style="text-align:right;padding:8px;border-bottom:2px solid #0f172a">Amount</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
        '<div style="margin-top:14px;margin-left:auto;width:260px;max-width:100%">' +
        '<div style="display:flex;justify-content:space-between;padding:4px 0"><span>Subtotal</span><span>' + esc(money(subtotal, cur)) + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;padding:4px 0"><span>Tax (' + r2(taxRate) + '%)</span><span>' + esc(money(tax, cur)) + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;padding:8px 0;border-top:2px solid #0f172a;font-weight:700;font-size:1.1em"><span>Total</span><span>' + esc(money(total, cur)) + '</span></div></div>' +
        (v.notes ? '<p style="margin-top:24px;color:#475569;font-size:14px">' + esc(v.notes).replace(/\n/g, '<br>') + '</p>' : '') + '</body></html>';
      const summary = 'Invoice ' + v.number + ' — Total: ' + money(total, cur);
      out.innerHTML = '<div class="out" style="padding:18px;overflow:auto"><div style="font-family:system-ui,sans-serif;color:#0f172a">' +
        '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px"><div><strong style="font-size:20px">Invoice</strong><div style="color:#475569;font-size:13px">' + esc(v.number) + ' · ' + esc(v.date) + '</div></div><div style="font-size:13px;color:#475569;text-align:right">From: ' + esc(v.from) + '<br>To: ' + esc(v.to) + '</div></div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr><th style="text-align:left;padding:6px;border-bottom:1px solid #cbd5e1">Description</th><th style="text-align:right;padding:6px;border-bottom:1px solid #cbd5e1">Qty</th><th style="text-align:right;padding:6px;border-bottom:1px solid #cbd5e1">Price</th><th style="text-align:right;padding:6px;border-bottom:1px solid #cbd5e1">Amount</th></tr></thead><tbody>' +
        lines.map(l => '<tr><td style="padding:6px;border-bottom:1px solid #e2e8f0">' + esc(l.desc) + '</td><td style="padding:6px;text-align:right">' + esc(l.qty) + '</td><td style="padding:6px;text-align:right">' + esc(money(l.price, cur)) + '</td><td style="padding:6px;text-align:right">' + esc(money(l.total, cur)) + '</td></tr>').join('') +
        '</tbody></table><div style="margin-top:10px;font-size:14px;text-align:right"><div>Subtotal: ' + esc(money(subtotal, cur)) + '</div><div>Tax (' + r2(taxRate) + '%): ' + esc(money(tax, cur)) + '</div><div style="font-weight:700;font-size:16px">Total: ' + esc(money(total, cur)) + '</div></div></div></div>' +
        code(html);
      copyBtn(out, html);
      const dl = document.createElement('button'); dl.type = 'button'; dl.className = 'btn ghost'; dl.textContent = 'Download invoice HTML';
      dl.addEventListener('click', () => NT.download((String(v.number || 'invoice').replace(/[^\w.-]+/g, '_')) + '.html', html, 'text/html'));
      out.appendChild(dl);
      void summary;
    }
  });
  add('receipt-generator', 'Receipt Generator', 'Create a simple itemised receipt ready to print or save as HTML.', {
    fields: [IN('Noerror Mart', 'store', 'Store name'), IN('RCPT-1042', 'number', 'Receipt number'), IN('2026-12-19 10:30', 'date', 'Date / time'), TA('Coffee beans 500g | 1 | 12.50\nPaper filters | 2 | 4.00', 'items', 'Items (name | qty | price)', 4), NUMF(8, 'tax', 'Tax (%)', { min: 0, max: 100, step: 0.1 }), SEL('Card', 'payment', 'Payment method', ['Card', 'Cash', 'Bank transfer', 'Mobile wallet']), IN('Thank you for shopping with us!', 'footer', 'Footer note')],
    run(v, out) {
      const items = String(v.items || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); return { name: p[0] || 'Item', qty: Math.max(0, num(p[1], 1)), price: Math.max(0, num(p[2], 0)) }; });
      if (!items.length) { out.innerHTML = err('Add items as: name | quantity | price.'); return; }
      const sub = items.reduce((s, it) => s + it.qty * it.price, 0), tax = sub * clamp(num(v.tax, 0), 0, 100) / 100, total = sub + tax, cur = 'USD';
      const html = '<!doctype html><html><head><meta charset="utf-8"><title>Receipt ' + esc(v.number) + '</title></head><body style="font-family:ui-monospace,monospace;max-width:380px;margin:24px auto;padding:16px;border:1px dashed #94a3b8;color:#0f172a">' +
        '<h1 style="font-size:18px;text-align:center;margin-top:0">' + esc(v.store) + '</h1><div style="font-size:12px;text-align:center;margin-bottom:12px">' + esc(v.number) + ' · ' + esc(v.date) + '</div>' +
        items.map(it => '<div style="display:flex;justify-content:space-between;font-size:13px;padding:2px 0"><span>' + esc(it.name) + ' × ' + esc(it.qty) + '</span><span>' + esc(money(it.qty * it.price, cur)) + '</span></div>').join('') +
        '<hr style="border:none;border-top:1px dashed #94a3b8;margin:10px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>Subtotal</span><span>' + esc(money(sub, cur)) + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:13px"><span>Tax</span><span>' + esc(money(tax, cur)) + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;font-weight:700;font-size:15px;margin-top:6px"><span>Total (' + esc(v.payment) + ')</span><span>' + esc(money(total, cur)) + '</span></div>' +
        '<hr style="border:none;border-top:1px dashed #94a3b8;margin:10px 0"><div style="font-size:12px;text-align:center">' + esc(v.footer) + '</div></body></html>';
      out.innerHTML = '<div class="out" style="padding:16px"><div style="font-family:ui-monospace,monospace;max-width:340px;margin:0 auto;padding:14px;border:1px dashed #94a3b8;color:#0f172a;background:#fff">' +
        '<div style="font-size:16px;font-weight:700;text-align:center">' + esc(v.store) + '</div><div style="font-size:12px;text-align:center;color:#475569;margin-bottom:8px">' + esc(v.number) + ' · ' + esc(v.date) + '</div>' +
        items.map(it => '<div style="display:flex;justify-content:space-between;font-size:13px;padding:2px 0"><span>' + esc(it.name) + ' × ' + esc(it.qty) + '</span><span>' + esc(money(it.qty * it.price, cur)) + '</span></div>').join('') +
        '<div style="border-top:1px dashed #94a3b8;margin:8px 0;padding-top:6px;font-size:13px"><div style="display:flex;justify-content:space-between"><span>Subtotal</span><span>' + esc(money(sub, cur)) + '</span></div><div style="display:flex;justify-content:space-between"><span>Tax</span><span>' + esc(money(tax, cur)) + '</span></div><div style="display:flex;justify-content:space-between;font-weight:700;font-size:15px;margin-top:4px"><span>Total (' + esc(v.payment) + ')</span><span>' + esc(money(total, cur)) + '</span></div></div>' +
        '<div style="font-size:12px;text-align:center;color:#475569">' + esc(v.footer) + '</div></div></div>' + code(html);
      copyBtn(out, html);
    }
  });
  add('purchase-order-generator', 'Purchase Order Generator', 'Generate a purchase order with supplier details, items and terms.', {
    fields: [IN('Noerror Tools LLC', 'buyer', 'Buyer'), IN('Acme Supplies Inc.', 'supplier', 'Supplier'), IN('PO-2026-0042', 'po', 'PO number'), IN('2026-12-19', 'date', 'Order date'), IN('Net 30', 'terms', 'Payment terms'), TA('A4 copy paper | 10 boxes | 6.50\nBlack toner cartridge | 2 | 49.00', 'items', 'Items (description | qty | unit price)', 4), SEL('USD', 'currency', 'Currency', ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'])],
    run(v, out) {
      const items = String(v.items || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); return { desc: p[0] || 'Item', qty: Math.max(0, num(p[1], 1)), price: Math.max(0, num(p[2], 0)) }; });
      if (!items.length) { out.innerHTML = err('Add items as: description | quantity | unit price.'); return; }
      const cur = v.currency || 'USD', total = items.reduce((s, it) => s + it.qty * it.price, 0);
      const html = '<!doctype html><html><head><meta charset="utf-8"><title>Purchase Order ' + esc(v.po) + '</title></head><body style="font-family:system-ui,sans-serif;color:#0f172a;max-width:760px;margin:24px auto;padding:0 16px">' +
        '<h1 style="margin:0 0 4px">Purchase Order</h1><p style="margin:0 0 18px;color:#475569">' + esc(v.po) + ' · ' + esc(v.date) + '</p>' +
        '<div style="display:flex;gap:24px;flex-wrap:wrap;margin-bottom:18px"><div><strong>Buyer</strong><br>' + esc(v.buyer) + '</div><div><strong>Supplier</strong><br>' + esc(v.supplier) + '</div><div><strong>Terms</strong><br>' + esc(v.terms) + '</div></div>' +
        '<table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:8px;border-bottom:2px solid #0f172a">Description</th><th style="text-align:right;padding:8px;border-bottom:2px solid #0f172a">Qty</th><th style="text-align:right;padding:8px;border-bottom:2px solid #0f172a">Unit price</th><th style="text-align:right;padding:8px;border-bottom:2px solid #0f172a">Amount</th></tr></thead><tbody>' +
        items.map(it => '<tr><td style="padding:8px;border-bottom:1px solid #e2e8f0">' + esc(it.desc) + '</td><td style="padding:8px;text-align:right">' + esc(it.qty) + '</td><td style="padding:8px;text-align:right">' + esc(money(it.price, cur)) + '</td><td style="padding:8px;text-align:right">' + esc(money(it.qty * it.price, cur)) + '</td></tr>').join('') +
        '</tbody></table><div style="text-align:right;font-weight:700;font-size:18px;margin-top:12px">Total: ' + esc(money(total, cur)) + '</div>' +
        '<p style="margin-top:24px;color:#475569;font-size:13px">Authorised by: ' + esc(v.buyer) + '</p></body></html>';
      outCode(out, html, NT.kv([['PO number', v.po], ['Supplier', v.supplier], ['Line items', items.length], ['Total', money(total, cur)]]));
    }
  });
  add('quote-generator', 'Quote Generator', 'Create a client-ready price quote with validity and scope notes.', {
    fields: [IN('Noerror Studio', 'from', 'From'), IN('Acme Corp', 'to', 'Client'), IN('Q-2026-018', 'number', 'Quote number'), IN('2026-12-19', 'date', 'Date'), IN('30', 'validity', 'Valid for (days)'), TA('Brand identity design | 1 | 2400\nLanding page build | 1 | 1800', 'items', 'Items (description | qty | price)', 4), NUMF(0, 'discount', 'Discount (%)', { min: 0, max: 100, step: 0.5 }), SEL('USD', 'currency', 'Currency', ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']), IN('Includes two revision rounds. 50% deposit due on acceptance.', 'notes', 'Terms / notes')],
    run(v, out) {
      const items = String(v.items || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); return { desc: p[0] || 'Item', qty: Math.max(0, num(p[1], 1)), price: Math.max(0, num(p[2], 0)) }; });
      if (!items.length) { out.innerHTML = err('Add quote lines as: description | quantity | price.'); return; }
      const cur = v.currency || 'USD', gross = items.reduce((s, it) => s + it.qty * it.price, 0), disc = clamp(num(v.discount, 0), 0, 100), total = gross * (1 - disc / 100);
      const html = '<!doctype html><html><head><meta charset="utf-8"><title>Quote ' + esc(v.number) + '</title></head><body style="font-family:system-ui,sans-serif;color:#0f172a;max-width:760px;margin:24px auto;padding:0 16px">' +
        '<h1 style="margin:0 0 4px">Quotation</h1><p style="margin:0 0 18px;color:#475569">' + esc(v.number) + ' · ' + esc(v.date) + ' · valid ' + esc(v.validity) + ' days</p>' +
        '<div style="display:flex;gap:24px;flex-wrap:wrap;margin-bottom:18px"><div><strong>From</strong><br>' + esc(v.from) + '</div><div><strong>Prepared for</strong><br>' + esc(v.to) + '</div></div>' +
        '<table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:8px;border-bottom:2px solid #0f172a">Scope</th><th style="text-align:right;padding:8px;border-bottom:2px solid #0f172a">Qty</th><th style="text-align:right;padding:8px;border-bottom:2px solid #0f172a">Rate</th><th style="text-align:right;padding:8px;border-bottom:2px solid #0f172a">Amount</th></tr></thead><tbody>' +
        items.map(it => '<tr><td style="padding:8px;border-bottom:1px solid #e2e8f0">' + esc(it.desc) + '</td><td style="padding:8px;text-align:right">' + esc(it.qty) + '</td><td style="padding:8px;text-align:right">' + esc(money(it.price, cur)) + '</td><td style="padding:8px;text-align:right">' + esc(money(it.qty * it.price, cur)) + '</td></tr>').join('') +
        '</tbody></table><div style="text-align:right;margin-top:12px">' + (disc ? '<div>Discount (' + r2(disc) + '%): ' + esc(money(gross - total, cur)) + '</div>' : '') + '<div style="font-weight:700;font-size:18px">Total: ' + esc(money(total, cur)) + '</div></div>' +
        (v.notes ? '<p style="margin-top:22px;color:#475569;font-size:13px">' + esc(v.notes).replace(/\n/g, '<br>') + '</p>' : '') + '</body></html>';
      outCode(out, html, NT.kv([['Quote', v.number], ['Client', v.to], ['Subtotal', money(gross, cur)], ['Discount', r2(disc) + '%'], ['Total', money(total, cur)]]));
    }
  });
  add('email-signature-generator', 'Email Signature Generator', 'Create a clean HTML email signature with contact details.', {
    fields: [IN('Alex Morgan', 'name', 'Full name'), IN('Product Designer', 'title', 'Job title'), IN('Noerror Studio', 'company', 'Company'), IN('alex@example.com', 'email', 'Email'), IN('+1 555 010 2040', 'phone', 'Phone'), IN('https://example.com', 'site', 'Website'), COLOR('#3b82f6', 'accent', 'Accent colour'), CHK(true, 'divider', 'Show accent bar')],
    run(v, out) {
      const c = safeColor(v.accent, '#3b82f6'), site = /^https?:\/\//i.test(String(v.site || '')) ? String(v.site) : '';
      const html = '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1f2937"><tr>' +
        (v.divider ? '<td style="padding-right:14px;border-left:4px solid ' + c + '"></td>' : '') +
        '<td><div style="font-size:16px;font-weight:700;color:#111827">' + esc(v.name) + '</div>' +
        '<div style="font-size:13px;color:#4b5563;margin-bottom:8px">' + esc(v.title) + (v.company ? ' · ' + esc(v.company) : '') + '</div>' +
        '<div style="font-size:13px;line-height:1.6">' +
        (v.email ? '<div>Email: <a href="mailto:' + escAttr(v.email) + '" style="color:' + c + ';text-decoration:none">' + esc(v.email) + '</a></div>' : '') +
        (v.phone ? '<div>Phone: ' + esc(v.phone) + '</div>' : '') +
        (site ? '<div>Web: <a href="' + escAttr(site) + '" style="color:' + c + ';text-decoration:none">' + esc(site.replace(/^https?:\/\//i, '')) + '</a></div>' : '') +
        '</div></td></tr></table>';
      out.innerHTML = '<div class="out" style="padding:18px;background:#f8fafc;overflow:auto">' + html + '</div>' + code(html);
      copyBtn(out, html);
    }
  });
  add('vcard-generator', 'vCard Generator', 'Generate a vCard 3.0 contact card for import into phones and address books.', {
    fields: [IN('Alex', 'first', 'First name'), IN('Morgan', 'last', 'Last name'), IN('Noerror Studio', 'org', 'Organisation'), IN('Product Designer', 'title', 'Title'), IN('+15550102040', 'phone', 'Phone'), IN('alex@example.com', 'email', 'Email'), IN('https://example.com', 'site', 'Website'), IN('221B Baker Street, London', 'address', 'Address')],
    run(v, out) {
      const escv = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
      const lines = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + escv(v.last) + ';' + escv(v.first) + ';;;', 'FN:' + escv((String(v.first || '').trim() + ' ' + String(v.last || '').trim()).trim())];
      if (v.org) lines.push('ORG:' + escv(v.org));
      if (v.title) lines.push('TITLE:' + escv(v.title));
      if (v.phone) lines.push('TEL;TYPE=CELL:' + escv(v.phone));
      if (v.email) lines.push('EMAIL;TYPE=INTERNET:' + escv(v.email));
      if (v.site) lines.push('URL:' + escv(v.site));
      if (v.address) lines.push('ADR;TYPE=WORK:;;' + escv(v.address) + ';;;;');
      lines.push('END:VCARD');
      const text = lines.join('\r\n');
      if (!String(v.first || '').trim() && !String(v.last || '').trim()) { out.innerHTML = err('Enter at least a first or last name.'); return; }
      outCode(out, text, NT.kv([['Name', (v.first + ' ' + v.last).trim()], ['Organisation', v.org || '—'], ['Email', v.email || '—'], ['Phone', v.phone || '—']]));
    }
  });
  add('meeting-agenda-generator', 'Meeting Agenda Generator', 'Turn a list of topics and times into a structured meeting agenda.', {
    fields: [IN('Weekly Product Sync', 'title', 'Meeting title'), IN('2026-12-21 10:00', 'when', 'Date and time'), IN('Alex, Sam, Priya', 'attendees', 'Attendees'), NUMF(45, 'duration', 'Duration (minutes)', { min: 5, max: 480 }), TA('Project status update | 10\nDesign review | 15\nBlockers and risks | 10\nNext steps | 10', 'topics', 'Topics (topic | minutes)', 5), IN('Notes doc and decisions log', 'notes', 'Notes / location')],
    run(v, out) {
      const topics = String(v.topics || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); return { name: p[0] || 'Topic', mins: Math.max(1, Math.round(num(p[1], 5))) }; });
      if (!topics.length) { out.innerHTML = err('Add agenda topics as: topic | minutes.'); return; }
      const totalMin = topics.reduce((s, t) => s + t.mins, 0), start = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})/.exec(String(v.when || ''));
      let cursor = 0, clock = start ? (parseInt(start[2], 10) * 60 + parseInt(start[3], 10)) : 0;
      const timeLabel = m => { if (!start) return 'T+' + m + 'm'; const h = Math.floor((clock + m) / 60) % 24, mm = (clock + m) % 60; return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
      const lines = ['# ' + v.title, '', '**When:** ' + v.when + '  ', '**Attendees:** ' + v.attendees + '  ', '**Total time:** ' + totalMin + ' minutes (planned ' + v.duration + ' min)', '', '| Time | Topic | Minutes |', '| --- | --- | --- |'];
      for (const t of topics) { lines.push('| ' + timeLabel(cursor) + ' | ' + t.name + ' | ' + t.mins + ' |'); cursor += t.mins; }
      lines.push('', '**Notes:** ' + v.notes, '', '## Decisions and action items', '- [ ] ');
      outCode(out, lines.join('\n'), NT.kv([['Topics', topics.length], ['Scheduled', totalMin + ' min'], ['Allocated', Math.max(0, num(v.duration, 0)) + ' min'], ['Over / under', (totalMin - num(v.duration, 0)) > 0 ? '+' + (totalMin - num(v.duration, 0)) + ' min over' : (num(v.duration, 0) - totalMin) + ' min spare']]));
    }
  });
  add('business-card-generator', 'Business Card Generator', 'Preview a compact digital business card and copy its HTML/CSS.', {
    fields: [IN('Alex Morgan', 'name', 'Name'), IN('Product Designer', 'title', 'Title'), IN('Noerror Studio', 'company', 'Company'), IN('alex@example.com', 'email', 'Email'), IN('+1 555 010 2040', 'phone', 'Phone'), IN('https://example.com', 'site', 'Website'), COLOR('#0f172a', 'bg', 'Card background'), COLOR('#ffffff', 'fg', 'Text colour'), COLOR('#3b82f6', 'accent', 'Accent')],
    run(v, out) {
      const bg = safeColor(v.bg, '#0f172a'), fg = safeColor(v.fg, '#ffffff'), ac = safeColor(v.accent, '#3b82f6');
      const css = '.card {\n  width: 340px;\n  max-width: 100%;\n  padding: 22px;\n  border-radius: 14px;\n  background: ' + bg + ';\n  color: ' + fg + ';\n  font-family: system-ui, sans-serif;\n  box-sizing: border-box;\n}\n.card .bar { width: 44px; height: 4px; border-radius: 2px; background: ' + ac + '; margin-bottom: 14px; }\n.card h2 { margin: 0 0 2px; font-size: 20px; }\n.card p { margin: 0 0 12px; opacity: .78; font-size: 13px; }\n.card small { display: block; font-size: 12px; opacity: .88; line-height: 1.7; }';
      const html = '<div class="card"><div class="bar"></div><h2>' + esc(v.name) + '</h2><p>' + esc(v.title) + ' · ' + esc(v.company) + '</p><small>' + esc(v.email) + '<br>' + esc(v.phone) + '<br>' + esc(v.site) + '</small></div>';
      out.innerHTML = '<div class="out" style="padding:20px;background:#e2e8f0;display:flex;justify-content:center"><style>' + css + '</style>' + html + '</div>' + code(html + '\n\n<style>\n' + css + '\n</style>');
      copyBtn(out, html + '\n\n<style>\n' + css + '\n</style>');
    }
  });
  add('business-letter-generator', 'Business Letter Generator', 'Fill a standard formal business letter template and copy the plain text.', {
    fields: [IN('Noerror Studio, 12 Market Street, London', 'sender', 'Sender address'), IN('2026-12-19', 'date', 'Date'), IN('Ms Priya Shah\nAcme Corp\n88 Harbour Road', 'recipient', 'Recipient (one line per row)'), IN('Re: Project proposal', 'subject', 'Subject'), IN('Dear Ms Shah,', 'salutation', 'Salutation'), TA('Thank you for meeting with us last week. Following our discussion, we are pleased to confirm the scope and timeline for the upcoming project.\n\nPlease find the proposal attached for your review. We would welcome your feedback by the end of the month and are happy to arrange a follow-up call at your convenience.', 'body', 'Letter body', 8), IN('Yours sincerely,\nAlex Morgan\nNoerror Studio', 'closing', 'Sign-off')],
    run(v, out) {
      const text = [v.sender, '', v.date, '', v.recipient, '', v.subject, '', v.salutation, '', v.body, '', v.closing].join('\n');
      outCode(out, text.replace(/\n{3,}/g, '\n\n'));
    }
  });

  /* ---------- Finance and pricing calculators ---------- */

  add('profit-margin-calculator', 'Profit Margin Calculator', 'Find gross profit, margin percentage and markup from cost and selling price.', {
    fields: [NUMF(60, 'cost', 'Cost', { min: 0, max: 1e9, step: 0.01 }), NUMF(100, 'price', 'Selling price', { min: 0, max: 1e9, step: 0.01 })],
    run(v, out) {
      const cost = Math.max(0, num(v.cost, 0)), price = Math.max(0, num(v.price, 0));
      if (price <= 0) { out.innerHTML = err('Selling price must be greater than zero.'); return; }
      const profit = price - cost, margin = profit / price * 100, markup = cost > 0 ? profit / cost * 100 : null;
      out.innerHTML = NT.kv([['Profit per unit', money(profit)], ['Profit margin', r2(margin) + '%'], ['Markup on cost', markup == null ? 'n/a (zero cost)' : r2(markup) + '%'], ['Status', profit < 0 ? 'Selling at a loss' : profit === 0 ? 'Break-even' : 'Profitable']]);
    }
  });
  add('markup-calculator', 'Markup Calculator', 'Calculate selling price and margin from cost plus a markup percentage.', {
    fields: [NUMF(60, 'cost', 'Cost', { min: 0, max: 1e9, step: 0.01 }), NUMF(40, 'markup', 'Markup (%)', { min: 0, max: 10000, step: 0.5 })],
    run(v, out) {
      const cost = Math.max(0, num(v.cost, 0)), mk = Math.max(0, num(v.markup, 0)), price = cost * (1 + mk / 100), profit = price - cost, margin = price > 0 ? profit / price * 100 : 0;
      out.innerHTML = NT.kv([['Selling price', money(price)], ['Profit per unit', money(profit)], ['Resulting margin', r2(margin) + '%'], ['Formula', money(cost) + ' × (1 + ' + r2(mk) + '%)']]);
    }
  });
  add('break-even-calculator', 'Break-Even Calculator', 'Find the units and revenue needed to cover fixed costs and variable costs.', {
    fields: [NUMF(5000, 'fixed', 'Fixed costs', { min: 0, max: 1e12, step: 10 }), NUMF(25, 'variable', 'Variable cost per unit', { min: 0, max: 1e9, step: 0.01 }), NUMF(40, 'price', 'Price per unit', { min: 0, max: 1e9, step: 0.01 })],
    run(v, out) {
      const fixed = Math.max(0, num(v.fixed, 0)), vc = Math.max(0, num(v.variable, 0)), price = Math.max(0, num(v.price, 0));
      if (price <= vc) { out.innerHTML = err('Price per unit must be higher than variable cost per unit to break even.'); return; }
      const contrib = price - vc, units = fixed / contrib, revenue = units * price;
      out.innerHTML = NT.kv([['Contribution margin / unit', money(contrib)], ['Break-even units', Math.ceil(units) + ' units'], ['Break-even revenue', money(revenue)], ['Exact units', r2(units)]]);
    }
  });
  add('roi-calculator', 'ROI Calculator', 'Calculate return on investment and annualised ROI over a holding period.', {
    fields: [NUMF(10000, 'invested', 'Amount invested', { min: 0, max: 1e12, step: 100 }), NUMF(14500, 'returned', 'Final value / return', { min: 0, max: 1e12, step: 100 }), NUMF(3, 'years', 'Years held', { min: 0, max: 100, step: 0.5 })],
    run(v, out) {
      const inv = Math.max(0, num(v.invested, 0)), ret = num(v.returned, 0), yrs = Math.max(0, num(v.years, 0));
      if (inv <= 0) { out.innerHTML = err('Amount invested must be greater than zero.'); return; }
      const gain = ret - inv, roi = gain / inv * 100, annual = yrs > 0 && ret > 0 && inv > 0 ? (Math.pow(ret / inv, 1 / yrs) - 1) * 100 : null;
      out.innerHTML = NT.kv([['Net gain / loss', money(gain)], ['ROI', r2(roi) + '%'], ['Annualised return (CAGR)', annual == null ? 'n/a' : r2(annual) + '%'], ['Multiple', r2(ret / inv) + '×']]);
    }
  });
  add('cagr-calculator', 'CAGR Calculator', 'Compute compound annual growth rate between a starting and ending value.', {
    fields: [NUMF(1000, 'start', 'Starting value', { min: 0.01, max: 1e12 }), NUMF(2500, 'end', 'Ending value', { min: 0, max: 1e12 }), NUMF(5, 'years', 'Number of years', { min: 0.1, max: 100, step: 0.5 })],
    run(v, out) {
      const start = num(v.start, 0), end = num(v.end, 0), yrs = num(v.years, 0);
      if (start <= 0 || end < 0 || yrs <= 0) { out.innerHTML = err('Start value and years must be greater than zero, and end value cannot be negative.'); return; }
      const cagr = (Math.pow(end / start, 1 / yrs) - 1) * 100, total = (end / start - 1) * 100;
      out.innerHTML = NT.kv([['CAGR', r2(cagr) + '% per year'], ['Total growth', r2(total) + '%'], ['Growth multiple', r2(end / start) + '×'], ['Period', yrs + ' years']]);
    }
  });
  add('compound-interest-calculator', 'Compound Interest Calculator', 'Project investment growth with compounding frequency and regular contributions.', {
    fields: [NUMF(10000, 'principal', 'Starting principal', { min: 0, max: 1e12, step: 100 }), NUMF(7, 'rate', 'Annual interest rate (%)', { min: 0, max: 100, step: 0.1 }), NUMF(10, 'years', 'Years', { min: 0, max: 80, step: 0.5 }), SEL('12', 'freq', 'Compounds per year', [['1', 'Annually'], ['2', 'Semi-annually'], ['4', 'Quarterly'], ['12', 'Monthly'], ['365', 'Daily']]), NUMF(100, 'monthly', 'Monthly contribution', { min: 0, max: 1e9, step: 10 })],
    run(v, out) {
      const p = Math.max(0, num(v.principal, 0)), r = Math.max(0, num(v.rate, 0)) / 100, t = Math.max(0, num(v.years, 0)), n = parseInt(v.freq, 10) || 12, pm = Math.max(0, num(v.monthly, 0));
      const fv = p * Math.pow(1 + r / n, n * t) + pm * 12 * (Math.pow(1 + r / n, n * t) - 1) / (r / n || 1) / 12 * (r > 0 ? 1 : 1);
      const fvP = p * Math.pow(1 + r / n, n * t);
      const iRate = Math.pow(1 + r / n, n / 12) - 1, months = Math.round(t * 12);
      const fvAnn = iRate > 0 ? pm * ((Math.pow(1 + iRate, months) - 1) / iRate) : pm * months;
      const total = fvP + fvAnn, contributed = p + pm * months, interest = total - contributed;
      void fv;
      out.innerHTML = NT.kv([['Future value', money(total)], ['Total contributed', money(contributed)], ['Interest earned', money(interest)], ['Growth', contributed > 0 ? r2((total / contributed - 1) * 100) + '%' : '—'], ['Effective annual rate', r2((Math.pow(1 + r / n, n) - 1) * 100) + '%']]);
    }
  });
  add('simple-interest-calculator', 'Simple Interest Calculator', 'Calculate simple interest and total repayment on a principal.', {
    fields: [NUMF(5000, 'principal', 'Principal', { min: 0, max: 1e12, step: 100 }), NUMF(6, 'rate', 'Annual rate (%)', { min: 0, max: 100, step: 0.1 }), NUMF(3, 'years', 'Years', { min: 0, max: 100, step: 0.25 })],
    run(v, out) {
      const p = Math.max(0, num(v.principal, 0)), r = Math.max(0, num(v.rate, 0)) / 100, t = Math.max(0, num(v.years, 0)), interest = p * r * t;
      out.innerHTML = NT.kv([['Interest', money(interest)], ['Total amount', money(p + interest)], ['Monthly equivalent', money((p + interest) / Math.max(1, t * 12))], ['Formula', 'P × R × T']]);
    }
  });
  add('savings-goal-calculator', 'Savings Goal Calculator', 'Work out the monthly saving needed to hit a future goal with returns.', {
    fields: [NUMF(20000, 'goal', 'Savings goal', { min: 0, max: 1e12, step: 100 }), NUMF(2000, 'current', 'Current savings', { min: 0, max: 1e12, step: 100 }), NUMF(4, 'rate', 'Expected annual return (%)', { min: 0, max: 50, step: 0.1 }), NUMF(5, 'years', 'Years to goal', { min: 0, max: 80, step: 0.5 })],
    run(v, out) {
      const goal = Math.max(0, num(v.goal, 0)), current = Math.max(0, num(v.current, 0)), r = Math.max(0, num(v.rate, 0)) / 100, t = Math.max(0, num(v.years, 0));
      if (goal <= current) { outCode(out, money(0) + ' per month', NT.kv([['Status', 'Goal already covered by current savings'], ['Surplus', money(current - goal)]])); return; }
      const months = Math.round(t * 12), i = Math.pow(1 + r, 1 / 12) - 1;
      const fvCurrent = current * Math.pow(1 + i, months), shortfall = goal - fvCurrent;
      let need = shortfall / Math.max(1, months);
      if (i > 0) need = shortfall * i / (Math.pow(1 + i, months) - 1);
      out.innerHTML = NT.kv([['Monthly saving needed', money(Math.max(0, need))], ['Current savings grow to', money(fvCurrent)], ['Remaining to fund', money(Math.max(0, shortfall))], ['Months', months]]);
    }
  });
  add('inflation-calculator', 'Inflation Calculator', 'See how inflation changes the future cost and purchasing power of money.', {
    fields: [NUMF(1000, 'amount', 'Amount today', { min: 0, max: 1e12, step: 100 }), NUMF(3, 'rate', 'Average inflation (%)', { min: 0, max: 100, step: 0.1 }), NUMF(10, 'years', 'Years', { min: 0, max: 100, step: 0.5 })],
    run(v, out) {
      const amount = Math.max(0, num(v.amount, 0)), rate = Math.max(0, num(v.rate, 0)) / 100, t = Math.max(0, num(v.years, 0)), factor = Math.pow(1 + rate, t);
      const futureCost = amount * factor, power = 1 / factor * 100;
      outCode(out, money(futureCost), NT.kv([['Future cost of today\'s goods', money(futureCost)], ['Price increase', money(futureCost - amount)], ['Purchasing power of ' + money(amount), r2(power) + '%'], ['Total inflation', r2((factor - 1) * 100) + '%']]));
    }
  });
  add('salary-to-hourly', 'Salary to Hourly Converter', 'Convert an annual salary into hourly, weekly and monthly pay.', {
    fields: [NUMF(65000, 'salary', 'Annual salary', { min: 0, max: 1e9, step: 1000 }), NUMF(40, 'hours', 'Hours per week', { min: 1, max: 168, step: 0.5 }), NUMF(52, 'weeks', 'Paid weeks per year', { min: 1, max: 52 })],
    run(v, out) {
      const salary = Math.max(0, num(v.salary, 0)), hours = Math.max(1, num(v.hours, 40)), weeks = clamp(num(v.weeks, 52), 1, 52), annualHours = hours * weeks;
      outCode(out, money(salary / annualHours) + ' per hour', NT.kv([['Hourly', money(salary / annualHours)], ['Weekly', money(salary / weeks)], ['Biweekly', money(salary / (weeks / 2))], ['Monthly', money(salary / 12)], ['Working hours / year', r2(annualHours)]]));
    }
  });
  add('hourly-to-salary', 'Hourly to Salary Converter', 'Convert an hourly rate into weekly, monthly and annual income.', {
    fields: [NUMF(32, 'rate', 'Hourly rate', { min: 0, max: 100000, step: 0.5 }), NUMF(40, 'hours', 'Hours per week', { min: 1, max: 168, step: 0.5 }), NUMF(52, 'weeks', 'Weeks per year', { min: 1, max: 52 })],
    run(v, out) {
      const rate = Math.max(0, num(v.rate, 0)), hours = Math.max(1, num(v.hours, 40)), weeks = clamp(num(v.weeks, 52), 1, 52), annual = rate * hours * weeks;
      outCode(out, money(annual) + ' per year', NT.kv([['Annual', money(annual)], ['Monthly', money(annual / 12)], ['Biweekly', money(rate * hours * 2)], ['Weekly', money(rate * hours)], ['Daily (8h)', money(rate * 8)]]));
    }
  });
  add('freelance-rate-calculator', 'Freelance Rate Calculator', 'Set an hourly freelance rate from target income, billable hours and business costs.', {
    fields: [NUMF(80000, 'income', 'Target take-home income', { min: 0, max: 1e9, step: 1000 }), NUMF(25, 'billable', 'Billable hours per week', { min: 1, max: 80, step: 0.5 }), NUMF(4, 'weeksOff', 'Weeks off per year', { min: 0, max: 30 }), NUMF(10000, 'expenses', 'Annual business expenses', { min: 0, max: 1e9, step: 500 }), NUMF(25, 'tax', 'Tax rate to cover (%)', { min: 0, max: 80, step: 1 })],
    run(v, out) {
      const income = Math.max(0, num(v.income, 0)), hours = Math.max(1, num(v.billable, 25)), weeks = 52 - clamp(num(v.weeksOff, 0), 0, 30), expenses = Math.max(0, num(v.expenses, 0)), tax = clamp(num(v.tax, 0), 0, 80) / 100;
      const annualHours = hours * weeks, preTax = (income + expenses) / (1 - tax), rate = preTax / annualHours;
      outCode(out, money(rate) + ' per hour', NT.kv([['Hourly rate', money(rate)], ['Day rate (8 billable hours)', money(rate * 8)], ['Working weeks', weeks], ['Billable hours / year', r2(annualHours)], ['Revenue target before tax', money(preTax)]]));
    }
  });
  add('meeting-cost-calculator', 'Meeting Cost Calculator', 'Estimate what a meeting costs in staff time.', {
    fields: [NUMF(5, 'attendees', 'Attendees', { min: 1, max: 100 }), NUMF(45, 'hourly', 'Average hourly cost per person', { min: 0, max: 10000, step: 1 }), NUMF(30, 'minutes', 'Meeting length (minutes)', { min: 1, max: 600 })],
    run(v, out) {
      const att = clamp(num(v.attendees, 1), 1, 100), rate = Math.max(0, num(v.hourly, 0)), mins = Math.max(1, num(v.minutes, 30));
      const cost = att * rate * mins / 60, perMin = att * rate / 60;
      outCode(out, money(cost), NT.kv([['Total meeting cost', money(cost)], ['Cost per minute', money(perMin)], ['Person-hours', r2(att * mins / 60)], ['If weekly (50 weeks)', money(cost * 50)]]));
    }
  });
})();

/* Office calculators and business code generators. */
(function () {
  const add = TK.reg('Business');
  const code = TK.code, err = TK.err, esc = TK.esc, copyBtn = TK.copyBtn;
  const IN = (value, key, label, type) => ({ key: key || 'text', label: label || 'Value', type: type || 'text', value: value == null ? '' : String(value) });
  const NUMF = (value, key, label, extra) => Object.assign({ key: key || 'value', label: label || 'Value', type: 'number', value: value == null ? 0 : value, step: 1 }, extra || {});
  const SEL = (value, key, label, options) => ({ key: key || 'mode', label: label || 'Mode', type: 'select', value: value, options: options.map(o => Array.isArray(o) ? o : [o, o]) });
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 6, value: value == null ? '' : value });
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
  const num = (x, d) => { const n = Number(x); return Number.isFinite(n) ? n : (d || 0); };
  function money(n, currency) {
    const cur = /^[A-Z]{3}$/.test(String(currency || '')) ? String(currency) : 'USD';
    try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 2 }).format(Number(n) || 0); }
    catch (e) { return cur + ' ' + (Number(n) || 0).toFixed(2); }
  }
  const outCode = (out, text, extra) => { out.innerHTML = code(text) + (extra || ''); if (text) copyBtn(out, text); };

  add('unit-price-comparator', 'Unit Price Comparator', 'Compare two products by price per unit to see which is better value.', {
    fields: [NUMF(5, 'priceA', 'Product A price', { min: 0, max: 1e9, step: 0.01 }), NUMF(500, 'qtyA', 'Product A quantity', { min: 0.01, max: 1e9 }), NUMF(8, 'priceB', 'Product B price', { min: 0, max: 1e9, step: 0.01 }), NUMF(1000, 'qtyB', 'Product B quantity', { min: 0.01, max: 1e9 }), IN('g', 'unit', 'Unit label')],
    run(v, out) {
      const pa = Math.max(0, num(v.priceA, 0)), qa = Math.max(0.01, num(v.qtyA, 1)), pb = Math.max(0, num(v.priceB, 0)), qb = Math.max(0.01, num(v.qtyB, 1)), unit = String(v.unit || 'unit').slice(0, 12);
      const ua = pa / qa, ub = pb / qb, best = ua === ub ? 'Equal value' : (ua < ub ? 'Product A' : 'Product B');
      const diff = ua === ub ? 0 : Math.abs(ua - ub) / Math.max(ua, ub) * 100;
      const show = x => (x < 1 ? '$' + x.toFixed(4) : money(x)) + ' per ' + unit;
      outCode(out, best + ' is better value', NT.kv([['Product A unit price', show(ua)], ['Product B unit price', show(ub)], ['Best value', best], ['Unit price difference', r2(diff) + '%']]));
    }
  });
  add('commission-calculator', 'Commission Calculator', 'Calculate sales commission and total payout from a sale amount and rate.', {
    fields: [NUMF(12000, 'sale', 'Sale amount', { min: 0, max: 1e12, step: 100 }), NUMF(6, 'rate', 'Commission rate (%)', { min: 0, max: 100, step: 0.1 }), NUMF(2500, 'base', 'Base salary (optional)', { min: 0, max: 1e9, step: 100 })],
    run(v, out) {
      const sale = Math.max(0, num(v.sale, 0)), rate = clamp(num(v.rate, 0), 0, 100), base = Math.max(0, num(v.base, 0)), comp = sale * rate / 100;
      outCode(out, money(comp) + ' commission', NT.kv([['Commission', money(comp)], ['Sale amount', money(sale)], ['Total payout', money(base + comp)], ['Effective rate on sale', r2(rate) + '%']]));
    }
  });
  add('sales-goal-calculator', 'Sales Goal Calculator', 'Find the deals, opportunities and pipeline you need to hit a revenue target.', {
    fields: [NUMF(100000, 'target', 'Revenue target', { min: 0, max: 1e12, step: 1000 }), NUMF(2500, 'deal', 'Average deal value', { min: 0.01, max: 1e9, step: 100 }), NUMF(25, 'win', 'Win rate (%)', { min: 0.1, max: 100, step: 1 }), NUMF(200000, 'pipeline', 'Current pipeline value', { min: 0, max: 1e12, step: 1000 })],
    run(v, out) {
      const target = Math.max(0, num(v.target, 0)), deal = Math.max(0.01, num(v.deal, 1)), win = clamp(num(v.win, 0), 0.1, 100) / 100, pipe = Math.max(0, num(v.pipeline, 0));
      const deals = target / deal, opps = deals / win, pipeNeeded = opps * deal, gap = pipeNeeded - pipe;
      out.innerHTML = NT.kv([['Closed deals needed', Math.ceil(deals)], ['Opportunities needed', Math.ceil(opps)], ['Pipeline required', money(pipeNeeded)], ['Current pipeline', money(pipe)], ['Pipeline gap', gap > 0 ? money(gap) + ' short' : money(-gap) + ' surplus']]);
    }
  });
  add('cac-calculator', 'Customer Acquisition Cost Calculator', 'Work out how much it costs to acquire each new customer.', {
    fields: [NUMF(12000, 'spend', 'Sales and marketing spend', { min: 0, max: 1e12, step: 100 }), NUMF(80, 'customers', 'New customers acquired', { min: 0.01, max: 1e9 })],
    run(v, out) {
      const spend = Math.max(0, num(v.spend, 0)), cust = Math.max(0.01, num(v.customers, 1)), cac = spend / cust;
      outCode(out, money(cac) + ' per customer', NT.kv([['CAC', money(cac)], ['Total spend', money(spend)], ['New customers', r2(cust)], ['Spend per 100 customers', money(cac * 100)]]));
    }
  });
  add('ltv-calculator', 'Customer Lifetime Value Calculator', 'Estimate LTV from monthly revenue, margin, churn and compare it with CAC.', {
    fields: [NUMF(49, 'arpu', 'Monthly revenue per customer', { min: 0, max: 1e9, step: 1 }), NUMF(80, 'margin', 'Gross margin (%)', { min: 0, max: 100, step: 1 }), NUMF(4, 'churn', 'Monthly churn (%)', { min: 0.01, max: 100, step: 0.1 }), NUMF(150, 'cac', 'Customer acquisition cost', { min: 0, max: 1e9, step: 10 })],
    run(v, out) {
      const arpu = Math.max(0, num(v.arpu, 0)), margin = clamp(num(v.margin, 0), 0, 100) / 100, churn = clamp(num(v.churn, 0), 0.01, 100) / 100, cac = Math.max(0, num(v.cac, 0));
      const ltv = arpu * margin / churn, ratio = cac > 0 ? ltv / cac : null, payback = arpu * margin > 0 ? cac / (arpu * margin) : null, life = 1 / churn;
      out.innerHTML = NT.kv([['Customer lifetime value', money(ltv)], ['Average customer lifetime', r2(life) + ' months'], ['LTV : CAC ratio', ratio == null ? 'n/a' : r2(ratio) + '×'], ['CAC payback', payback == null ? 'n/a' : r2(payback) + ' months'], ['Health check', ratio == null ? '—' : ratio >= 3 ? 'Healthy (3× or more)' : ratio >= 1 ? 'Marginal' : 'Losing money on acquisition']]);
    }
  });
  add('churn-rate-calculator', 'Churn Rate Calculator', 'Calculate customer churn and retention over a period.', {
    fields: [NUMF(1000, 'start', 'Customers at start', { min: 1, max: 1e9 }), NUMF(30, 'lost', 'Customers lost', { min: 0, max: 1e9 }), NUMF(1, 'months', 'Period (months)', { min: 1, max: 120 })],
    run(v, out) {
      const start = Math.max(1, num(v.start, 1)), lost = clamp(num(v.lost, 0), 0, start), months = Math.max(1, num(v.months, 1));
      const churn = lost / start * 100 / months, retention = 100 - churn, annual = (Math.pow(1 - churn / 100, 12) - 1) * 100;
      out.innerHTML = NT.kv([['Monthly churn rate', r2(churn) + '%'], ['Retention rate', r2(retention) + '%'], ['Projected annual churn', r2(-annual) + '%'], ['Customers remaining', r2(start - lost)], ['Net revenue note', 'Use churn with ARPU to model recurring impact']]);
    }
  });
  add('conversion-rate-calculator', 'Conversion Rate Calculator', 'Measure conversion rate and optional cost per conversion.', {
    fields: [NUMF(10000, 'visitors', 'Visitors / sessions', { min: 0, max: 1e12 }), NUMF(250, 'conversions', 'Conversions', { min: 0, max: 1e12 }), NUMF(500, 'spend', 'Ad spend (optional)', { min: 0, max: 1e12, step: 10 })],
    run(v, out) {
      const visits = Math.max(0, num(v.visitors, 0)), conv = Math.max(0, num(v.conversions, 0)), spend = Math.max(0, num(v.spend, 0));
      if (visits <= 0) { out.innerHTML = err('Visitors must be greater than zero.'); return; }
      const rate = conv / visits * 100, rows = [['Conversion rate', r2(rate) + '%'], ['Conversions per 1,000 visitors', r2(rate * 10)], ['Visitors per conversion', conv > 0 ? r2(visits / conv) : '—']];
      if (spend > 0) rows.push(['Cost per conversion', conv > 0 ? money(spend / conv) : '—']);
      if (conv > visits) rows.push(['Note', 'Conversions exceed visitors — check attribution or repeat actions']);
      out.innerHTML = NT.kv(rows);
    }
  });
  add('salary-raise-calculator', 'Salary Raise Calculator', 'See the new salary and extra take-home after a percentage raise.', {
    fields: [NUMF(60000, 'salary', 'Current annual salary', { min: 0, max: 1e9, step: 1000 }), NUMF(8, 'raise', 'Raise (%)', { min: 0, max: 500, step: 0.5 })],
    run(v, out) {
      const sal = Math.max(0, num(v.salary, 0)), raise = Math.max(0, num(v.raise, 0)), inc = sal * raise / 100, next = sal + inc;
      out.innerHTML = NT.kv([['New salary', money(next)], ['Annual increase', money(inc)], ['Monthly increase', money(inc / 12)], ['New monthly salary', money(next / 12)], ['New hourly (40h × 52w)', money(next / 2080)]]);
    }
  });
  add('rent-affordability-calculator', 'Rent Affordability Calculator', 'Estimate a sensible maximum rent from gross income and a rent-to-income rule.', {
    fields: [NUMF(75000, 'income', 'Gross annual income', { min: 0, max: 1e9, step: 1000 }), NUMF(30, 'rule', 'Rent as % of gross income', { min: 10, max: 60, step: 1 })],
    run(v, out) {
      const income = Math.max(0, num(v.income, 0)), rule = clamp(num(v.rule, 30), 10, 60), monthlyIncome = income / 12, maxRent = monthlyIncome * rule / 100;
      outCode(out, money(maxRent) + ' per month', NT.kv([['Monthly gross income', money(monthlyIncome)], ['Maximum monthly rent', money(maxRent)], ['Annual rent', money(maxRent * 12)], ['Rule used', rule + '% of gross income']]));
    }
  });
  add('billable-hours-calculator', 'Billable Hours Calculator', 'Estimate billable hours and revenue from your working pattern.', {
    fields: [NUMF(8, 'hoursDay', 'Hours per day', { min: 1, max: 24, step: 0.5 }), NUMF(5, 'daysWeek', 'Days per week', { min: 1, max: 7 }), NUMF(48, 'weeks', 'Working weeks per year', { min: 1, max: 52 }), NUMF(70, 'billable', 'Billable utilisation (%)', { min: 0, max: 100 }), NUMF(80, 'rate', 'Hourly rate', { min: 0, max: 1e6, step: 5 })],
    run(v, out) {
      const hd = clamp(num(v.hoursDay, 8), 1, 24), dw = clamp(num(v.daysWeek, 5), 1, 7), wk = clamp(num(v.weeks, 48), 1, 52), util = clamp(num(v.billable, 70), 0, 100) / 100, rate = Math.max(0, num(v.rate, 0));
      const total = hd * dw * wk, billable = total * util, revenue = billable * rate;
      outCode(out, r2(billable) + ' billable hours / year', NT.kv([['Total working hours', r2(total)], ['Billable hours', r2(billable)], ['Non-billable hours', r2(total - billable)], ['Annual revenue', money(revenue)], ['Monthly average', money(revenue / 12)]]));
    }
  });
  add('employee-cost-calculator', 'Employee Cost Calculator', 'Estimate the true annual cost of an employee including benefits, tax and overhead.', {
    fields: [NUMF(70000, 'salary', 'Base salary', { min: 0, max: 1e9, step: 1000 }), NUMF(15, 'benefits', 'Benefits (%)', { min: 0, max: 100, step: 1 }), NUMF(10, 'tax', 'Employer payroll tax (%)', { min: 0, max: 100, step: 1 }), NUMF(20, 'overhead', 'Overhead and equipment (%)', { min: 0, max: 100, step: 1 })],
    run(v, out) {
      const sal = Math.max(0, num(v.salary, 0)), ben = clamp(num(v.benefits, 0), 0, 100), tax = clamp(num(v.tax, 0), 0, 100), oh = clamp(num(v.overhead, 0), 0, 100);
      const benefits = sal * ben / 100, taxes = sal * tax / 100, overhead = sal * oh / 100, total = sal + benefits + taxes + overhead;
      out.innerHTML = NT.kv([['Total annual cost', money(total)], ['Monthly cost', money(total / 12)], ['Benefits', money(benefits)], ['Employer taxes', money(taxes)], ['Overhead', money(overhead)], ['Cost multiplier', r2(total / Math.max(1, sal)) + '× salary']]);
    }
  });
  add('runway-calculator', 'Startup Runway Calculator', 'Calculate how many months of cash remain given burn and revenue.', {
    fields: [NUMF(120000, 'cash', 'Cash in bank', { min: 0, max: 1e12, step: 1000 }), NUMF(15000, 'burn', 'Monthly expenses', { min: 0, max: 1e12, step: 500 }), NUMF(5000, 'revenue', 'Monthly revenue', { min: 0, max: 1e12, step: 500 })],
    run(v, out) {
      const cash = Math.max(0, num(v.cash, 0)), burn = Math.max(0, num(v.burn, 0)), rev = Math.max(0, num(v.revenue, 0)), net = burn - rev;
      if (net <= 0) { outCode(out, 'Profitable / cash-flow positive', NT.kv([['Monthly net cash flow', money(-net) + ' positive'], ['Runway', 'No burn — cash grows each month'], ['Cash in bank', money(cash)]])); return; }
      const months = cash / net;
      outCode(out, r2(months) + ' months of runway', NT.kv([['Net monthly burn', money(net)], ['Runway', r2(months) + ' months'], ['Cash in bank', money(cash)], ['If net burn grows 10% / month', r2(Math.log(1 + cash * 0.1 / net) / Math.log(1.1)) + ' months est.']]));
    }
  });
  add('down-payment-calculator', 'Down Payment & Mortgage Calculator', 'Calculate a home down payment, loan amount, monthly payment and total interest.', {
    fields: [NUMF(400000, 'price', 'Home price', { min: 0, max: 1e12, step: 1000 }), NUMF(20, 'down', 'Down payment (%)', { min: 0, max: 100, step: 0.5 }), NUMF(6.5, 'rate', 'Annual interest rate (%)', { min: 0, max: 50, step: 0.05 }), NUMF(30, 'years', 'Loan term (years)', { min: 1, max: 50 })],
    run(v, out) {
      const price = Math.max(0, num(v.price, 0)), dp = clamp(num(v.down, 0), 0, 100), rate = Math.max(0, num(v.rate, 0)) / 100, yrs = clamp(num(v.years, 30), 1, 50);
      const downAmt = price * dp / 100, loan = price - downAmt, n = Math.round(yrs * 12), mr = rate / 12;
      const monthly = loan <= 0 ? 0 : mr === 0 ? loan / n : loan * mr * Math.pow(1 + mr, n) / (Math.pow(1 + mr, n) - 1);
      const totalPaid = monthly * n, interest = totalPaid - loan;
      outCode(out, money(monthly) + ' / month', NT.kv([['Down payment', money(downAmt)], ['Loan amount', money(loan)], ['Monthly payment (principal + interest)', money(monthly)], ['Total interest over term', money(interest)], ['Total of payments', money(totalPaid)]]));
    }
  });
  add('amount-in-words', 'Amount in Words Converter', 'Write a money amount out in words for cheques, invoices and contracts.', {
    fields: [NUMF(1234.56, 'amount', 'Amount', { min: -1e12, max: 1e12, step: 0.01 }), SEL('USD', 'currency', 'Currency', ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']), SEL('international', 'system', 'Numbering system', [['international', 'International (million, billion)'], ['indian', 'Indian (lakh, crore)']])],
    run(v, out) {
      const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
      const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
      const under100 = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
      const under1000 = n => { const h = Math.floor(n / 100), r = n % 100; return (h ? ONES[h] + ' hundred' + (r ? ' ' : '') : '') + (r ? under100(r) : ''); };
      function wordsInt(n, indian) {
        if (n === 0) return 'zero';
        if (indian) {
          let out = [], crore = Math.floor(n / 1e7); n %= 1e7;
          if (crore) out.push(wordsInt(crore, true) + ' crore');
          const lakh = Math.floor(n / 1e5); n %= 1e5; if (lakh) out.push(under1000(lakh) + ' lakh');
          const th = Math.floor(n / 1000); n %= 1000; if (th) out.push(under1000(th) + ' thousand');
          if (n) out.push(under1000(n));
          return out.join(' ');
        }
        const scales = ['', 'thousand', 'million', 'billion', 'trillion'];
        const parts = []; let i = 0;
        while (n > 0 && i < scales.length) { const c = n % 1000; if (c) parts.unshift(under1000(c) + (scales[i] ? ' ' + scales[i] : '')); n = Math.floor(n / 1000); i++; }
        return n > 0 ? String(n) + ' ' + parts.join(' ') : parts.join(' ');
      }
      const CURR = { USD: ['US dollar', 'cent'], EUR: ['euro', 'cent'], GBP: ['pound', 'penny'], INR: ['rupee', 'paise'], CAD: ['Canadian dollar', 'cent'], AUD: ['Australian dollar', 'cent'] };
      const amount = num(v.amount, 0), cu = CURR[v.currency] || CURR.USD, indian = v.system === 'indian';
      const neg = amount < 0, centsTotal = Math.round(Math.abs(amount) * 100), whole = Math.floor(centsTotal / 100), cents = centsTotal % 100;
      const w = wordsInt(whole, indian); const wc = wordsInt(cents, indian);
      const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
      const main = cap(w) + ' ' + cu[0] + (whole === 1 ? '' : 's');
      const frac = cents ? ' and ' + wc + ' ' + cu[1] + (cents === 1 ? '' : 's') : '';
      const sentence = (neg ? 'Minus ' : '') + main + frac + ' only';
      outCode(out, sentence, NT.kv([['Amount', money(amount, v.currency)], ['Whole units', whole.toLocaleString('en-US')], ['Cents', String(cents).padStart(2, '0')], ['In words', (neg ? 'Minus ' : '') + main + frac]]));
    }
  });
  add('roas-calculator', 'ROAS Calculator', 'Measure return on ad spend and advertising profit.', {
    fields: [NUMF(2000, 'spend', 'Ad spend', { min: 0, max: 1e12, step: 100 }), NUMF(8000, 'revenue', 'Revenue from ads', { min: 0, max: 1e12, step: 100 })],
    run(v, out) {
      const spend = Math.max(0, num(v.spend, 0)), rev = Math.max(0, num(v.revenue, 0));
      if (spend <= 0) { out.innerHTML = err('Ad spend must be greater than zero.'); return; }
      const roas = rev / spend, profit = rev - spend, roi = profit / spend * 100;
      outCode(out, r2(roas) + '× ROAS', NT.kv([['ROAS', r2(roas) + '×'], ['ROI', r2(roi) + '%'], ['Net return', money(profit)], ['Revenue per dollar spent', money(roas)]]));
    }
  });
  add('cpm-calculator', 'CPM Calculator', 'Calculate cost per thousand impressions for ad campaigns.', {
    fields: [NUMF(1000, 'spend', 'Ad spend', { min: 0, max: 1e12, step: 10 }), NUMF(250000, 'impressions', 'Impressions', { min: 0.01, max: 1e12, step: 1000 })],
    run(v, out) {
      const spend = Math.max(0, num(v.spend, 0)), imp = Math.max(0.01, num(v.impressions, 1)), cpm = spend / imp * 1000;
      const cpi = spend / imp;
      outCode(out, money(cpm) + ' CPM', NT.kv([['CPM', money(cpm)], ['Impressions', Math.round(imp).toLocaleString('en-US')], ['Spend', money(spend)], ['Cost per impression', '$' + cpi.toFixed(6)]]));
    }
  });
  add('cpc-calculator', 'CPC Calculator', 'Calculate average cost per click and clicks per budget unit.', {
    fields: [NUMF(500, 'spend', 'Ad spend', { min: 0, max: 1e12, step: 10 }), NUMF(250, 'clicks', 'Clicks', { min: 0.01, max: 1e12 })],
    run(v, out) {
      const spend = Math.max(0, num(v.spend, 0)), clicks = Math.max(0.01, num(v.clicks, 1)), cpc = spend / clicks;
      outCode(out, money(cpc) + ' CPC', NT.kv([['CPC', money(cpc)], ['Clicks', Math.round(clicks).toLocaleString('en-US')], ['Spend', money(spend)], ['Clicks per $100', r2(100 / cpc)]]));
    }
  });
  add('nps-calculator', 'NPS Calculator', 'Calculate Net Promoter Score from promoter, passive and detractor counts.', {
    fields: [NUMF(60, 'promoters', 'Promoters (9–10)', { min: 0, max: 1e9 }), NUMF(25, 'passives', 'Passives (7–8)', { min: 0, max: 1e9 }), NUMF(15, 'detractors', 'Detractors (0–6)', { min: 0, max: 1e9 })],
    run(v, out) {
      const p = Math.max(0, num(v.promoters, 0)), pa = Math.max(0, num(v.passives, 0)), d = Math.max(0, num(v.detractors, 0)), total = p + pa + d;
      if (total <= 0) { out.innerHTML = err('Enter at least one response.'); return; }
      const pp = p / total * 100, dp = d / total * 100, nps = pp - dp;
      out.innerHTML = NT.kv([['Net Promoter Score', r2(nps)], ['Promoters', r2(pp) + '%'], ['Passives', r2(pa / total * 100) + '%'], ['Detractors', r2(dp) + '%'], ['Total responses', total], ['Band', nps >= 50 ? 'Excellent' : nps >= 30 ? 'Great' : nps >= 0 ? 'Good' : 'Needs improvement']]);
    }
  });

  add('coupon-code-generator', 'Coupon Code Generator', 'Generate random discount or promo codes in bulk.', {
    fields: [IN('SAVE', 'prefix', 'Prefix'), NUMF(8, 'length', 'Code length', { min: 3, max: 32 }), NUMF(5, 'count', 'How many codes', { min: 1, max: 100 }), SEL('alnum', 'charset', 'Character set', [['alnum', 'A–Z and 2–9 (no ambiguous)'], ['upper', 'A–Z only'], ['numeric', 'Digits only']])],
    run(v, out) {
      const prefix = String(v.prefix || '').replace(/[^A-Za-z0-9-]/g, '').toUpperCase(), len = clamp(Math.floor(num(v.length, 8)), 3, 32), count = clamp(Math.floor(num(v.count, 5)), 1, 100);
      const sets = { alnum: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', numeric: '0123456789' }, chars = sets[v.charset] || sets.alnum;
      const rnd = () => { if (window.crypto && crypto.getRandomValues) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; } return Math.random(); };
      const codes = [];
      for (let i = 0; i < count; i++) { let s = ''; for (let j = 0; j < len; j++) s += chars[Math.floor(rnd() * chars.length)]; codes.push((prefix ? prefix + '-' : '') + s); }
      outCode(out, codes.join('\n'), NT.kv([['Codes generated', codes.length], ['Prefix', prefix || '(none)'], ['Sample', codes[0]], ['Length', (prefix ? prefix.length + 1 : 0) + len]]));
    }
  });
  add('order-number-generator', 'Order Number Generator', 'Create sequential order numbers with a prefix, year and zero padding.', {
    fields: [IN('ORD', 'prefix', 'Prefix'), IN('2026', 'year', 'Year / batch'), NUMF(1001, 'start', 'Starting number', { min: 0, max: 1e9 }), NUMF(4, 'pad', 'Minimum digits', { min: 1, max: 10 }), NUMF(5, 'count', 'How many', { min: 1, max: 100 })],
    run(v, out) {
      const prefix = String(v.prefix || 'ORD').replace(/[^\w]/g, '').toUpperCase() || 'ORD', year = String(v.year || '').replace(/[^\w]/g, ''), start = Math.max(0, Math.floor(num(v.start, 1))), pad = clamp(Math.floor(num(v.pad, 4)), 1, 10), count = clamp(Math.floor(num(v.count, 5)), 1, 100);
      const nums = []; for (let i = 0; i < count; i++) nums.push([prefix, year, String(start + i).padStart(pad, '0')].filter(Boolean).join('-'));
      outCode(out, nums.join('\n'));
    }
  });
  add('sku-generator', 'SKU Generator', 'Generate tidy stock keeping unit codes from product names.', {
    fields: [IN('SKU', 'prefix', 'SKU prefix'), NUMF(1, 'start', 'Starting sequence', { min: 0, max: 1e9 }), NUMF(3, 'pad', 'Sequence digits', { min: 1, max: 8 }), IN('-', 'sep', 'Separator'), SEL('short', 'style', 'Product token', [['short', 'First letters (max 4)'], ['compact', 'Compact name (max 8)'], ['none', 'None']]), TA('Classic Cotton T-Shirt\nCeramic Coffee Mug\nWireless Mouse', 'names', 'Product names (one per line)', 4)],
    run(v, out) {
      const names = String(v.names || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      if (!names.length) { out.innerHTML = err('Add at least one product name.'); return; }
      const prefix = String(v.prefix || 'SKU').replace(/[^\w]/g, '').toUpperCase() || 'SKU', sep = String(v.sep == null ? '-' : v.sep).replace(/[^\w-]/g, '').slice(0, 2) || '-', start = Math.max(0, Math.floor(num(v.start, 1))), pad = clamp(Math.floor(num(v.pad, 3)), 1, 8);
      const token = name => {
        const words = name.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
        if (v.style === 'none') return '';
        if (v.style === 'compact') return words.join('').toUpperCase().slice(0, 8);
        return words.map(w => w[0]).join('').toUpperCase().slice(0, 4) || 'ITEM';
      };
      const rows = names.map((name, i) => { const seq = String(start + i).padStart(pad, '0'); return [prefix, token(name), seq].filter(Boolean).join(sep) + '  —  ' + name; });
      outCode(out, rows.join('\n'), NT.kv([['SKUs generated', rows.length], ['Sample', rows[0].split('  —  ')[0]], ['Prefix', prefix]]));
    }
  });
  add('invoice-number-generator', 'Invoice Number Generator', 'Generate a sequential list of invoice numbers by prefix and year.', {
    fields: [IN('INV', 'prefix', 'Prefix'), IN('2026', 'year', 'Year'), NUMF(1, 'start', 'Starting number', { min: 0, max: 1e9 }), NUMF(4, 'pad', 'Digits', { min: 1, max: 10 }), NUMF(10, 'count', 'How many', { min: 1, max: 200 }), SEL('dash', 'format', 'Format', [['dash', 'INV-2026-0001'], ['slash', 'INV/2026/0001'], ['compact', 'INV20260001']])],
    run(v, out) {
      const prefix = String(v.prefix || 'INV').replace(/[^\w]/g, '').toUpperCase() || 'INV', year = String(v.year || '').replace(/[^\w]/g, ''), start = Math.max(0, Math.floor(num(v.start, 1))), pad = clamp(Math.floor(num(v.pad, 4)), 1, 10), count = clamp(Math.floor(num(v.count, 10)), 1, 200);
      const nums = []; for (let i = 0; i < count; i++) { const seq = String(start + i).padStart(pad, '0'); nums.push(v.format === 'compact' ? prefix + year + seq : v.format === 'slash' ? [prefix, year, seq].filter(Boolean).join('/') : [prefix, year, seq].filter(Boolean).join('-')); }
      outCode(out, nums.join('\n'));
    }
  });
  add('whatsapp-link-generator', 'WhatsApp Link Generator', 'Turn a phone number and message into a click-to-chat WhatsApp link.', {
    fields: [IN('+1 555 010 2040', 'phone', 'Phone number (with country code)'), TA('Hello! I would like to know more about your services.', 'message', 'Prefilled message', 4)],
    run(v, out) {
      const digits = String(v.phone || '').replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) { out.innerHTML = err('Enter a phone number with country code (7–15 digits).'); return; }
      const msg = String(v.message || ''), link = 'https://wa.me/' + digits + (msg ? '?text=' + encodeURIComponent(msg) : '');
      outCode(out, link, NT.kv([['Phone', '+' + digits], ['Message length', msg.length + ' chars'], ['Link', link.slice(0, 80) + (link.length > 80 ? '…' : '')]]));
    }
  });
})();
