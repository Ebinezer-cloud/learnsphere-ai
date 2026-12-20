// Offline study engine: topic splitting, key terms, quiz building and search.
const crypto = require('crypto');

const STOP = new Set(('a an and are as at be because been being but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its itself just me more most my no nor not of off on once only or other our out over own same she should so some such than that the their them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your also may might must shall one two three first second many much like used using use uses make makes made called known another however therefore thus often usually include includes including example important different new way every both between after before about into onto upon within without').split(' '));

const id = () => crypto.randomBytes(6).toString('hex');
const words = (t) => (t.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'-]*/gu) || []);
const content = (t) => words(t).filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w));

function shuffle(a) {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function sentences(text) {
  return text.replace(/\s+/g, ' ').split(/(?<=[.!?।])\s+(?=[\p{Lu}\p{Lo}\p{N}"'(])/u).map((s) => s.trim()).filter(Boolean);
}

const isHeading = (line) => {
  const l = line.trim();
  if (!l || l.length > 70) return false;
  if (/^#{1,4}\s+\S/.test(l)) return true;
  if (/[.!?,;:]$/.test(l) || /^[-*•]/.test(l)) return false;
  return l.split(/\s+/).length <= 8 && /^[\p{Lu}\p{Lo}\p{N}]/u.test(l);
};

function topTerms(text, limit = 40) {
  const count = new Map();
  const display = new Map();
  for (const s of sentences(text)) {
    const tokens = s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'-]*/gu) || [];
    let prev = null;
    for (const tok of tokens) {
      const w = tok.toLowerCase();
      const ok = w.length > 3 && !STOP.has(w) && !/^\d+$/.test(w);
      if (ok) {
        count.set(w, (count.get(w) || 0) + 1);
        if (!display.has(w)) display.set(w, tok);
        if (prev) {
          const bi = prev + ' ' + w;
          count.set(bi, (count.get(bi) || 0) + 1);
          if (!display.has(bi)) display.set(bi, display.get(prev) + ' ' + tok);
        }
      }
      prev = ok ? w : null;
    }
  }
  return [...count.entries()]
    .filter(([t, c]) => !t.includes(' ') || c > 1)
    .map(([t, c]) => [t, c * (t.includes(' ') ? 2.2 : 1) * Math.min(t.length, 12) / 8])
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([t]) => display.get(t));
}

// Split a document into topics, using headings when the text has them.
function splitTopics(title, text) {
  const sections = [];
  let cur = { name: '', body: [] };
  const lines = text.replace(/\r/g, '').split('\n');
  lines.forEach((line, i) => {
    const next = (lines.slice(i + 1).find((l) => l.trim()) || '').trim();
    if (isHeading(line) && next.length > 40) {
      if (cur.body.join(' ').trim()) sections.push(cur);
      cur = { name: line.replace(/^#+\s*/, '').trim(), body: [] };
    } else cur.body.push(line);
  });
  if (cur.body.join(' ').trim()) sections.push(cur);

  const out = [];
  for (const sec of sections) {
    const ss = sentences(sec.body.join(' '));
    let chunk = [], size = 0, part = 1;
    const flush = () => {
      if (!chunk.length) return;
      const body = chunk.join(' ');
      let name = sec.name || topTerms(body, 2).join(' & ') || title;
      if (sec.name && part > 1) name += ` (part ${part})`;
      out.push({ id: id(), name: name.slice(0, 80), text: body });
      part++; chunk = []; size = 0;
    };
    for (const s of ss) {
      chunk.push(s); size += s.split(' ').length;
      if (size >= 260) flush();
    }
    flush();
  }
  return out.slice(0, 40);
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const termRe = (t, flags = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}])${esc(t)}(?![\\p{L}\\p{N}])`, flags);

// topics: [{id,name,text,materialId}], mastery: {topicId: 0..1}
function buildQuiz(topics, mastery, count) {
  const all = topics.map((t) => t.text).join('\n');
  const pool = topTerms(all, 80);
  const used = new Set();
  const perTopic = topics.map((t) => {
    const terms = [...new Set([...topTerms(t.text, 12), ...pool])];
    const cands = [];
    for (const s of shuffle(sentences(t.text))) {
      if (s.length < 40 || s.length > 320) continue;
      const hits = terms.filter((k) => termRe(k).test(s));
      if (hits.length) cands.push({ s, term: hits.find((h) => !used.has(h.toLowerCase())) || hits[0] });
    }
    return { t, cands, weight: 1.15 - (mastery[t.id] ?? 0.35) };
  }).filter((x) => x.cands.length);

  const questions = [];
  const picked = new Map();
  while (questions.length < count) {
    // Weaker topics get more questions.
    const open = perTopic.filter((x) => x.cands.length);
    if (!open.length) break;
    open.sort((a, b) => b.weight / (1 + (picked.get(b.t.id) || 0)) - a.weight / (1 + (picked.get(a.t.id) || 0)));
    const x = open[0];
    const { s, term } = x.cands.shift();
    if (questions.some((q) => q.source === s)) continue;
    const q = makeQuestion(s, term, pool, questions.length);
    if (!q) continue;
    used.add(term.toLowerCase());
    picked.set(x.t.id, (picked.get(x.t.id) || 0) + 1);
    questions.push({ ...q, id: id(), topicId: x.t.id, topic: x.t.name, source: s });
  }
  return shuffle(questions);
}

function makeQuestion(sentence, term, pool, n) {
  const low = term.toLowerCase();
  const others = shuffle(pool.filter((p) => {
    const l = p.toLowerCase();
    return !l.includes(low) && !low.includes(l) && !termRe(p).test(sentence);
  }));
  if (!others.length) return null;
  const blank = sentence.replace(termRe(term, 'giu'), '_____');
  if (n % 4 === 3) {
    const truth = crypto.randomInt(2) === 0;
    const shown = truth ? sentence : sentence.replace(termRe(term, 'giu'), others[0].toLowerCase());
    return { type: 'True or false', prompt: shown, options: ['True', 'False'], answer: truth ? 0 : 1 };
  }
  if (others.length < 3) return null;
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  const options = shuffle([term, ...others.slice(0, 3)].map(cap));
  return { type: 'Fill the blank', prompt: blank, options, answer: options.indexOf(cap(term)) };
}

// BM25 search over sentence passages.
function search(topics, query, k = 4) {
  const docs = [];
  for (const t of topics) {
    const ss = sentences(t.text);
    for (let i = 0; i < ss.length; i += 2) {
      const text = ss.slice(i, i + 3).join(' ');
      docs.push({ topic: t.name, text, tokens: content(t.name + ' ' + text).map(stem) });
    }
  }
  const q = [...new Set(content(query).map(stem))];
  if (!q.length || !docs.length) return [];
  const avg = docs.reduce((a, d) => a + d.tokens.length, 0) / docs.length;
  const df = new Map(q.map((w) => [w, docs.filter((d) => d.tokens.includes(w)).length]));
  return docs.map((d) => {
    let score = 0, matched = 0;
    for (const w of q) {
      const f = d.tokens.filter((t) => t === w).length;
      if (!f) continue;
      matched++;
      const idf = Math.log(1 + (docs.length - df.get(w) + 0.5) / (df.get(w) + 0.5));
      score += idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * d.tokens.length / avg));
    }
    return { ...d, score, matched };
  }).filter((d) => d.matched >= Math.ceil(q.length / 3)).sort((a, b) => b.score - a.score).slice(0, k);
}
const stem = (w) => (w.length > 4 ? w.replace(/(ing|ies|es|ed|s)$/, '') : w);

module.exports = { id, sentences, splitTopics, topTerms, buildQuiz, search, shuffle };
