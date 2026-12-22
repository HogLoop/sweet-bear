/* Спільні дрібниці: математика, пружини, один цикл анімації, вказівник, завантаження картинок. */
(() => {
  'use strict';
  const SB = (window.SB = {});

  SB.config = Object.assign({ instagram: '', telegram: '', chat: '', menuUrl: '', season: 'auto' }, window.SWEET_BEAR);
  SB.calm = matchMedia('(prefers-reduced-motion: reduce)');
  SB.$ = (s, root = document) => root.querySelector(s);
  SB.$$ = (s, root = document) => [...root.querySelectorAll(s)];

  SB.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  SB.mix = (a, b, t) => a + (b - a) * t;
  SB.ease = t => { t = SB.clamp(t); return t * t * (3 - 2 * t); };
  SB.out = t => 1 - Math.pow(1 - SB.clamp(t), 3);
  SB.rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  SB.pick = list => list[Math.floor(Math.random() * list.length)];
  /* наближення до цілі, що не залежить від частоти кадрів */
  SB.follow = (v, to, speed, dt) => to + (v - to) * Math.exp(-speed * dt);

  SB.Spring = class {
    constructor(v = 0, stiffness = 120, damping = 14) { this.v = v; this.to = v; this.s = 0; this.k = stiffness; this.c = damping; }
    step(dt) {
      for (let left = dt; left > 0; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120);
        this.s += ((this.to - this.v) * this.k - this.s * this.c) * h;
        this.v += this.s * h;
      }
      return this.v;
    }
    set(v) { this.v = this.to = v; this.s = 0; }
    get rest() { return Math.abs(this.to - this.v) < 1e-3 && Math.abs(this.s) < 1e-2; }
  };

  SB.hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => v / 255); };

  SB.plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };

  /* ---------- один requestAnimationFrame на весь сайт ---------- */
  const jobs = new Set();
  let last = 0, raf = 0;
  const frame = now => {
    const dt = Math.min(.05, (now - last) / 1000 || .016);
    last = now;
    for (const j of jobs) if (j.on) j.run(dt, now / 1000);
    raf = [...jobs].some(j => j.on) ? requestAnimationFrame(frame) : 0;
  };
  SB.loop = (run, on = false) => {
    const j = {
      run, on,
      play() { if (!j.on) { j.on = true; SB.wake(); } },
      stop() { j.on = false; }
    };
    jobs.add(j);
    if (on) SB.wake();
    return j;
  };
  SB.wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  /* ---------- вказівник ---------- */
  const p = SB.pointer = { x: innerWidth / 2, y: innerHeight * .4, vx: 0, vy: 0, on: false, touch: false, at: 0 };
  const move = e => {
    const now = performance.now(), dt = Math.max(8, now - p.at);
    if (p.on && now - p.at < 200) {
      p.vx = SB.mix(p.vx, (e.clientX - p.x) / dt * 1000, .4);
      p.vy = SB.mix(p.vy, (e.clientY - p.y) / dt * 1000, .4);
    }
    p.x = e.clientX; p.y = e.clientY; p.on = true; p.at = now; p.touch = e.pointerType === 'touch';
  };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });
  addEventListener('pointerup', e => { if (e.pointerType === 'touch') p.on = false; }, { passive: true });
  addEventListener('pointercancel', () => { p.on = false; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { p.on = false; });

  /* ---------- картинки ---------- */
  const images = new Map();
  /* fetch → blob, щоб WebGL міг читати пікселі; якщо сторінку відкрито просто з диска, беремо звичайний <img> */
  SB.image = src => {
    if (typeof src !== 'string') return Promise.resolve(src);
    if (!images.has(src)) images.set(src, (async () => {
      const im = new Image();
      im.decoding = 'async';
      try {
        const r = await fetch(src);
        if (!r.ok) throw new Error(r.status);
        const url = URL.createObjectURL(await r.blob());
        im.src = url;
        await im.decode();
        im.blobUrl = url;
      } catch (e) {
        im.src = src;
        await im.decode();
      }
      return im;
    })().catch(e => { images.delete(src); throw e; }));
    return images.get(src);
  };

  SB.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
})();
