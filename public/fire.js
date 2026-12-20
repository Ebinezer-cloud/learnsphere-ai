// Particle fire: flames on hover, a burst with embers on every press.
(() => {
  const canvas = document.getElementById('fire');
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parts = [];
  let running = false, hovered = null, last = 0;

  function resize() {
    const d = devicePixelRatio || 1;
    canvas.width = innerWidth * d;
    canvas.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', resize);
  resize();

  const rnd = (a, b) => a + Math.random() * (b - a);
  function flame(x, y, power) {
    parts.push({ x, y, vx: rnd(-0.5, 0.5) * power, vy: rnd(-2.2, -0.8) * power, r: rnd(5, 11) * power, life: 1, decay: rnd(0.022, 0.045), ember: false });
  }
  function ember(x, y) {
    const a = rnd(0, Math.PI * 2), s = rnd(2, 7);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, r: rnd(1, 2.6), life: 1, decay: rnd(0.014, 0.03), ember: true });
  }

  const MAX = 700;
  function start() { if (!running) { running = true; requestAnimationFrame(tick); } }

  function tick(t) {
    if (hovered && !hovered.isConnected) hovered = null;
    if (hovered && !calm && t - last > 30 && parts.length < MAX) {
      last = t;
      const b = hovered.getBoundingClientRect();
      for (let i = 0; i < 2; i++) flame(rnd(b.left + 6, b.right - 6), b.top + 3, 0.6);
    }
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= p.decay;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx + (p.ember ? 0 : rnd(-0.6, 0.6));
      p.y += p.vy;
      p.vy += p.ember ? 0.18 : -0.03;
      const r = p.r * (p.ember ? 1 : p.life + 0.25);
      // Colour cools from yellow-white to deep red.
      const hue = p.life * 48, light = 35 + p.life * 35;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2);
      g.addColorStop(0, `hsla(${hue},100%,${light}%,${p.life})`);
      g.addColorStop(1, `hsla(${Math.max(0, hue - 15)},100%,40%,0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (parts.length || (hovered && !calm)) requestAnimationFrame(tick);
    else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  const SEL = 'button, .btn';
  function ignite(el, x, y) {
    const b = el.getBoundingClientRect();
    const n = calm ? 8 : 34;
    for (let i = 0; i < n && parts.length < MAX; i++) flame(x + rnd(-14, 14), y + rnd(-4, 8), rnd(0.8, 1.6));
    if (!calm) {
      for (let i = 0; i < 26; i++) ember(x, y);
      for (let px = b.left; px < b.right; px += 14) flame(px, b.bottom - 4, 1);
    }
    el.classList.remove('burning');
    void el.offsetWidth;
    el.classList.add('burning');
    start();
  }
  addEventListener('pointerdown', (e) => {
    const el = e.target.closest(SEL);
    if (el && !el.disabled) ignite(el, e.clientX, e.clientY);
  }, true);
  addEventListener('keydown', (e) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
    const el = e.target.closest?.(SEL);
    if (el && !el.disabled) {
      const b = el.getBoundingClientRect();
      ignite(el, b.left + b.width / 2, b.top + b.height / 2);
    }
  }, true);
  addEventListener('pointerover', (e) => {
    hovered = e.pointerType === 'mouse' ? e.target.closest(SEL) : null;
    if (hovered?.disabled) hovered = null;
    if (hovered) start();
  });
})();
