const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Load .env without any dependency.
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const { createStore } = require('./lib/store');
const nlp = require('./lib/nlp');
const ai = require('./lib/ai');
const { buildPlan, addDays } = require('./lib/plan');

const PUBLIC = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml' };

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const bad = (msg, status = 400) => { throw new HttpError(status, msg); };
const clamp = (v, lo, hi, dflt) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : dflt);
const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : new Date().toISOString().slice(0, 10));

function createApp(dataDir = process.env.DATA_DIR || path.join(__dirname, 'data')) {
  const store = createStore(dataDir);
  const { db } = store;
  const attempts = new Map(); // failed logins

  const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
  const allTopics = (u, materialId) => u.materials.filter((m) => !materialId || m.id === materialId).flatMap((m) => m.topics.map((t) => ({ ...t, materialId: m.id })));

  function startSession(res, username) {
    const token = crypto.randomBytes(32).toString('hex');
    db.sessions[token] = { username, expires: Date.now() + 30 * 864e5 };
    res.setHeader('Set-Cookie', `ls=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000`);
  }
  const token = (req) => ((req.headers.cookie || '').match(/(?:^|;\s*)ls=([a-f0-9]{64})/) || [])[1];
  function currentUser(req) {
    const s = db.sessions[token(req)];
    return s && s.expires > Date.now() ? db.users[s.username] : null;
  }

  function summary(u, today) {
    const dates = new Set(u.attempts.map((a) => a.date));
    let streak = 0;
    let d = dates.has(today) ? today : addDays(today, -1);
    while (dates.has(d)) { streak++; d = addDays(d, -1); }
    const total = u.attempts.reduce((a, x) => a + x.total, 0);
    const correct = u.attempts.reduce((a, x) => a + x.correct, 0);
    return {
      streak, quizzes: u.attempts.length, answered: total,
      accuracy: total ? Math.round((correct / total) * 100) : null,
      materials: u.materials.length,
      topics: allTopics(u).map((t) => ({ id: t.id, name: t.name, materialId: t.materialId, mastery: u.mastery[t.id] ?? null })),
      history: u.attempts.slice(-20).map((a) => ({ date: a.date, score: Math.round((a.correct / a.total) * 100), title: a.title })),
    };
  }

  function rebuildPlan(u, today) {
    if (!u.plan) return;
    const old = u.plan.days.find((d) => d.date === today);
    const done = old ? old.tasks.filter((t) => t.done) : [];
    u.plan.days = buildPlan(allTopics(u), u.mastery, u.plan.settings, today, done);
  }

  const routes = {
    'POST /api/register': (req, res, body) => {
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!/^[a-z0-9_.-]{3,30}$/.test(username) || ['__proto__', 'constructor', 'prototype'].includes(username)) bad('Username: 3-30 letters, numbers, . _ -');
      if (password.length < 6 || password.length > 200) bad('Password must be at least 6 characters');
      if (Object.hasOwn(db.users, username)) bad('That username is taken', 409);
      const salt = crypto.randomBytes(16).toString('hex');
      db.users[username] = { username, salt, hash: hash(password, salt), materials: [], mastery: {}, attempts: [], quizzes: {}, plan: null, chat: [] };
      startSession(res, username);
      return { username };
    },
    'POST /api/login': (req, res, body) => {
      const username = String(body.username || '').trim().toLowerCase();
      const a = attempts.get(username);
      if (a && a.n >= 8 && Date.now() - a.at < 60000) bad('Too many tries. Wait a minute.', 429);
      const u = Object.hasOwn(db.users, username) ? db.users[username] : null;
      const password = String(body.password || '').slice(0, 200);
      if (!u || !crypto.timingSafeEqual(Buffer.from(u.hash), Buffer.from(hash(password, u.salt)))) {
        attempts.set(username, { n: (a && Date.now() - a.at < 60000 ? a.n : 0) + 1, at: Date.now() });
        bad('Wrong username or password', 401);
      }
      attempts.delete(username);
      startSession(res, username);
      return { username };
    },
    'POST /api/logout': (req, res) => {
      delete db.sessions[token(req)];
      res.setHeader('Set-Cookie', 'ls=; Path=/; Max-Age=0');
      return { ok: true };
    },
  };

  const authed = {
    'GET /api/me': (u) => ({ username: u.username, ai: ai.enabled() }),
    'GET /api/progress': (u, body, q) => summary(u, day(q.get('today'))),

    'GET /api/materials': (u) => u.materials.map((m) => ({ id: m.id, title: m.title, created: m.created, words: m.words, topics: m.topics.map((t) => ({ id: t.id, name: t.name, mastery: u.mastery[t.id] ?? null })) })),
    'GET /api/material': (u, body, q) => u.materials.find((m) => m.id === q.get('id')) || bad('Material not found', 404),
    'POST /api/materials': (u, body) => {
      const title = String(body.title || '').trim().slice(0, 100);
      const text = String(body.text || '').trim();
      if (!title) bad('Give your material a title');
      if (text.length < 200) bad('Need at least 200 characters of readable text (scanned image PDFs have none)');
      if (text.length > 400000) bad('Too large: keep it under 400,000 characters');
      if (u.materials.length >= 50) bad('Limit of 50 materials reached');
      const topics = nlp.splitTopics(title, text);
      if (!topics.length) bad('Could not find readable sentences in that text');
      const m = { id: nlp.id(), title, created: day(body.today), words: text.split(/\s+/).length, topics };
      u.materials.push(m);
      rebuildPlan(u, day(body.today));
      return { id: m.id, topics: topics.length };
    },
    'POST /api/materials/delete': (u, body) => {
      const m = u.materials.find((x) => x.id === body.id) || bad('Material not found', 404);
      for (const t of m.topics) delete u.mastery[t.id];
      u.materials = u.materials.filter((x) => x !== m);
      if (u.plan) for (const d of u.plan.days) d.tasks = d.tasks.filter((t) => t.materialId !== m.id);
      rebuildPlan(u, day(body.today));
      return { ok: true };
    },

    'POST /api/quiz': async (u, body) => {
      let topics = allTopics(u, body.materialId);
      if (body.topicId) topics = allTopics(u).filter((t) => t.id === body.topicId);
      if (!topics.length) bad('Upload study material first');
      const count = clamp(body.count, 3, 20, 8);
      let questions, note = '';
      if (ai.enabled()) {
        try { questions = await ai.quiz(topics, u.mastery, count); }
        catch (e) { console.error(e.message); note = 'AI was unavailable, so this quiz was built offline.'; }
      }
      if (!questions) questions = nlp.buildQuiz(topics, u.mastery, count);
      // A single topic is often too small to supply wrong options, so borrow from the rest.
      if (!questions.length && body.topicId) questions = nlp.buildQuiz(allTopics(u, topics[0].materialId), u.mastery, count);
      if (!questions.length) bad('Not enough text to build questions. Add more material.');
      const quizId = nlp.id();
      const title = body.topicId ? topics[0].name : body.materialId ? u.materials.find((m) => m.id === body.materialId).title : 'Mixed quiz';
      u.quizzes = { [quizId]: { title, questions } };
      return { id: quizId, title, note, questions: questions.map(({ id, type, prompt, options, topic }) => ({ id, type, prompt, options, topic })) };
    },
    'POST /api/quiz/submit': (u, body) => {
      const quiz = (Object.hasOwn(u.quizzes, body.id) && u.quizzes[body.id]) || bad('This quiz has expired. Start a new one.', 404);
      const answers = body.answers || {};
      const byTopic = {};
      const results = quiz.questions.map((q) => {
        const ok = answers[q.id] === q.answer;
        const t = (byTopic[q.topicId] ||= { right: 0, n: 0, name: q.topic });
        t.n++; if (ok) t.right++;
        return { id: q.id, correct: ok, answer: q.answer, source: q.source };
      });
      const changes = Object.entries(byTopic).map(([tid, t]) => {
        const before = u.mastery[tid] ?? null;
        const base = before ?? 0.35;
        const after = base + Math.min(0.75, 0.25 * t.n) * (t.right / t.n - base);
        u.mastery[tid] = Math.round(after * 100) / 100;
        return { topic: t.name, before, after: u.mastery[tid] };
      });
      const correct = results.filter((r) => r.correct).length;
      u.attempts.push({ date: day(body.today), title: quiz.title, correct, total: results.length });
      delete u.quizzes[body.id];
      rebuildPlan(u, day(body.today));
      return { correct, total: results.length, results, changes };
    },

    'GET /api/plan': (u, body, q) => {
      // Missed days are rescheduled from today.
      const today = day(q.get('today'));
      if (u.plan && u.plan.days.length && u.plan.days[0].date < today) { rebuildPlan(u, today); store.save(); }
      return u.plan;
    },
    'POST /api/plan': (u, body) => {
      if (!u.materials.length) bad('Upload study material first');
      const settings = { days: clamp(body.days, 1, 60, 7), minutes: clamp(body.minutes, 10, 480, 45) };
      u.plan = { settings, days: [] };
      rebuildPlan(u, day(body.today));
      return u.plan;
    },
    'POST /api/plan/toggle': (u, body) => {
      const task = u.plan && u.plan.days.flatMap((d) => d.tasks).find((t) => t.id === body.taskId);
      if (!task) bad('Task not found', 404);
      task.done = !task.done;
      return { done: task.done };
    },

    'GET /api/chat': (u) => u.chat,
    'POST /api/chat/clear': (u) => { u.chat = []; return { ok: true }; },
    'POST /api/chat': async (u, body) => {
      const question = String(body.message || '').trim().slice(0, 2000);
      if (!question) bad('Type a question');
      const passages = nlp.search(allTopics(u, body.materialId), question);
      let text, mode = 'notes';
      if (ai.enabled()) {
        try { text = await ai.tutor(passages, u.chat.slice(-10), question); mode = 'ai'; }
        catch (e) { console.error(e.message); }
      }
      if (!text) {
        text = passages.length
          ? 'Here is what your notes say:\n\n' + passages.slice(0, 3).map((p) => `• ${p.text}\n  (from "${p.topic}")`).join('\n\n') + '\n\nNow try explaining it in your own words, or take a quiz on this topic.'
          : 'I could not find that in your notes. Try different keywords, or upload material that covers it. (Add an API key to let the tutor answer general questions.)';
      }
      u.chat.push({ role: 'user', text: question }, { role: 'assistant', text });
      u.chat = u.chat.slice(-60);
      return { text, mode };
    },
  };

  function readBody(req) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let size = 0, over = false;
      req.on('data', (c) => {
        size += c.length;
        if (size > 3e6) over = true; else chunks.push(c);
      });
      req.on('end', () => {
        if (over) return reject(new HttpError(413, 'Upload is too large'));
        try {
          const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          resolve(v && typeof v === 'object' ? v : {});
        } catch { reject(new HttpError(400, 'Invalid JSON')); }
      });
      req.on('error', reject);
    });
  }

  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    const json = (status, data) => {
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(JSON.stringify(data));
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname.startsWith('/api/')) {
        const key = `${req.method} ${url.pathname}`;
        let body = {};
        if (req.method === 'POST') {
          if (!(req.headers['content-type'] || '').startsWith('application/json')) bad('JSON required', 415);
          body = await readBody(req);
        }
        let result;
        if (Object.hasOwn(routes, key)) result = routes[key](req, res, body);
        else if (Object.hasOwn(authed, key)) {
          const u = currentUser(req) || bad('Please log in', 401);
          result = await authed[key](u, body, url.searchParams);
        } else bad('Not found', 404);
        if (req.method === 'POST') store.save();
        return json(200, result);
      }
      const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
      const file = path.resolve(PUBLIC, rel);
      if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) bad('Not found', 404);
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      fs.createReadStream(file).pipe(res);
    } catch (e) {
      if (!e.status) console.error(e);
      if (!res.headersSent) json(e.status || 500, { error: e.status ? e.message : 'Something went wrong' });
    }
  });
}

if (require.main === module) {
  const port = +process.env.PORT || 3000;
  const host = process.env.HOST || '127.0.0.1';
  createApp().listen(port, host, () => {
    console.log(`\n🔥 LearnSphere AI running at http://localhost:${port}`);
    console.log(ai.enabled() ? 'AI mode: on' : 'AI mode: off (offline engine). Add ANTHROPIC_API_KEY in .env to enable.');
  });
}
module.exports = { createApp };
