// Adaptive study plan: weakest topics first, with spaced reviews.
const { id } = require('./nlp');

const addDays = (date, n) => {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

function buildPlan(topics, mastery, { days, minutes }, today, doneToday = []) {
  const plan = Array.from({ length: days }, (_, i) => ({ date: addDays(today, i), tasks: [] }));
  const used = plan.map(() => 0);
  plan[0].tasks.push(...doneToday);
  used[0] = doneToday.reduce((a, t) => a + t.minutes, 0);
  const finished = new Set(doneToday.map((t) => t.topicId));

  const place = (from, task) => {
    for (let d = from; d < days; d++) {
      // A day always accepts at least one task, even with a very small budget.
      if (used[d] + task.minutes <= minutes || used[d] === 0) {
        plan[d].tasks.push({ id: id(), done: false, ...task });
        used[d] += task.minutes;
        return d;
      }
    }
    return -1;
  };

  const ranked = topics.filter((t) => !finished.has(t.id))
    .map((t, order) => ({ t, order, m: mastery[t.id] }))
    .sort((a, b) => (a.m ?? 0.35) - (b.m ?? 0.35) || a.order - b.order);

  const reviews = [];
  for (const { t, m } of ranked) {
    const base = { topicId: t.id, topic: t.name, materialId: t.materialId };
    const kind = m === undefined ? 'Learn' : m < 0.6 ? 'Relearn' : m < 0.85 ? 'Practice' : 'Quick review';
    const mins = { Learn: 20, Relearn: 20, Practice: 15, 'Quick review': 8 }[kind];
    const d = place(0, { ...base, kind, minutes: Math.min(mins, minutes) });
    if (d >= 0) reviews.push({ base, d, gaps: m >= 0.85 ? [7] : m >= 0.6 ? [3, 7] : [1, 3, 7] });
  }
  // Topics already studied today still need their later reviews.
  for (const t of topics.filter((x) => finished.has(x.id))) {
    reviews.push({ base: { topicId: t.id, topic: t.name, materialId: t.materialId }, d: 0, gaps: (mastery[t.id] ?? 0) >= 0.85 ? [7] : [1, 3, 7] });
  }
  for (const r of reviews) {
    for (const g of r.gaps) if (r.d + g < days) place(r.d + g, { ...r.base, kind: 'Review quiz', minutes: Math.min(10, minutes) });
  }
  return plan;
}

module.exports = { buildPlan, addDays };
