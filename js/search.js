/* Noerror Tools — ranked catalog search (token matching + synonyms). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NTSearch = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const SYNONYMS = {
    bg: ['background'], photo: ['image'], pic: ['image'], picture: ['image'],
    pdfs: ['pdf'], docs: ['document'], doc: ['document'], qr: ['qrcode'],
    color: ['colour'], colour: ['color'], timezone: ['time zone'],
    gray: ['grey'], grey: ['gray'], security: ['safety']
  };

  function normalize(q) {
    return String(q == null ? '' : q).toLowerCase().trim();
  }

  function scoreTool(t, q) {
    const query = normalize(q);
    if (!query) return 1;
    const name = String(t.name || '').toLowerCase();
    const desc = String(t.description || '').toLowerCase();
    const cat = String(t.category || '').toLowerCase();
    let score = 0;
    for (const raw of query.split(/\s+/).filter(Boolean)) {
      const alts = SYNONYMS[raw] ? [raw, ...SYNONYMS[raw]] : [raw];
      const inName = alts.find(a => name.includes(a));
      const inDesc = alts.find(a => desc.includes(a));
      const inCat = alts.find(a => cat.includes(a));
      if (!inName && !inDesc && !inCat) return 0;
      if (inName) score += 12 + (name.startsWith(inName) ? 8 : 0) + 8 * inName.length / Math.max(1, name.length);
      else if (inCat) score += 5;
      else score += 2;
    }
    const phrase = query.split(/\s+/).filter(Boolean).join(' ');
    if (name === phrase) score += 100;
    else if (name.includes(phrase)) score += 30;
    return score;
  }

  function searchTools(tools, q, category) {
    const query = normalize(q);
    const active = category || 'All';
    const ranked = (tools || [])
      .filter(t => active === 'All' || t.category === active)
      .map(t => ({t, score: scoreTool(t, query)}))
      .filter(x => x.score > 0);
    if (query) ranked.sort((a, b) => b.score - a.score || a.t.name.localeCompare(b.t.name));
    return ranked.map(x => x.t);
  }

  return {SYNONYMS, normalize, scoreTool, searchTools};
});
