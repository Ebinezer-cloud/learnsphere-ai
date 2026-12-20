import { extractText } from './extract.js';
import { SAMPLE } from './sample.js';

const app = document.getElementById('app');
const $ = (s, r = app) => r.querySelector(s);
const $$ = (s, r = app) => [...r.querySelectorAll(s)];
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const pct = (m) => (m == null ? 0 : Math.round(m * 100));
let me = null, view = 'dashboard', seq = 0;

let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.textContent = ''), 4500);
}

async function api(path, body) {
  const res = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, today: today() }) } : undefined);
  const data = await res.json().catch(() => ({ error: 'Server error' }));
  if (!res.ok) {
    if (res.status === 401 && me) { me = null; showAuth(); }
    throw new Error(data.error);
  }
  return data;
}

// Run an action with the button disabled and errors shown.
async function busy(btn, fn) {
  if (btn) btn.disabled = true;
  try { await fn(); } catch (e) { toast(e.message); } finally { if (btn) btn.disabled = false; }
}

function showAuth() {
  let register = true;
  const draw = () => {
    app.innerHTML = `<div class="auth">
      <div><div class="logo">🔥 Learn<span>Sphere</span> AI</div>
        <h1 style="margin-top:20px">Turn your notes into <span class="accent">mastery</span>.</h1>
        <p class="dim">Upload study material, take quizzes built from it, follow a plan that adapts to your weak spots, and ask your AI tutor anything.</p></div>
      <form class="card">
        <h2>${register ? 'Create your account' : 'Welcome back'}</h2>
        <label>Username<input name="username" autocomplete="username" required></label>
        <label>Password<input name="password" type="password" autocomplete="${register ? 'new-password' : 'current-password'}" required minlength="6"></label>
        <div class="row between"><button type="submit">${register ? 'Sign up' : 'Log in'}</button>
        <button type="button" class="ghost" id="swap">${register ? 'I have an account' : 'Create account'}</button></div>
      </form></div>`;
    $('#swap').onclick = () => { register = !register; draw(); };
    $('form').onsubmit = (e) => {
      e.preventDefault();
      busy(e.submitter, async () => {
        await api(register ? 'register' : 'login', Object.fromEntries(new FormData(e.target)));
        await boot();
      });
    };
  };
  draw();
}

const NAV = [['dashboard', '📊 Dashboard'], ['materials', '📚 Materials'], ['quiz', '❓ Quiz'], ['plan', '🗓️ Study plan'], ['tutor', '🤖 AI tutor']];

function shell() {
  app.innerHTML = `<div class="shell"><nav aria-label="Main">
    <div class="logo">🔥 Learn<span>Sphere</span></div>
    ${NAV.map(([k, label]) => `<button data-view="${k}">${label}</button>`).join('')}
    <div class="spacer"></div>
    <div class="small dim">${esc(me.username)} · ${me.ai ? 'AI mode on' : 'offline mode'}</div>
    <button id="logout">🚪 Log out</button></nav><main></main></div>`;
  $$('[data-view]').forEach((b) => (b.onclick = () => go(b.dataset.view)));
  $('#logout').onclick = () => busy(null, async () => { await api('logout', {}); me = null; showAuth(); });
}

async function go(name, arg) {
  view = name;
  const mine = ++seq;
  $$('[data-view]').forEach((b) => (b.dataset.view === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  const page = document.createElement('div');
  try {
    const draw = await VIEWS[name](arg);
    if (mine !== seq || !me) return; // the user already moved on
    $('main').replaceChildren(page);
    draw(page);
    scrollTo(0, 0);
  } catch (e) { toast(e.message); }
}

function chart(history) {
  if (!history.length) return '<p class="dim">Your quiz scores will appear here.</p>';
  const W = 640, H = 200, n = history.length, step = (W - 40) / Math.max(n, 8);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Recent quiz scores">
    <defs><linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#6d0808"/><stop offset="1" stop-color="#ff5a1f"/></linearGradient></defs>
    ${[0, 50, 100].map((v) => `<line x1="34" x2="${W}" y1="${175 - v * 1.6}" y2="${175 - v * 1.6}" stroke="#2e1717"/><text x="0" y="${179 - v * 1.6}" fill="#a89494" font-size="11">${v}%</text>`).join('')}
    ${history.map((h, i) => `<rect x="${40 + i * step}" y="${175 - Math.max(h.score, 2) * 1.6}" width="${step * 0.65}" height="${Math.max(h.score, 2) * 1.6}" rx="3" fill="url(#g)"><title>${esc(h.title)}: ${h.score}% on ${h.date}</title></rect>`).join('')}
    <text x="40" y="194" fill="#a89494" font-size="11">${history[0].date}</text>
    <text x="${W}" y="194" fill="#a89494" font-size="11" text-anchor="end">${history[n - 1].date}</text></svg>`;
}

const topicRow = (t) => `<div class="topic"><div>${esc(t.name)}</div><div class="bar"><i style="width:${pct(t.mastery)}%"></i></div><div class="small dim">${t.mastery == null ? 'New' : pct(t.mastery) + '%'}</div></div>`;

const VIEWS = {
  async dashboard() {
    const p = await api('progress?today=' + today());
    return (el) => {
      const weak = p.topics.filter((t) => t.mastery != null).sort((a, b) => a.mastery - b.mastery);
      const list = weak.length ? [...weak, ...p.topics.filter((t) => t.mastery == null)] : p.topics;
      el.innerHTML = `<h1>Your progress</h1>
        <div class="grid">
          <div class="card stat"><b>${p.streak}</b>day streak 🔥</div>
          <div class="card stat"><b>${p.quizzes}</b>quizzes taken</div>
          <div class="card stat"><b>${p.accuracy == null ? '–' : p.accuracy + '%'}</b>accuracy (${p.answered} answered)</div>
          <div class="card stat"><b>${p.materials}</b>materials</div>
        </div>
        ${p.materials ? '' : '<div class="card"><h2>Start here</h2><p>Add your first study material to unlock quizzes, a study plan and the tutor.</p><button id="start">Add material</button></div>'}
        <div class="card"><h2>Score history</h2>${chart(p.history)}</div>
        <div class="card"><h2>Topic mastery, weakest first</h2>${list.map(topicRow).join('') || '<p class="dim">No topics yet.</p>'}</div>`;
      $('#start', el)?.addEventListener('click', () => go('materials'));
    };
  },

  async materials() {
    const items = await api('materials');
    return (el) => {
      el.innerHTML = `<h1>Study materials</h1>
        <form class="card">
          <h2>Add material</h2>
          <label>Upload a file (PDF, DOCX, TXT, MD)<input type="file" id="file" accept=".pdf,.docx,.txt,.md,.markdown,.csv"></label>
          <label>Title<input name="title" maxlength="100" required></label>
          <label>Text (filled in from your file, or paste your notes)<textarea name="text" required></textarea></label>
          <div class="row"><button type="submit">Save material</button><button type="button" class="ghost" id="sample">Try a sample</button></div>
        </form>
        ${items.map((m) => `<div class="card">
          <div class="row between"><h2>${esc(m.title)}</h2><span class="small dim">${m.words} words · ${m.created}</span></div>
          ${m.topics.map(topicRow).join('')}
          <div class="row" style="margin-top:14px"><button data-quiz="${m.id}">Quiz me</button><button class="ghost" data-del="${m.id}">Delete</button></div></div>`).join('')}`;
      const form = $('form', el);
      $('#file', el).onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        toast('Reading ' + file.name + '…');
        try {
          const text = (await extractText(file)).trim();
          if (!text) throw new Error('No text found. Scanned PDFs are pictures and cannot be read.');
          form.elements.text.value = text;
          if (!form.elements.title.value) form.elements.title.value = file.name.replace(/\.\w+$/, '');
          toast('File loaded. Press “Save material”.');
        } catch (err) { toast(err.message); }
      };
      $('#sample', el).onclick = () => { form.elements.title.value = SAMPLE.title; form.elements.text.value = SAMPLE.text; };
      form.onsubmit = (e) => {
        e.preventDefault();
        busy(e.submitter, async () => {
          const r = await api('materials', { title: form.elements.title.value, text: form.elements.text.value });
          toast(`Saved. Found ${r.topics} topic(s).`);
          go('materials');
        });
      };
      $$('[data-quiz]', el).forEach((b) => (b.onclick = () => go('quiz', { materialId: b.dataset.quiz })));
      $$('[data-del]', el).forEach((b) => (b.onclick = () => {
        if (b.dataset.sure) return busy(b, async () => { await api('materials/delete', { id: b.dataset.del }); go('materials'); });
        b.dataset.sure = 1;
        b.textContent = 'Click again to delete';
      }));
    };
  },

  async quiz(arg = {}) {
    const items = await api('materials');
    return (el) => {
      el.innerHTML = `<h1>Quiz generator</h1>
        <div class="card"><div class="row">
          <label>Material<select id="mat"><option value="">All materials</option>${items.map((m) => `<option value="${m.id}">${esc(m.title)}</option>`).join('')}</select></label>
          <label>Questions<select id="count"><option>5</option><option selected>8</option><option>12</option><option>20</option></select></label>
          <button id="make">Generate quiz</button></div>
          <p class="small dim">Weaker topics get more questions.</p></div><div id="area"></div>`;
      $('#mat', el).value = arg.materialId || '';
      const make = (extra) => busy($('#make', el), async () => {
        $('#area', el).innerHTML = '<p class="dim">Forging your questions…</p>';
        try {
          const q = await api('quiz', { count: $('#count', el).value, materialId: $('#mat', el).value, ...extra });
          play($('#area', el), q);
        } catch (e) { $('#area', el).innerHTML = ''; throw e; }
      });
      $('#make', el).onclick = () => make();
      if (arg.topicId) make({ topicId: arg.topicId });
      else if (arg.materialId) make();
    };
  },

  async plan() {
    const plan = await api('plan?today=' + today());
    return (el) => {
      const tasks = plan ? plan.days.flatMap((d) => d.tasks) : [];
      const done = tasks.filter((t) => t.done).length;
      el.innerHTML = `<h1>Adaptive study plan</h1>
        <form class="card"><div class="row">
          <label>Days until your exam<input name="days" type="number" min="1" max="60" value="${plan?.settings.days || 7}" required></label>
          <label>Minutes per day<input name="minutes" type="number" min="10" max="480" value="${plan?.settings.minutes || 45}" required></label>
          <button type="submit">${plan ? 'Rebuild plan' : 'Create plan'}</button></div>
          <p class="small dim">The plan updates itself after every quiz: weak topics come back sooner and more often.</p></form>
        ${plan ? `<p>${done} of ${tasks.length} tasks done</p><div class="bar" style="margin-bottom:16px"><i style="width:${tasks.length ? (done / tasks.length) * 100 : 0}%"></i></div>` : ''}
        ${(plan?.days || []).filter((d) => d.tasks.length).map((d) => `<div class="card">
          <h2>${d.date === today() ? '🔥 Today' : new Date(d.date + 'T00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
          <span class="chip">${d.tasks.reduce((a, t) => a + t.minutes, 0)} min</span></h2>
          ${d.tasks.map((t) => `<div class="task ${t.done ? 'done' : ''}">
            <div class="grow"><b>${esc(t.kind)}</b> · ${esc(t.topic)} <span class="small dim">${t.minutes} min</span></div>
            <button class="ghost" data-read="${t.materialId}" data-topic="${t.topicId}">Read</button>
            <button class="ghost" data-test="${t.topicId}" data-mat="${t.materialId}">Quiz</button>
            <button data-toggle="${t.id}" aria-pressed="${t.done}">${t.done ? 'Undo' : 'Done'}</button></div>`).join('')}</div>`).join('')}
        <div id="reader"></div>`;
      const form = $('form', el);
      form.onsubmit = (e) => {
        e.preventDefault();
        busy(e.submitter, async () => { await api('plan', Object.fromEntries(new FormData(form))); go('plan'); });
      };
      $$('[data-toggle]', el).forEach((b) => (b.onclick = () => busy(b, async () => {
        const y = scrollY;
        await api('plan/toggle', { taskId: b.dataset.toggle });
        await go('plan');
        scrollTo(0, y);
      })));
      $$('[data-test]', el).forEach((b) => (b.onclick = () => go('quiz', { topicId: b.dataset.test, materialId: b.dataset.mat })));
      $$('[data-read]', el).forEach((b) => (b.onclick = () => busy(b, async () => {
        const m = await api('material?id=' + b.dataset.read);
        const t = m.topics.find((x) => x.id === b.dataset.topic);
        const box = $('#reader', el);
        box.innerHTML = `<div class="card"><h2>${esc(t.name)}</h2><p>${esc(t.text)}</p></div>`;
        box.scrollIntoView({ behavior: 'smooth' });
      })));
    };
  },

  async tutor() {
    const [chat, items] = await Promise.all([api('chat'), api('materials')]);
    return (el) => {
      el.innerHTML = `<h1>AI tutor</h1>
        ${me.ai ? '' : '<p class="small dim">Offline mode: the tutor finds and quotes the relevant parts of your notes. Add an API key (see README) for full conversational answers.</p>'}
        <div class="card"><div id="messages" aria-live="polite"></div></div>
        <form class="card"><div class="row">
          <label>Search in<select id="mat"><option value="">All materials</option>${items.map((m) => `<option value="${m.id}">${esc(m.title)}</option>`).join('')}</select></label></div>
          <label>Your question<input id="q" autocomplete="off" maxlength="2000" required></label>
          <div class="row"><button type="submit">Ask tutor</button><button type="button" class="ghost" id="clear">Clear chat</button></div></form>`;
      const box = $('#messages', el);
      const add = (role, text) => {
        const d = document.createElement('div');
        d.className = 'msg ' + role;
        d.textContent = text;
        box.append(d);
        box.scrollTop = box.scrollHeight;
        return d;
      };
      chat.forEach((m) => add(m.role, m.text));
      if (!chat.length) add('assistant', 'Hi! Ask me anything about your study material.');
      $('form', el).onsubmit = (e) => {
        e.preventDefault();
        const input = $('#q', el);
        const message = input.value.trim();
        if (!message) return;
        busy(e.submitter, async () => {
          add('user', message);
          input.value = '';
          const wait = add('assistant', 'Thinking…');
          try {
            wait.textContent = (await api('chat', { message, materialId: $('#mat', el).value })).text;
          } catch (err) { wait.remove(); input.value = message; throw err; }
          box.scrollTop = box.scrollHeight;
        });
      };
      $('#clear', el).onclick = () => busy(null, async () => { await api('chat/clear', {}); go('tutor'); });
    };
  },
};

function play(area, quiz) {
  const answers = {};
  area.innerHTML = `<h2>${esc(quiz.title)}</h2>${quiz.note ? `<p class="dim">${esc(quiz.note)}</p>` : ''}
    ${quiz.questions.map((q, i) => `<div class="card" data-q="${q.id}">
      <div class="row between"><span class="chip">${esc(q.type)}</span><span class="small dim">${esc(q.topic)}</span></div>
      <p style="margin-top:10px">${i + 1}. ${esc(q.prompt)}</p>
      ${q.options.map((o, j) => `<button class="option" data-i="${j}" aria-pressed="false">${esc(o)}</button>`).join('')}
      <div class="why small dim"></div></div>`).join('')}
    <button id="submit">Submit answers</button><div id="result"></div>`;
  $$('[data-q]', area).forEach((card) => $$('.option', card).forEach((b) => (b.onclick = () => {
    answers[card.dataset.q] = +b.dataset.i;
    $$('.option', card).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  })));
  $('#submit', area).onclick = (e) => {
    const btn = e.currentTarget;
    const missing = quiz.questions.length - Object.keys(answers).length;
    if (missing && !btn.dataset.sure) {
      btn.dataset.sure = 1;
      return toast(`${missing} question(s) unanswered. Press submit again to finish anyway.`);
    }
    busy(btn, async () => {
      const r = await api('quiz/submit', { id: quiz.id, answers });
      for (const res of r.results) {
        const card = $(`[data-q="${res.id}"]`, area);
        $$('.option', card).forEach((b) => {
          b.disabled = true;
          if (+b.dataset.i === res.answer) b.classList.add('right');
          else if (+b.dataset.i === answers[res.id]) b.classList.add('wrong');
        });
        $('.why', card).textContent = `${res.correct ? '✅ Correct.' : '❌ Not quite.'} ${res.source}`;
      }
      btn.remove();
      $('#result', area).innerHTML = `<div class="card stat"><b>${r.correct} / ${r.total}</b>
        ${r.changes.map((c) => `<div class="small">${esc(c.topic)}: ${c.before == null ? 'new' : pct(c.before) + '%'} → ${pct(c.after)}%</div>`).join('')}</div>`;
      $('#result', area).scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };
}

async function boot() {
  try { me = await api('me'); } catch { me = null; return showAuth(); }
  shell();
  go('dashboard');
}
boot();
