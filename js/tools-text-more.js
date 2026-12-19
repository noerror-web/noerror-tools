/* Extra text tools: formatting, analysis, extraction, ciphers and unicode styles. */
(function () {
  const add = TK.reg('Text');
  const code = TK.code, err = TK.err, copyBtn = TK.copyBtn;
  const TA = (value, key, label, rows) => ({ key: key || 'text', label: label || 'Text', type: 'textarea', rows: rows || 7, value: value == null ? 'Hello world from Noerror Tools' : value });
  const outText = (out, text) => { out.innerHTML = code(text); copyBtn(out, text); };
  const wordsOf = s => String(s || '').match(/[A-Za-z0-9]+(?:['’][A-Za-z]+)?/g) || [];
  const cap = w => w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w;
  const shuffle = a => {
    const r = new Uint32Array(a.length);
    const g = (self.crypto && crypto.getRandomValues) ? self.crypto.getRandomValues(r) : r.map(() => Math.floor(Math.random() * 1e9));
    for (let i = a.length - 1; i > 0; i--) { const j = (g[i] || 0) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const caseTool = (id, name, desc, fn) => add(id, name, desc, {
    fields: [TA('hello world, from Noerror Tools')],
    run(v, out) { outText(out, fn(v.text || '')); }
  });

  caseTool('uppercase-text', 'Upper Case', 'Convert every letter to UPPERCASE.', s => s.toUpperCase());
  caseTool('lowercase-text', 'Lower Case', 'Convert every letter to lowercase.', s => s.toLowerCase());
  caseTool('title-case-text', 'Title Case', 'Capitalise the first letter of every word.', s => s.replace(/\b[\p{L}\p{N}][\p{L}\p{N}'’]*/gu, w => w[0].toUpperCase() + w.slice(1).toLowerCase()));
  caseTool('sentence-case-text', 'Sentence Case', 'Capitalise the start of each sentence and lowercase the rest.', s => s.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()));
  caseTool('toggle-case-text', 'Toggle Case', 'Swap uppercase and lowercase for every letter.', s => s.replace(/\p{L}/gu, c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()));
  caseTool('alternating-case-text', 'Alternating Case', 'Alternate upper and lower case letters (aLtErNaTiNg).', s => { let k = 0; return s.replace(/\p{L}/gu, c => (k++ % 2 ? c.toUpperCase() : c.toLowerCase())); });
  caseTool('camel-case-text', 'camelCase Converter', 'Join words into camelCase.', s => { const w = wordsOf(s); return w.map((x, i) => i ? cap(x) : x.toLowerCase()).join(''); });
  caseTool('pascal-case-text', 'PascalCase Converter', 'Join words into PascalCase.', s => wordsOf(s).map(cap).join(''));
  caseTool('snake-case-text', 'snake_case Converter', 'Join words with underscores in lowercase.', s => wordsOf(s).map(w => w.toLowerCase()).join('_'));
  caseTool('kebab-case-text', 'kebab-case Converter', 'Join words with hyphens in lowercase.', s => wordsOf(s).map(w => w.toLowerCase()).join('-'));
  caseTool('constant-case-text', 'CONSTANT_CASE Converter', 'Join words with underscores in UPPERCASE.', s => wordsOf(s).map(w => w.toUpperCase()).join('_'));
  caseTool('start-case-text', 'Start Case', 'Capitalise every word and keep the spaces.', s => String(s).replace(/[A-Za-z0-9]+/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase()));

  add('remove-extra-spaces', 'Remove Extra Spaces', 'Collapse repeated spaces and tabs while keeping line breaks.', {
    fields: [TA('Hello    world\t\tagain')],
    run(v, out) { const r = (v.text || '').replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/gm, ''); outText(out, r); }
  });
  add('remove-all-spaces', 'Remove All Spaces', 'Delete every space, tab and line break.', {
    fields: [TA('Hello world\nfrom Noerror')],
    run(v, out) { outText(out, (v.text || '').replace(/\s+/g, '')); }
  });
  add('tabs-to-spaces', 'Tabs to Spaces', 'Replace tabs with a chosen number of spaces.', {
    fields: [TA('one\ttwo\tthree'), { key: 'n', label: 'Spaces per tab', type: 'number', value: 2, min: 1, max: 16 }],
    run(v, out) { const n = Math.max(1, Math.min(16, +v.n || 2)); outText(out, (v.text || '').replace(/\t/g, ' '.repeat(n))); }
  });
  add('spaces-to-tabs', 'Spaces to Tabs', 'Replace groups of spaces with a tab character.', {
    fields: [TA('one    two        three'), { key: 'n', label: 'Spaces per tab', type: 'number', value: 2, min: 1, max: 16 }],
    run(v, out) { const n = Math.max(1, Math.min(16, +v.n || 2)); outText(out, (v.text || '').split('\n').map(l => l.replace(new RegExp(' {' + n + '}', 'g'), '\t')).join('\n')); }
  });
  add('trim-lines', 'Trim Lines', 'Remove leading and trailing spaces from every line.', {
    fields: [TA('   alpha  \n\tbeta\t\n  gamma')],
    run(v, out) { outText(out, (v.text || '').split(/\r?\n/).map(l => l.trim()).join('\n')); }
  });
  add('remove-blank-lines', 'Remove Blank Lines', 'Delete empty or whitespace-only lines.', {
    fields: [TA('line one\n\n   \nline two\n\nline three')],
    run(v, out) { outText(out, (v.text || '').split(/\r?\n/).filter(l => l.trim()).join('\n')); }
  });
  add('remove-punctuation', 'Remove Punctuation', 'Strip punctuation marks but keep letters, numbers and spaces.', {
    fields: [TA('Hello, world! "Quotes" & (brackets) — done.')],
    run(v, out) { outText(out, (v.text || '').replace(/[^\p{L}\p{N}\s]/gu, '')); }
  });
  add('remove-numbers', 'Remove Numbers', 'Delete every digit from the text.', {
    fields: [TA('Order 12345 ships on 2026-12-19')],
    run(v, out) { outText(out, (v.text || '').replace(/\d/g, '')); }
  });
  add('keep-only-numbers', 'Keep Only Numbers', 'Extract every number from the text, one per line.', {
    fields: [TA('Invoice 42 total 19.99 and -3 discount')],
    run(v, out) { outText(out, ((v.text || '').match(/-?\d+(?:\.\d+)?/g) || []).join('\n')); }
  });
  add('remove-accents', 'Remove Accents', 'Convert accented characters to plain ASCII letters.', {
    fields: [TA('Café crème — naïve résumé São Paulo')],
    run(v, out) { outText(out, (v.text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')); }
  });
  add('remove-html-tags', 'Remove HTML Tags', 'Strip HTML tags and leave readable text.', {
    fields: [TA('<h1>Title</h1><p>Hello <b>world</b></p>')],
    run(v, out) { const t = (v.text || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ''); outText(out, t); }
  });
  add('strip-markdown', 'Strip Markdown', 'Remove Markdown symbols and keep the plain text.', {
    fields: [TA('# Title\n\nHello **bold** and [link](https://example.com)\n\n- item one\n- item two')],
    run(v, out) {
      const t = (v.text || '').replace(/```[\s\S]*?```/g, '').replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/^#{1,6}\s+/gm, '').replace(/^>\s?/gm, '').replace(/^[-*+]\s+/gm, '').replace(/`([^`]+)`/g, '$1')
        .replace(/(\*\*|__|\*|_|~~)/g, '');
      outText(out, t);
    }
  });
  add('remove-line-numbers', 'Remove Line Numbers', 'Strip leading line numbers such as "1. ", "2) " or "[3]".', {
    fields: [TA('1. first line\n2. second line\n3) third line')],
    run(v, out) { outText(out, (v.text || '').split(/\r?\n/).map(l => l.replace(/^\s*(?:\[?\d+\]?[.):\-]?)\s+/, '')).join('\n')); }
  });
  add('wrap-text', 'Wrap Text', 'Wrap long lines at a chosen column width.', {
    fields: [TA('A long paragraph that should wrap nicely at the chosen width without splitting words in half.'), { key: 'n', label: 'Width (characters)', type: 'number', value: 40, min: 10, max: 200 }],
    run(v, out) {
      const w = Math.max(10, Math.min(200, +v.n || 40));
      outText(out, (v.text || '').split(/\r?\n/).map(line => {
        const ws = line.split(/\s+/).filter(Boolean); const lines = []; let cur = '';
        for (const word of ws) {
          if (cur && cur.length + 1 + word.length > w) { lines.push(cur); cur = word; } else cur = cur ? cur + ' ' + word : word;
        }
        if (cur) lines.push(cur);
        return lines.join('\n');
      }).join('\n'));
    }
  });
  add('unwrap-text', 'Unwrap Text', 'Join wrapped lines into paragraphs while keeping blank lines.', {
    fields: [TA('This sentence was\nwrapped over\nthree lines.\n\nThis is another\nparagraph.')],
    run(v, out) { outText(out, (v.text || '').split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').trim()).join('\n\n')); }
  });
  add('reverse-words', 'Reverse Word Order', 'Reverse the order of words on each line.', {
    fields: [TA('one two three four')],
    run(v, out) { outText(out, (v.text || '').split(/\r?\n/).map(l => l.split(/(\s+)/).reverse().join('')).join('\n')); }
  });
  add('reverse-each-word', 'Reverse Each Word', 'Spell every word backwards.', {
    fields: [TA('hello world')],
    run(v, out) { outText(out, (v.text || '').replace(/\S+/g, w => [...w].reverse().join(''))); }
  });
  add('reverse-lines', 'Reverse Line Order', 'Flip the order of lines from bottom to top.', {
    fields: [TA('first\nsecond\nthird')],
    run(v, out) { outText(out, (v.text || '').split(/\r?\n/).reverse().join('\n')); }
  });
  add('shuffle-lines', 'Shuffle Lines', 'Randomly reorder lines.', {
    fields: [TA('alpha\nbeta\ngamma\ndelta\nepsilon')],
    run(v, out) { outText(out, shuffle((v.text || '').split(/\r?\n/).filter(l => l.trim())).join('\n')); }
  });
  add('shuffle-words', 'Shuffle Words', 'Randomly reorder the words in the text.', {
    fields: [TA('one two three four five six')],
    run(v, out) { outText(out, shuffle((v.text || '').split(/\s+/).filter(Boolean)).join(' ')); }
  });
  add('sort-words', 'Sort Words Alphabetically', 'Sort words A to Z.', {
    fields: [TA('banana apple cherry date elderberry')],
    run(v, out) { outText(out, wordsOf(v.text).sort((a, b) => a.localeCompare(b)).join('\n')); }
  });
  add('sort-words-by-length', 'Sort Words by Length', 'Order words from shortest to longest.', {
    fields: [TA('banana fig apple date kiwi')],
    run(v, out) { outText(out, wordsOf(v.text).sort((a, b) => a.length - b.length || a.localeCompare(b)).join('\n')); }
  });
  add('sort-paragraphs', 'Sort Paragraphs', 'Sort paragraphs alphabetically (separated by blank lines).', {
    fields: [TA('Zebra paragraph.\n\nApple paragraph.\n\nMango paragraph.')],
    run(v, out) { outText(out, (v.text || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).sort((a, b) => a.localeCompare(b)).join('\n\n')); }
  });
  add('repeat-text', 'Repeat Text', 'Repeat the text a chosen number of times.', {
    fields: [TA('Hello!'), { key: 'n', label: 'Times', type: 'number', value: 3, min: 1, max: 200 }, { key: 'sep', label: 'Between repeats', type: 'select', value: '\n', options: [['\n', 'New line'], [' ', 'Space'], ['', 'Nothing'], [', ', 'Comma']] }],
    run(v, out) { const n = Math.max(1, Math.min(200, +v.n || 1)); outText(out, Array.from({ length: n }, () => v.text || '').join(v.sep == null ? '\n' : v.sep)); }
  });
  add('number-lines', 'Number Lines', 'Add sequential numbers to the start of every line.', {
    fields: [TA('first\nsecond\nthird'), { key: 'start', label: 'Start at', type: 'number', value: 1, min: 0 }, { key: 'sep', label: 'After number', type: 'text', value: '. ' }],
    run(v, out) { let n = +v.start || 0; outText(out, (v.text || '').split(/\r?\n/).map(l => (n++) + (v.sep == null ? '. ' : v.sep) + l).join('\n')); }
  });
  add('text-cleaner', 'Text Cleaner', 'Tidy messy copy: straight quotes, no zero-width characters, clean whitespace.', {
    fields: [TA('  “Smart” quotes — dash…\u200b  extra   spaces  \n\n\nnext line  ')],
    run(v, out) {
      const r = (v.text || '').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
        .replace(/[—–]/g, '-').replace(/\u2026/g, '...').replace(/[ \t]+/g, ' ').replace(/[ \t]+$/gm, '')
        .replace(/\n{3,}/g, '\n\n').trim();
      outText(out, r);
    }
  });
  add('whitespace-visualizer', 'Whitespace Visualizer', 'Make spaces, tabs and line breaks visible.', {
    fields: [TA('hello  world\ttabbed\nnew line')],
    run(v, out) { outText(out, (v.text || '').replace(/ /g, '·').replace(/\t/g, '→   ').replace(/\n/g, '↵\n')); }
  });

  add('character-counter', 'Character Counter', 'Count characters, letters, digits, words and lines.', {
    fields: [TA('')],
    run(v, out) {
      const t = v.text || '';
      const letters = (t.match(/\p{L}/gu) || []).length, digits = (t.match(/\d/g) || []).length;
      out.innerHTML = NT.kv([['Characters', t.length], ['Characters without spaces', t.replace(/\s/g, '').length], ['Letters', letters], ['Digits', digits], ['Words', wordsOf(t).length], ['Lines', t ? t.split(/\r?\n/).length : 0]]);
    }
  });
  add('reading-time', 'Reading Time Calculator', 'Estimate reading time at 200 words per minute.', {
    fields: [TA('')],
    run(v, out) {
      const w = wordsOf(v.text).length;
      out.innerHTML = NT.kv([['Words', w], ['Reading time', w ? Math.max(1, Math.ceil(w / 200)) + ' min' : '0 min'], ['Fast reader (300 wpm)', (w / 300).toFixed(1) + ' min']]);
    }
  });
  add('speaking-time', 'Speaking Time Calculator', 'Estimate how long the text takes to read aloud.', {
    fields: [TA('')],
    run(v, out) { const w = wordsOf(v.text).length; out.innerHTML = NT.kv([['Words', w], ['Slow talk (120 wpm)', (w / 120).toFixed(1) + ' min'], ['Average (150 wpm)', (w / 150).toFixed(1) + ' min'], ['Fast (180 wpm)', (w / 180).toFixed(1) + ' min']]); }
  });
  add('syllable-counter', 'Syllable Counter', 'Estimate the number of syllables in your text.', {
    fields: [TA('The quick brown fox jumps over the lazy dog')],
    run(v, out) {
      const ws = wordsOf(v.text);
      const syl = ws.map(w => { const m = w.toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g); return Math.max(1, m ? m.length : 1); });
      const total = syl.reduce((a, b) => a + b, 0);
      out.innerHTML = NT.kv([['Words', ws.length], ['Estimated syllables', total], ['Average per word', ws.length ? (total / ws.length).toFixed(2) : '0']]);
    }
  });
  add('readability-score', 'Readability Score', 'Calculate Flesch Reading Ease and grade level.', {
    fields: [TA('The quick brown fox jumps over the lazy dog. This sentence is easy to read and understand.')],
    run(v, out) {
      const t = v.text || '', ws = wordsOf(t), sents = (t.match(/[.!?]+/g) || []).length || (t.trim() ? 1 : 0);
      const syl = ws.reduce((a, w) => a + Math.max(1, ((w.toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g) || []).length)), 0);
      const score = ws.length && sents ? 206.835 - 1.015 * (ws.length / sents) - 84.6 * (syl / ws.length) : 0;
      const grade = score >= 90 ? 'Very easy (5th grade)' : score >= 80 ? 'Easy (6th grade)' : score >= 70 ? 'Fairly easy (7th grade)' : score >= 60 ? 'Standard (8th–9th grade)' : score >= 50 ? 'Fairly difficult (10th–12th)' : score >= 30 ? 'Difficult (college)' : 'Very difficult';
      out.innerHTML = NT.kv([['Flesch Reading Ease', score.toFixed(1)], ['Level', grade], ['Words', ws.length], ['Sentences', sents], ['Syllables', syl]]);
    }
  });
  add('palindrome-checker', 'Palindrome Checker', 'Check whether text reads the same forwards and backwards.', {
    fields: [TA('Was it a car or a cat I saw?')],
    run(v, out) {
      const norm = (v.text || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const yes = norm.length > 0 && norm === [...norm].reverse().join('');
      out.innerHTML = NT.kv([['Normalised text', norm || '—'], ['Palindrome?', yes ? 'YES ✓' : 'NO']]);
    }
  });
  add('anagram-checker', 'Anagram Checker', 'Check whether two phrases use exactly the same letters.', {
    fields: [TA('listen', 'a', 'First text'), TA('silent', 'b', 'Second text')],
    run(v, out) {
      const norm = s => [...String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')].sort().join('');
      const a = norm(v.a), b = norm(v.b);
      out.innerHTML = NT.kv([['First, sorted', a || '—'], ['Second, sorted', b || '—'], ['Anagram?', a && a === b ? 'YES ✓' : 'NO']]);
    }
  });
  add('vowel-counter', 'Vowel Counter', 'Count vowels and show each vowel’s frequency.', {
    fields: [TA('The quick brown fox jumps over the lazy dog')],
    run(v, out) {
      const t = (v.text || '').toLowerCase(), cnt = {}; for (const c of 'aeiou') cnt[c] = (t.match(new RegExp(c, 'g')) || []).length;
      out.innerHTML = NT.kv([...Object.entries(cnt).map(([k, n]) => [k.toUpperCase(), n]), ['Total vowels', Object.values(cnt).reduce((a, b) => a + b, 0)]]);
    }
  });
  add('consonant-counter', 'Consonant Counter', 'Count consonant letters in the text.', {
    fields: [TA('The quick brown fox jumps over the lazy dog')],
    run(v, out) { out.innerHTML = NT.kv([['Consonants', (String(v.text || '').toLowerCase().match(/[bcdfghjklmnpqrstvwxyz]/g) || []).length]]); }
  });
  add('sentence-counter', 'Sentence Counter', 'Count sentences and average words per sentence.', {
    fields: [TA('First sentence here. Second sentence! Is this the third?')],
    run(v, out) { const t = v.text || ''; const s = t.split(/[.!?]+(?:\s|$)/).map(x => x.trim()).filter(Boolean).length; out.innerHTML = NT.kv([['Sentences', s], ['Words', wordsOf(t).length], ['Average words/sentence', s ? (wordsOf(t).length / s).toFixed(1) : '0']]); }
  });
  add('paragraph-counter', 'Paragraph Counter', 'Count paragraphs and the words in each.', {
    fields: [TA('First paragraph with a few words.\n\nSecond paragraph here.\n\nThird one.')],
    run(v, out) { const ps = (v.text || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean); out.innerHTML = NT.kv([['Paragraphs', ps.length], ...ps.slice(0, 8).map((p, i) => ['Paragraph ' + (i + 1), wordsOf(p).length + ' words'])]); }
  });
  add('longest-word', 'Longest Word Finder', 'Find the longest word and how many characters it has.', {
    fields: [TA('Extraordinary things happen in small packages')],
    run(v, out) { const ws = wordsOf(v.text).sort((a, b) => b.length - a.length); out.innerHTML = NT.kv([['Longest word', ws[0] || '—'], ['Length', ws[0] ? ws[0].length : 0], ['Top three', ws.slice(0, 3).join(', ')]]); }
  });
  add('most-common-word', 'Most Common Word', 'Show the words that appear most often.', {
    fields: [TA('the cat and the dog and the bird'), { key: 'stop', label: 'Ignore common words (the, and, a…)', type: 'checkbox', value: false }],
    run(v, out) {
      const STOP = new Set('the a an and or but in on at to of for with is are was were be been it this that as by from'.split(' '));
      const m = new Map();
      for (const w of wordsOf(v.text)) { const k = w.toLowerCase(); if (v.stop && STOP.has(k)) continue; m.set(k, (m.get(k) || 0) + 1); }
      const rows = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
      out.innerHTML = rows.length ? TK.table(['Word', 'Count'], rows.map(([w, n]) => [w, n])) : err('No words found.');
    }
  });
  add('word-frequency', 'Word Frequency Counter', 'Count every word and list them by frequency.', {
    fields: [TA('one two two three three three four four four four')],
    run(v, out) {
      const m = new Map(); for (const w of wordsOf(v.text)) { const k = w.toLowerCase(); m.set(k, (m.get(k) || 0) + 1); }
      const rows = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 200);
      out.innerHTML = rows.length ? TK.table(['Word', 'Count'], rows) : err('No words found.');
    }
  });
  add('character-frequency', 'Character Frequency', 'Count how often each character appears.', {
    fields: [TA('hello world')],
    run(v, out) {
      const m = new Map(); for (const c of String(v.text || '')) { if (/\s/.test(c)) continue; m.set(c, (m.get(c) || 0) + 1); }
      const rows = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 100);
      out.innerHTML = rows.length ? TK.table(['Character', 'Count'], rows) : err('No characters found.');
    }
  });
  add('text-entropy', 'Text Entropy Calculator', 'Measure character-level Shannon entropy in bits.', {
    fields: [TA('hello world')],
    run(v, out) {
      const t = v.text || ''; const m = new Map(); for (const c of t) m.set(c, (m.get(c) || 0) + 1);
      let h = 0; for (const n of m.values()) { const p = n / t.length; h -= p * Math.log2(p); }
      out.innerHTML = NT.kv([['Characters', t.length], ['Unique characters', m.size], ['Entropy', h.toFixed(3) + ' bits/char'], ['Total bits', (h * t.length).toFixed(1)]]);
    }
  });

  add('extract-emails', 'Extract Email Addresses', 'Pull every email address out of the text.', {
    fields: [TA('Write to ada@example.com or support@noerror.tools for help.')],
    run(v, out) { const r = [...new Set(String(v.text || '').match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [])]; outText(out, r.join('\n')); }
  });
  add('extract-urls', 'Extract URLs', 'Pull all web links from the text.', {
    fields: [TA('Visit https://example.com and http://tests.org/path?q=1 today.')],
    run(v, out) { const r = [...new Set(String(v.text || '').match(/https?:\/\/[^\s<>"')]+/g) || [])].map(u => u.replace(/[.,;:!?]+$/, '')); outText(out, r.join('\n')); }
  });
  add('extract-numbers', 'Extract Numbers', 'Pull every number out of the text, one per line.', {
    fields: [TA('Items: 12, price 9.99, discount -2, total 17.98')],
    run(v, out) { outText(out, (String(v.text || '').match(/-?\d+(?:\.\d+)?/g) || []).join('\n')); }
  });
  add('extract-hashtags', 'Extract Hashtags', 'Find every #hashtag in the text.', {
    fields: [TA('Shipping #fast #ecommerce and #Tools2026')],
    run(v, out) { outText(out, [...new Set(String(v.text || '').match(/#[\p{L}\p{N}_]+/gu) || [])].join('\n')); }
  });
  add('extract-mentions', 'Extract Mentions', 'Find every @mention in the text.', {
    fields: [TA('Thanks @ada and @alan_dev for the help!')],
    run(v, out) { outText(out, [...new Set(String(v.text || '').match(/@[\p{L}\p{N}_]+/gu) || [])].join('\n')); }
  });
  add('extract-phone-numbers', 'Extract Phone Numbers', 'Find phone numbers in common formats.', {
    fields: [TA('Call +1 (555) 123-4567 or 020 7946 0958 today.')],
    run(v, out) { const m = String(v.text || '').match(/(?:\+?\d[\d\s().-]{6,}\d)/g) || []; outText(out, [...new Set(m.map(x => x.trim()).filter(x => (x.match(/\d/g) || []).length >= 7))].join('\n')); }
  });
  add('extract-unique-words', 'Extract Unique Words', 'List each distinct word once, in order of first appearance.', {
    fields: [TA('the cat saw the dog and the dog saw the cat')],
    run(v, out) { const seen = new Set(), r = []; for (const w of wordsOf(v.text)) { const k = w.toLowerCase(); if (!seen.has(k)) { seen.add(k); r.push(w); } } outText(out, r.join('\n')); }
  });
  add('extract-first-letters', 'Acronym Generator', 'Take the first letter of each word to build an acronym.', {
    fields: [TA('Portable Network Graphics'), { key: 'upper', label: 'UPPERCASE', type: 'checkbox', value: true }],
    run(v, out) { const r = wordsOf(v.text).map(w => v.upper ? w[0].toUpperCase() : w[0]).join(''); outText(out, r); }
  });
  add('keyword-extractor', 'Keyword Extractor', 'Pick out the most useful keywords, skipping filler words.', {
    fields: [TA('Build fast web tools for everyday work with simple browser tools and fast results.'), { key: 'n', label: 'Keywords', type: 'number', value: 8, min: 1, max: 50 }],
    run(v, out) {
      const STOP = new Set('a an and are as at be but by for from has have in is it its of on or that the this to was were will with you your'.split(' '));
      const m = new Map(); for (const w of wordsOf(v.text)) { const k = w.toLowerCase(); if (k.length < 3 || STOP.has(k)) continue; m.set(k, (m.get(k) || 0) + 1); }
      const r = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, Math.max(1, +v.n || 10));
      out.innerHTML = r.length ? TK.table(['Keyword', 'Count'], r) : err('No keywords found.');
    }
  });
  add('split-text', 'Split Text', 'Split text on a delimiter and list the parts.', {
    fields: [TA('apple, banana, cherry'), { key: 'sep', label: 'Delimiter', type: 'text', value: ',' }, { key: 'trim', label: 'Trim spaces', type: 'checkbox', value: true }],
    run(v, out) { const parts = String(v.text || '').split(v.sep === '' ? '' : (v.sep || ',')).map(x => v.trim ? x.trim() : x); out.innerHTML = TK.table(['#', 'Part'], parts.map((p, i) => [i + 1, p])); }
  });
  add('join-lines', 'Join Lines', 'Join multiple lines into one with a separator.', {
    fields: [TA('alpha\nbeta\ngamma'), { key: 'sep', label: 'Separator', type: 'text', value: ', ' }],
    run(v, out) { outText(out, String(v.text || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).join(v.sep == null ? ', ' : v.sep)); }
  });
  add('add-affixes', 'Add Prefix and Suffix', 'Add text to the start or end of every line.', {
    fields: [TA('alpha\nbeta\ngamma'), { key: 'prefix', label: 'Prefix', type: 'text', value: '- ' }, { key: 'suffix', label: 'Suffix', type: 'text', value: '' }],
    run(v, out) { outText(out, String(v.text || '').split(/\r?\n/).map(l => (v.prefix || '') + l + (v.suffix || '')).join('\n')); }
  });
  add('duplicate-line-finder', 'Duplicate Line Finder', 'List lines that appear more than once.', {
    fields: [TA('red\ngreen\nblue\nred\nyellow\nblue\nred')],
    run(v, out) {
      const m = new Map(); for (const l of String(v.text || '').split(/\r?\n/)) m.set(l, (m.get(l) || 0) + 1);
      const rows = [...m.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
      out.innerHTML = rows.length ? TK.table(['Line', 'Times'], rows) : '<p>No duplicate lines found.</p>';
    }
  });
  add('line-length-report', 'Line Length Report', 'Show the length of each line and highlight the longest.', {
    fields: [TA('short\nthis is a medium line\nand here is the longest line in the text')],
    run(v, out) {
      const ls = String(v.text || '').split(/\r?\n/);
      out.innerHTML = TK.table(['Line', 'Length', 'Text'], ls.map((l, i) => [i + 1, l.length, l.slice(0, 60)])) +
        NT.kv([['Longest line', ls.reduce((a, b) => b.length > a.length ? b : a, '').length + ' chars']]);
    }
  });

  add('rot13', 'ROT13 Cipher', 'Encode or decode text with the ROT13 substitution.', {
    fields: [TA('Hello world'), { key: 'mode', label: 'Mode', type: 'select', value: 'enc', options: [['enc', 'Encode'], ['dec', 'Decode']] }],
    run(v, out) { outText(out, String(v.text || '').replace(/[a-zA-Z]/g, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); })); }
  });
  add('caesar-cipher', 'Caesar Cipher', 'Shift letters by a chosen amount to encrypt or decrypt.', {
    fields: [TA('Hello world'), { key: 'shift', label: 'Shift', type: 'number', value: 3, min: -25, max: 25 }, { key: 'mode', label: 'Mode', type: 'select', value: 'enc', options: [['enc', 'Encrypt'], ['dec', 'Decrypt']] }],
    run(v, out) {
      const n = ((+v.shift || 0) * (v.mode === 'dec' ? -1 : 1) % 26 + 26) % 26;
      outText(out, String(v.text || '').replace(/[a-zA-Z]/g, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + n) % 26 + b); }));
    }
  });
  add('atbash-cipher', 'Atbash Cipher', 'Mirror the alphabet (A↔Z, B↔Y) to encode text.', {
    fields: [TA('Hello world')],
    run(v, out) { outText(out, String(v.text || '').replace(/[a-zA-Z]/g, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(b + 25 - (c.charCodeAt(0) - b)); })); }
  });
  add('vigenere-cipher', 'Vigenère Cipher', 'Encrypt or decrypt with a keyword-based Caesar cipher.', {
    fields: [TA('Attack at dawn'), { key: 'key', label: 'Keyword', type: 'text', value: 'lemon' }, { key: 'mode', label: 'Mode', type: 'select', value: 'enc', options: [['enc', 'Encrypt'], ['dec', 'Decrypt']] }],
    run(v, out) {
      const key = String(v.key || 'key').toLowerCase().replace(/[^a-z]/g, '') || 'key'; let k = 0;
      outText(out, String(v.text || '').replace(/[a-zA-Z]/g, c => {
        const sh = key.charCodeAt(k++ % key.length) - 97; const b = c <= 'Z' ? 65 : 97;
        return String.fromCharCode((c.charCodeAt(0) - b + (v.mode === 'dec' ? 26 - sh : sh)) % 26 + b);
      }));
    }
  });
  add('rail-fence-cipher', 'Rail Fence Cipher', 'Encode or decode text by writing it in a zig-zag of rails.', {
    fields: [TA('WE ARE DISCOVERED FLEE AT ONCE'), { key: 'rails', label: 'Rails', type: 'number', value: 3, min: 2, max: 12 }, { key: 'mode', label: 'Mode', type: 'select', value: 'enc', options: [['enc', 'Encrypt'], ['dec', 'Decrypt']] }],
    run(v, out) {
      const s = String(v.text || '').replace(/[^A-Za-z0-9]/g, ''), r = Math.max(2, Math.min(12, +v.rails || 3));
      if (v.mode === 'dec') {
        if (!s) { outText(out, ''); return; }
        const pat = []; for (let i = 0; i < s.length; i++) { const c = i % (r * 2 - 2); pat.push(c < r ? c : r * 2 - 2 - c); }
        const counts = Array(r).fill(0); pat.forEach(x => counts[x]++); const rows = []; let p = 0;
        for (let i = 0; i < r; i++) { rows.push(s.slice(p, p + counts[i]).split('')); p += counts[i]; }
        outText(out, pat.map(x => rows[x].shift()).join(''));
      } else {
        const rows = Array.from({ length: r }, () => []); let row = 0, dir = 1;
        for (const ch of s) { rows[row].push(ch); if (row === 0) dir = 1; else if (row === r - 1) dir = -1; row += dir; }
        outText(out, rows.flat().join(''));
      }
    }
  });
  add('xor-cipher', 'XOR Cipher', 'Encode text with a repeating-key XOR (outputs hex) or decode hex back to text.', {
    fields: [TA('secret message', 'text', 'Text or hex to decode'), { key: 'key', label: 'Key', type: 'text', value: 'secret' }, { key: 'mode', label: 'Mode', type: 'select', value: 'enc', options: [['enc', 'Encode'], ['dec', 'Decode']] }],
    run(v, out) {
      const key = new TextEncoder().encode(v.key || 'key'); if (!key.length) { out.innerHTML = err('Enter a key.'); return; }
      if (v.mode === 'dec') {
        const hex = String(v.text || '').replace(/[^0-9a-f]/gi, ''); const bytes = [];
        for (let i = 0; i + 1 < hex.length; i += 2) bytes.push(parseInt(hex.slice(i, i + 2), 16) ^ key[(i / 2) % key.length]);
        outText(out, new TextDecoder().decode(new Uint8Array(bytes)));
      } else {
        const bytes = new TextEncoder().encode(String(v.text || ''));
        outText(out, [...bytes].map((b, i) => (b ^ key[i % key.length]).toString(16).padStart(2, '0')).join(''));
      }
    }
  });
  add('morse-code', 'Morse Code Translator', 'Convert text to Morse code or Morse code back to text.', {
    fields: [TA('SOS HELP'), { key: 'mode', label: 'Direction', type: 'select', value: 'enc', options: [['enc', 'Text → Morse'], ['dec', 'Morse → Text']] }],
    run(v, out) {
      const M = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
      const R = Object.fromEntries(Object.entries(M).map(([k, x]) => [x, k]));
      if (v.mode === 'dec') {
        outText(out, String(v.text || '').trim().split(/\s*\/\s*|\s{2,}/).map(w => w.trim().split(/\s+/).map(c => R[c] || '').join('')).join(' '));
      } else {
        outText(out, String(v.text || '').toUpperCase().split(/\s+/).map(w => [...w].map(c => M[c] || '').filter(Boolean).join(' ')).filter(Boolean).join(' / '));
      }
    }
  });
  add('binary-text', 'Binary Text Converter', 'Convert text to binary bytes or binary back to text.', {
    fields: [TA('Hello'), { key: 'mode', label: 'Direction', type: 'select', value: 'enc', options: [['enc', 'Text → Binary'], ['dec', 'Binary → Text']] }],
    run(v, out) {
      if (v.mode === 'dec') {
        const bits = String(v.text || '').replace(/[^01]/g, ''); const bytes = [];
        for (let i = 0; i + 7 < bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
        outText(out, new TextDecoder().decode(new Uint8Array(bytes)));
      } else {
        outText(out, [...new TextEncoder().encode(String(v.text || ''))].map(b => b.toString(2).padStart(8, '0')).join(' '));
      }
    }
  });
  add('hex-text', 'Text to Hex Converter', 'Convert text to hexadecimal bytes or hex back to text.', {
    fields: [TA('Hello'), { key: 'mode', label: 'Direction', type: 'select', value: 'enc', options: [['enc', 'Text → Hex'], ['dec', 'Hex → Text']] }],
    run(v, out) {
      if (v.mode === 'dec') {
        const h = String(v.text || '').replace(/[^0-9a-f]/gi, ''); const b = [];
        for (let i = 0; i + 1 < h.length; i += 2) b.push(parseInt(h.slice(i, i + 2), 16));
        outText(out, new TextDecoder().decode(new Uint8Array(b)));
      } else outText(out, [...new TextEncoder().encode(String(v.text || ''))].map(b => b.toString(16).padStart(2, '0')).join(' '));
    }
  });
  add('octal-text', 'Text to Octal Converter', 'Convert text to octal bytes or octal back to text.', {
    fields: [TA('Hello'), { key: 'mode', label: 'Direction', type: 'select', value: 'enc', options: [['enc', 'Text → Octal'], ['dec', 'Octal → Text']] }],
    run(v, out) {
      if (v.mode === 'dec') {
        const parts = String(v.text || '').trim().split(/\s+/).filter(Boolean); const b = [];
        if (parts.length && parts.every(p => /^[0-7]{1,3}$/.test(p))) parts.forEach(p => b.push(parseInt(p, 8)));
        else { const o = String(v.text || '').replace(/[^0-7]/g, ''); for (let i = 0; i + 2 < o.length; i += 3) b.push(parseInt(o.slice(i, i + 3), 8)); }
        outText(out, new TextDecoder().decode(new Uint8Array(b)));
      } else outText(out, [...new TextEncoder().encode(String(v.text || ''))].map(b => b.toString(8).padStart(3, '0')).join(' '));
    }
  });
  add('a1z26-cipher', 'A1Z26 Cipher', 'Replace letters with their alphabet positions (A=1, Z=26) or decode back.', {
    fields: [TA('Hello World'), { key: 'mode', label: 'Direction', type: 'select', value: 'enc', options: [['enc', 'Letters → Numbers'], ['dec', 'Numbers → Letters']] }],
    run(v, out) {
      if (v.mode === 'dec') {
        outText(out, String(v.text || '').trim().split(/\s*\/\s*|\s{2,}/).map(w => w.split(/[^0-9]+/).filter(Boolean).map(n => { const x = +n; return x >= 1 && x <= 26 ? String.fromCharCode(64 + x) : '?'; }).join('')).join(' '));
      } else {
        outText(out, String(v.text || '').toUpperCase().split(/\s+/).map(w => [...w].filter(c => /[A-Z]/.test(c)).map(c => c.charCodeAt(0) - 64).join(' ')).filter(Boolean).join(' / '));
      }
    }
  });
  add('nato-alphabet', 'NATO Phonetic Alphabet', 'Spell any text using the NATO phonetic alphabet.', {
    fields: [TA('SOS Bravo 7')],
    run(v, out) {
      const M = { A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'Xray', Y: 'Yankee', Z: 'Zulu', 0: 'Zero', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine' };
      outText(out, String(v.text || '').toUpperCase().split(/\s+/).map(w => [...w].map(c => M[c] || c).join(' ')).join(' / '));
    }
  });
  add('leetspeak', 'Leetspeak Translator', 'Turn text into 1337 speak.', {
    fields: [TA('Elite hacker tools')],
    run(v, out) { const M = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7', g: '9', l: '1' }; outText(out, String(v.text || '').replace(/[aeiostgl]/g, c => M[c])); }
  });
  add('pig-latin', 'Pig Latin Translator', 'Translate English words into Pig Latin.', {
    fields: [TA('Hello world, this is fun')],
    run(v, out) {
      outText(out, String(v.text || '').replace(/[A-Za-z]+/g, w => {
        const low = w.toLowerCase(), m = low.match(/^([^aeiou]*)(.*)$/); const prefix = m[1], rest = m[2];
        let r = rest ? rest + prefix + 'ay' : low + 'way';
        if (w[0] === w[0].toUpperCase()) r = r[0].toUpperCase() + r.slice(1);
        return r;
      }));
    }
  });
  add('upside-down-text', 'Upside Down Text', 'Flip text upside down using unicode characters.', {
    fields: [TA('Hello world')],
    run(v, out) {
      const M = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', A: '∀', B: '𐐒', C: 'Ɔ', D: '◖', E: 'Ǝ', F: 'Ⅎ', G: '⅁', H: 'H', I: 'I', J: 'ſ', K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ', S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z', '?': '¿', '!': '¡', '.': '˙', ',': "'", "'": ',', '(': ')', ')': '(' };
      outText(out, [...String(v.text || '')].reverse().map(c => M[c] || c).join(''));
    }
  });
  add('small-caps-text', 'Small Caps Text', 'Render lowercase letters as small capitals.', {
    fields: [TA('Hello World')],
    run(v, out) {
      const S = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ';
      outText(out, [...String(v.text || '')].map(c => { const i = c.charCodeAt(0); if (i >= 97 && i <= 122) return [...S][i - 97]; if (i >= 65 && i <= 90) return [...S][i - 65].toUpperCase(); return c; }).join(''));
    }
  });
  add('bold-text', 'Bold Text Generator', 'Turn text into bold unicode letters.', {
    fields: [TA('Hello world 2026')],
    run(v, out) {
      outText(out, [...String(v.text || '')].map(c => {
        const i = c.codePointAt(0);
        if (i >= 65 && i <= 90) return String.fromCodePoint(0x1D400 + i - 65);
        if (i >= 97 && i <= 122) return String.fromCodePoint(0x1D41A + i - 97);
        if (i >= 48 && i <= 57) return String.fromCodePoint(0x1D7CE + i - 48);
        return c;
      }).join(''));
    }
  });
  add('italic-text', 'Italic Text Generator', 'Turn text into italic unicode letters.', {
    fields: [TA('Hello world 2026')],
    run(v, out) {
      outText(out, [...String(v.text || '')].map(c => {
        const i = c.codePointAt(0);
        if (c === 'h') return 'ℎ';
        if (i >= 65 && i <= 90) return String.fromCodePoint(0x1D434 + i - 65);
        if (i >= 97 && i <= 122) return String.fromCodePoint(0x1D44E + i - 97);
        return c;
      }).join(''));
    }
  });
  add('circled-text', 'Circled Text Generator', 'Turn letters and digits into circled unicode characters.', {
    fields: [TA('Hello 2026')],
    run(v, out) {
      outText(out, [...String(v.text || '').toUpperCase()].map(c => {
        const i = c.codePointAt(0);
        if (i >= 65 && i <= 90) return String.fromCodePoint(0x24B6 + i - 65);
        if (i === 48) return '⓪';
        if (i >= 49 && i <= 57) return String.fromCodePoint(0x2460 + i - 49);
        return c;
      }).join(''));
    }
  });
  add('fullwidth-text', 'Fullwidth Text Generator', 'Convert ASCII characters to wide fullwidth forms.', {
    fields: [TA('Hello 2026')],
    run(v, out) { outText(out, [...String(v.text || '')].map(c => { const i = c.charCodeAt(0); return c === ' ' ? '　' : i >= 33 && i <= 126 ? String.fromCharCode(i + 0xFEE0) : c; }).join('')); }
  });
  add('zalgo-text', 'Zalgo Text Generator', 'Add glitchy combining marks to text.', {
    fields: [TA('Hello world'), { key: 'n', label: 'Intensity (1–5)', type: 'number', value: 2, min: 1, max: 5 }],
    run(v, out) {
      const n = Math.max(1, Math.min(5, +v.n || 2)); const UP = [0x0300, 0x0301, 0x0302, 0x0303, 0x0304, 0x0306, 0x0307, 0x0308, 0x030A, 0x030B, 0x0311, 0x0313], DOWN = [0x0316, 0x0317, 0x0318, 0x0319, 0x031C, 0x031D, 0x031E, 0x031F, 0x0320, 0x0324, 0x0325, 0x0326];
      outText(out, [...String(v.text || '')].map((c, i) => { if (/\s/.test(c)) return c; let r = c; for (let k = 0; k < n; k++) r += String.fromCharCode(UP[(i * 7 + k * 3) % UP.length]); for (let k = 0; k < n; k++) r += String.fromCharCode(DOWN[(i * 5 + k * 2) % DOWN.length]); return r; }).join(''));
    }
  });
  add('braille-text', 'Braille Translator', 'Convert letters and digits to Unicode braille patterns.', {
    fields: [TA('hello world')],
    run(v, out) {
      const D = { a: '1', b: '12', c: '14', d: '145', e: '15', f: '124', g: '1245', h: '125', i: '24', j: '245', k: '13', l: '123', m: '134', n: '1345', o: '135', p: '1234', q: '12345', r: '1235', s: '234', t: '2345', u: '136', v: '1236', w: '2456', x: '1346', y: '13456', z: '1356' };
      outText(out, [...String(v.text || '').toLowerCase()].map(c => {
        if (c === ' ') return ' ';
        if (/[a-z]/.test(c)) { let bits = 0; for (const d of D[c]) bits |= 1 << (+d - 1); return String.fromCharCode(0x2800 + bits); }
        return c;
      }).join(''));
    }
  });
  add('emoji-text', 'Text to Emoji Translator', 'Replace common words with matching emoji.', {
    fields: [TA('I love coffee and pizza on a sunny day')],
    run(v, out) {
      const M = { love: '❤️', coffee: '☕', pizza: '🍕', sunny: '☀️', day: '🌞', happy: '😊', sad: '😢', cat: '🐱', dog: '🐶', fire: '🔥', star: '⭐', rain: '🌧️', book: '📚', music: '🎵', food: '🍽️', work: '💼', home: '🏠', car: '🚗', plane: '✈️', money: '💰', time: '⏰', phone: '📱', heart: '❤️', tree: '🌳', flower: '🌸', sun: '☀️', moon: '🌙', water: '💧', snow: '❄️', party: '🎉', idea: '💡', check: '✅', warning: '⚠️' };
      outText(out, String(v.text || '').replace(/\b[A-Za-z]+\b/g, w => { const e = M[w.toLowerCase()]; return e || w; }));
    }
  });
  add('remove-emoji', 'Remove Emoji', 'Strip emoji and pictographs from text.', {
    fields: [TA('Hello 👋 world 🌍 — nice to meet you 😊')],
    run(v, out) { outText(out, String(v.text || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/[ \t]{2,}/g, ' ').trim()); }
  });
  add('emoji-counter', 'Emoji Counter', 'Count the emoji in your text.', {
    fields: [TA('Hello 👋 world 🌍 😊🎉')],
    run(v, out) { const m = String(v.text || '').match(/\p{Extended_Pictographic}/gu) || []; out.innerHTML = NT.kv([['Emoji count', m.length], ['Emoji', [...new Set(m)].join(' ') || '—']]); }
  });
  add('word-scrambler', 'Word Scrambler', 'Scramble the inner letters of each word.', {
    fields: [TA('The quick brown fox jumps over the lazy dog')],
    run(v, out) {
      outText(out, String(v.text || '').replace(/[A-Za-z]{4,}/g, w => {
        const mid = [...w.slice(1, -1)].map((c, i) => ({ c, k: (c.charCodeAt(0) * 31 + i * 17) % 97 })).sort((a, b) => a.k - b.k).map(x => x.c).join('');
        return w[0] + mid + w[w.length - 1];
      }));
    }
  });
  add('speak-text', 'Speak Text Aloud', 'Read the text aloud using your browser’s speech synthesis.', {
    fields: [{ key: 'text', label: 'Text to speak', type: 'textarea', rows: 5, value: 'Hello from Noerror Tools' }, { key: 'rate', label: 'Speed', type: 'number', value: 1, min: 0.5, max: 2, step: 0.1 }],
    run(v, out) {
      const t = v.text || '';
      let spoken = false;
      try { if (window.speechSynthesis && t) { const u = new SpeechSynthesisUtterance(t); u.rate = +v.rate || 1; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); spoken = true; } } catch (e) {}
      out.innerHTML = code(t) + '<p class="note">' + (spoken ? 'Speaking now — press the button to hear it again.' : 'Speech synthesis is not available in this browser, but your text is ready.') + '</p>';
      out.appendChild(TK.btn('Speak', () => { try { const u = new SpeechSynthesisUtterance(t); u.rate = +v.rate || 1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }));
    }
  });
})();
