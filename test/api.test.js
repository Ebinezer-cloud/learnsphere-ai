const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
delete process.env.ANTHROPIC_API_KEY;
const { createApp } = require('../server');
delete process.env.ANTHROPIC_API_KEY; // tests always use the offline engine

const TEXT = fs.readFileSync(path.join(__dirname, '../public/sample.js'), 'utf8').split('`')[1];

test('full learning flow', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ls-'));
  const server = createApp(dir);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${server.address().port}`;
  let cookie = '';
  const call = async (p, body, status = 200) => {
    const res = await fetch(base + p, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', cookie }, body: body && JSON.stringify(body) });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    assert.strictEqual(res.status, status, p);
    return res.json();
  };

  await call('/api/materials', null, 401);
  await call('/api/register', { username: 'tester', password: '123' }, 400);
  await call('/api/register', { username: 'tester', password: 'secret123' });
  await call('/api/materials', { title: 'x', text: 'short' }, 400);
  const added = await call('/api/materials', { title: 'Cells', text: TEXT, today: '2026-01-01' });
  assert.strictEqual(added.topics, 4);

  const plan = await call('/api/plan', { days: 7, minutes: 45, today: '2026-01-01' });
  assert.strictEqual(plan.days.length, 7);
  assert.ok(plan.days[0].tasks.length);
  await call('/api/plan/toggle', { taskId: plan.days[0].tasks[0].id });

  const quiz = await call('/api/quiz', { count: 8 });
  assert.strictEqual(quiz.questions.length, 8);
  assert.ok(quiz.questions.every((q) => q.answer === undefined && q.options.length >= 2));
  const first = await call('/api/quiz/submit', { id: quiz.id, answers: {}, today: '2026-01-01' });
  assert.strictEqual(first.correct, 0);
  await call('/api/quiz/submit', { id: quiz.id, answers: {} }, 404);

  const again = await call('/api/quiz', { count: 5 });
  const peek = JSON.parse(fs.readFileSync(path.join(dir, 'db.json'))).users.tester.quizzes[again.id];
  const answers = Object.fromEntries(peek.questions.map((q) => [q.id, q.answer]));
  const second = await call('/api/quiz/submit', { id: again.id, answers, today: '2026-01-02' });
  assert.strictEqual(second.correct, second.total);

  const progress = await call('/api/progress?today=2026-01-02');
  assert.strictEqual(progress.streak, 2);
  assert.strictEqual(progress.quizzes, 2);

  const single = await call('/api/quiz', { topicId: progress.topics[0].id });
  assert.ok(single.questions.length);
  assert.strictEqual((await call('/api/plan?today=2026-01-05')).days[0].date, '2026-01-05');

  const reply = await call('/api/chat', { message: 'What do mitochondria do?' });
  assert.match(reply.text, /Mitochondria/);
  assert.match((await call('/api/chat', { message: 'quantum chromodynamics' })).text, /could not find/);

  await call('/api/materials/delete', { id: added.id });
  assert.strictEqual((await call('/api/materials')).length, 0);
  await call('/api/logout', {});
  await call('/api/me', null, 401);
  await call('/api/login', { username: 'tester', password: 'wrong!!' }, 401);
  await call('/api/login', { username: 'tester', password: 'secret123' });
  const escape = await fetch(base + '/..%2fserver.js');
  assert.strictEqual(escape.status, 404);
});
