/* Сніг узимку, пелюстки навесні, сонячний пух улітку, листя восени. Кліків не перехоплює. */
(() => {
  'use strict';
  const SB = window.SB, TAU = Math.PI * 2;
  const month = new Date().getMonth();
  const names = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
  SB.season = SB.config.season === 'auto' || !SB.config.season ? names[month] : SB.config.season;

  /* ---------- заготовки ---------- */
  const paint = (n, f) => { const c = SB.canvas(n, n), g = c.getContext('2d'); g.translate(n / 2, n / 2); f(g, n / 2); return c; };
  const soft = (n, stops) => paint(n, (g, r) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(-r, -r, n, n); });
  const crystal = kind => paint(44, g => {
    g.strokeStyle = '#fff'; g.lineCap = 'round'; g.shadowColor = 'rgba(140,100,190,.5)'; g.shadowBlur = 2;
    for (let k = 0; k < 6; k++) {
      g.save(); g.rotate(k * TAU / 6); g.lineWidth = 2.3;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -18); g.stroke(); g.lineWidth = 1.9;
      for (const [y, l] of [[[-10.5, 5]], [[-9, 3.6], [-14, 3.6]], [[-12, 6]]][kind]) { g.beginPath(); g.moveTo(-l, y - l * .8); g.lineTo(0, y); g.lineTo(l, y - l * .8); g.stroke(); }
      g.restore();
    }
    if (kind === 2) { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 3.4, 0, TAU); g.fill(); }
  });
  const petal = (a, b) => paint(64, g => {
    const q = g.createLinearGradient(0, -26, 0, 26); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q;
    g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(-26, 8, -20, -22, -5, -26); g.lineTo(0, -19); g.lineTo(5, -26); g.bezierCurveTo(20, -22, 26, 8, 0, 26); g.fill();
  });
  const leaf = (a, b) => paint(72, g => {
    const q = g.createLinearGradient(-20, -26, 20, 26); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q;
    g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(22, -16, 20, 12, 0, 26); g.bezierCurveTo(-20, 12, -22, -16, 0, -30); g.fill();
    g.strokeStyle = 'rgba(90,40,20,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 32);
    for (const y of [-12, -2, 8]) { g.moveTo(-11, y - 7); g.lineTo(0, y); g.lineTo(11, y - 7); } g.stroke();
  });
  const dot = soft(32, [[0, 'rgba(255,255,255,1)'], [.45, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]);
  const KIT = {
    winter: { art: [dot, dot, dot, dot, dot, crystal(0), crystal(1), crystal(2)], fall: [26, 64], size: [3, 7, 15, 25], sway: 14, spin: .5 },
    spring: { art: [petal('#ffd3e2', '#f79dbd'), petal('#fff0f5', '#ffc1d5'), petal('#ffe1ec', '#f8b0ca')], fall: [30, 62], size: [9, 17, 9, 17], sway: 30, spin: 1.4 },
    summer: { art: [soft(32, [[0, 'rgba(255,250,220,1)'], [.3, 'rgba(255,236,170,.8)'], [1, 'rgba(255,220,140,0)']])], fall: [-16, 14], size: [4, 11, 4, 11], sway: 26, spin: 0 },
    autumn: { art: [leaf('#f7b04a', '#d9632b'), leaf('#ffd069', '#e08a2e'), leaf('#e06a3c', '#a8382c')], fall: [38, 78], size: [13, 24, 13, 24], sway: 36, spin: 1.2 }
  };

  /* ---------- перед глядачем ---------- */
  SB.weather = canvas => {
    const kit = KIT[SB.season];
    if (!kit || SB.calm.matches) { canvas.remove(); return { stop() { }, play() { } }; }
    const g = canvas.getContext('2d'), p = SB.pointer;
    let w, h, dpr, list = [], calm = [], look = 0;
    const born = (o, top) => {
      const near = Math.random() ** 2.2, k = Math.floor(Math.random() * kit.art.length), fancy = SB.season === 'winter' && k > 4;
      const [a, b] = fancy ? [kit.size[2], kit.size[3]] : [kit.size[0], kit.size[1]];
      return Object.assign(o, {
        art: kit.art[k], x: Math.random() * w, y: top ? -30 : Math.random() * h, s: SB.mix(a, b, fancy ? Math.random() : near), v: SB.mix(kit.fall[0], kit.fall[1], near) * (fancy ? .8 : 1),
        a: SB.mix(.5, .95, near), t: Math.random() * TAU, f: SB.rand(.4, 1.1), r: Math.random() * TAU, q: SB.rand(-1, 1) * kit.spin, px: 0, py: 0
      });
    };
    const fit = () => {
      w = innerWidth; h = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.75);
      canvas.width = w * dpr; canvas.height = h * dpr;
      const n = Math.round(SB.clamp(w * h / 19000, 26, 78));
      while (list.length < n) list.push(born({}));
      list.length = n;
    };
    fit(); addEventListener('resize', fit);
    return SB.loop(dt => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.imageSmoothingQuality = 'high';
      /* над текстом сніжинки тануть, щоб не заважати читати */
      if ((look -= dt) < 0) { look = .15; calm = SB.$$('[data-calm]').map(e => e.getBoundingClientRect()).filter(r => r.bottom > 0 && r.top < h); }
      for (const o of list) {
        /* рух руки здіймає легкий вітерець */
        if (p.on) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < 150) { const k = (1 - d / 150) * dt * 2.4; o.px += p.vx * k; o.py += p.vy * k; } }
        o.px = SB.follow(o.px, 0, 1.8, dt); o.py = SB.follow(o.py, 0, 1.8, dt);
        o.t += dt * o.f; o.r += o.q * dt;
        o.x += (Math.sin(o.t) * kit.sway + SB.clamp(o.px, -420, 420)) * dt; o.y += (o.v + SB.clamp(o.py, -420, 420)) * dt;
        if (o.y > h + 30 || o.y < -60) { born(o, true); if (kit.fall[0] < 0) o.y = Math.random() * h; }
        if (o.x < -30) o.x = w + 28; else if (o.x > w + 30) o.x = -28;
        o.k = SB.follow(o.k ?? 1, calm.some(r => o.x > r.left - 14 && o.x < r.right + 14 && o.y > r.top - 14 && o.y < r.bottom + 14) ? 0 : 1, 7, dt);
        g.globalAlpha = o.a * o.k; g.save(); g.translate(o.x, o.y); g.rotate(o.r);
        if (SB.season === 'spring' || SB.season === 'autumn') g.scale(1, .45 + .55 * Math.abs(Math.cos(o.t * 1.7)));
        g.drawImage(o.art, -o.s / 2, -o.s / 2, o.s, o.s); g.restore();
      }
      p.vx = SB.follow(p.vx, 0, 5, dt); p.vy = SB.follow(p.vy, 0, 5, dt);
    });
  };

  /*
    Жива кімната: сніг за шибками, вогники гірлянди, свічки й пара над кавою.
    rooms: { wide, tall }, у кожної
      panes — вікна у частках картинки [x0, y0, x1, y1], mask — картинка, де видно лише шибки:
              сніг іде саме надворі, за рамами, вінками та чашками;
      glow  — вогники [x, y, розмір, сила], steam — чашки [x, y, розмір]; усе в частках ширини й висоти картинки.
  */
  const halo = soft(64, [[0, 'rgba(255,236,196,1)'], [.16, 'rgba(255,206,140,.62)'], [.45, 'rgba(255,176,110,.18)'], [1, 'rgba(255,160,100,0)']]);
  const puff = soft(64, [[0, 'rgba(255,255,255,.9)'], [.4, 'rgba(255,255,255,.46)'], [1, 'rgba(255,255,255,0)']]);
  SB.room = (canvas, img, rooms, dark = false) => {
    if (SB.calm.matches) { canvas.remove(); return { play() { }, stop() { } }; }
    const g = canvas.getContext('2d'), snow = SB.season === 'winter';
    let w, h, dpr, list = [], X, Y, W, room, wisps = [];
    if (snow) for (const r of Object.values(rooms)) { r.look = new Image(); r.look.src = r.mask; }
    const fit = () => {
      w = img.offsetWidth; h = img.offsetHeight;
      if (!w || !img.naturalWidth) return;
      dpr = Math.min(devicePixelRatio || 1, 1.5); canvas.width = w * dpr; canvas.height = h * dpr;
      room = rooms[img.naturalWidth > img.naturalHeight ? 'wide' : 'tall'];
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), H = img.naturalHeight * k; W = img.naturalWidth * k;
      const [ox, oy] = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      X = v => (w - W) * ox + v * W; Y = v => (h - H) * oy + v * H;
      list = !snow ? [] : room.panes.flatMap(q => Array.from({ length: Math.round((dark ? 1.25 : 1) * (X(q[2]) - X(q[0])) * (Y(q[3]) - Y(q[1])) / 1500) }, () => {
        const z = Math.random();
        return { q, x: Math.random(), y: Math.random(), s: SB.mix(1.6, 5.4, z * z), v: SB.mix(16, 58, z), a: SB.mix(.45, .95, z), t: Math.random() * TAU };
      }));
      wisps = room.steam.flatMap(c => Array.from({ length: 9 }, (_, i) => ({ c, k: i / 9, side: SB.rand(-1, 1), f: SB.rand(.8, 1.3) })));
    };
    if (img.complete && img.naturalWidth) fit();
    img.addEventListener('load', fit); addEventListener('resize', fit);
    return SB.loop((dt, t) => {
      if (!room) return fit();
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      if (snow && room.look.naturalWidth) {
        for (const o of list) {
          const [x0, y0, x1, y1] = o.q, pw = X(x1) - X(x0), ph = Y(y1) - Y(y0);
          o.t += dt; o.x += (Math.sin(o.t * .8) * 9 + 7) * dt / pw; o.y += o.v * dt / ph;
          if (o.y > 1.02) { o.y = -.02; o.x = Math.random(); } if (o.x > 1.02) o.x = -.02;
          g.globalAlpha = o.a; g.drawImage(dot, X(x0) + o.x * pw - o.s, Y(y0) + o.y * ph - o.s, o.s * 2, o.s * 2);
        }
        g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(room.look, X(0), Y(0), W, Y(1) - Y(0));
      }
      /* вогники дихають кожен у своєму ритмі, свічки тремтять */
      g.globalCompositeOperation = 'lighter';
      room.glow.forEach(([x, y, s, force, flame], i) => {
        const wave = flame ? .72 + .16 * Math.sin(t * 9.1 + i) + .12 * Math.sin(t * 14.3 + i * 2) : .5 + .5 * Math.sin(t * (1.1 + i * 7 % 5 * .17) + i * 2.4), r = s * W * (.85 + .15 * wave);
        g.globalAlpha = force * (dark ? 1 : .72) * (.18 + .82 * wave); g.drawImage(halo, X(x) - r, Y(y) - r, r * 2, r * 2);
      });
      g.globalCompositeOperation = 'source-over';
      for (const o of wisps) {
        o.k += dt * .20 * o.f; if (o.k > 1) { o.k -= 1; o.side = SB.rand(-1, 1); }
        const [x, y, s] = o.c, u = s * W, k = o.k, r = u * (.34 + k * .62), drift = Math.sin(t * .9 + k * 5 + o.side) * u * .34 * k + o.side * u * .16;
        g.globalAlpha = Math.sin(Math.PI * Math.min(1, k * 1.04)) ** 1.4 * (dark ? .34 : .62); g.drawImage(puff, X(x) + drift - r * .62, Y(y) + u * .4 - k * u * 3.3 - r, r * 1.24, r * 2);
      }
      g.globalAlpha = 1;
    });
  };
})();
