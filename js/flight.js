/*
  «Політ». Макарони вилітають з лап ведмедика, ширяють довкола, повертаються до вказівника,
  а під час прокручування летять униз і сідають під ковпаки вітрини.
*/
(() => {
  'use strict';
  const SB = window.SB, { $, clamp, mix, ease, follow } = SB, MANY = 16;
  /* місця у відсотках екрана та розмір: спершу зліва, потім дзеркально справа */
  const WIDE = [[9, 26, .86], [20, 20, .68], [30, 33, .76], [8, 48, .98], [20, 42, .90], [31.5, 53, .84], [6.5, 69, .92], [34, 74, .82]].flatMap(([x, y, s], i) => [[x, y, s], [100 - x, y + (i % 2 ? 2.5 : -2), s * (i % 3 ? 1 : .92)]]);
  const TALL = [[13, 34, .92], [37, 31.5, .80], [63, 31.5, .82], [87, 34, .94], [26, 42, .78], [75, 42, .80], [10, 48, .86], [91, 48.5, .86], [13, 58, 1], [88, 59, 1], [10, 68.5, .95], [91, 69.5, .95], [13, 80, 1.05], [88, 81, 1.05], [28, 88, .84], [73, 89, .86]];

  SB.flight = async (menu, show, bear) => {
    const hero = $('#top'), stage = SB.stage($('#air')), chip = $('#chip'), dusk = $('.dusk'), room = $('.loft .room'), p = SB.pointer;
    let vw, vh, slots, nest, hover = -1, awake = false, idle = 0, mx = 0, my = 0, near = 0, locked = false, over = false;

    const flock = await Promise.all(menu.items.slice(0, MANY).map(async (item, i) => {
      const src = item.look ? item.photos[0] : (await item.paint()).whole;
      const base = await stage.add(src, { depth: item.relief || undefined, relief: .52, cast: true, light: .7, gloss: .15 });
      return { i, base, ox: 0, oy: 0, vx: 0, vy: 0, rx: 0, ry: 0, seed: i * 2.399, up: 0, p: 0, grow: new SB.Spring(0, 46, 8.6), at: 1e9, X: 0, Y: 0, W: 0, away: false, landed: false };
    }));

    const fit = () => {
      vw = document.documentElement.clientWidth; vh = innerHeight;
      stage.size(vw, vh, Math.min(devicePixelRatio || 1, vw < 700 ? 2 : 1.75));
      const tall = vw < vh * .95, unit = tall ? Math.min(vw * .208, vh * .108) : Math.min(vw * .108, vh * .19);
      /* якщо смаків менше, пари місць розходяться по всьому екрану */
      const map = tall ? TALL : WIDE, n = flock.length, pairs = Math.ceil(n / 2);
      slots = flock.map((_, i) => map[Math.floor((i >> 1) * MANY / 2 / pairs) * 2 + (i & 1)]).map(([x, y, s]) => ({ x: x * vw / 100, y: y * vh / 100, w: s * unit }));
      const h = $('#host'), high = h.offsetTop, wide = h.offsetWidth, tallest = h.offsetHeight;
      /* шапка, заголовок і ведмедик лишаються вільними, а сусіди не налазять одне на одного */
      const text = [$('#bar'), $('#title'), $('#lead')].map(e => e.getBoundingClientRect()), foot = $('#foot'), deck = vh - foot.offsetHeight - 18 - clamp(vh * .032, 8, 28), base = Math.max(foot.offsetWidth, tall ? 350 : 470) / 2;
      for (let k = 0; k < 80; k++) {
        for (const a of slots) for (const b of slots) {
          const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), gap = (a.w + b.w) * .52 - d;
          if (a !== b && gap > 0 && d) { const f = gap / d * .25; a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f; }
        }
        for (const s of slots) {
          for (const r of text) if (Math.abs(s.x - r.left - r.width / 2) < r.width / 2 + s.w * .42 && s.y < r.bottom + s.w * .58 + 6) s.y = r.bottom + s.w * .58 + 6;
          const side = s.x - vw / 2, keep = wide * .30 + s.w * .30;
          if (s.y > high + tallest * .16 && s.y < high + tallest * .78 && Math.abs(side) < keep) s.x = vw / 2 + (side < 0 ? -keep : keep);
          s.x = clamp(s.x, s.w * .46, vw - s.w * .46); s.y = Math.min(s.y, vh - s.w * .56);
          if (Math.abs(s.x - vw / 2) < base + s.w * .42) s.y = Math.min(s.y, deck - s.w * .56);
        }
      }
      nest = { x: vw / 2, y: high + tallest * .52 };
      show.measure();
    };
    fit();
    let wait;
    addEventListener('resize', () => { clearTimeout(wait); fit(); wait = setTimeout(fit, 250); });
    document.fonts?.ready.then(fit);

    /* частка шляху до вітрини для кожного макарона */
    const goal = s => {
      if (SB.calm.matches) return 0;
      const c = show.place(s.i), from = vh * (.07 + .035 * c.col + .085 * Math.min(c.row, 3));
      return clamp((scrollY - from) / (vh * .60));
    };

    const loop = SB.loop((dt, t) => {
      const sy = scrollY, home = sy < vh * 1.02;
      hero.style.visibility = home || sy < vh * 1.3 ? '' : 'hidden';
      near = follow(near, p.on && home ? 1 : 0, 3, dt);
      if (home && !SB.calm.matches) {
        mx = follow(mx, (p.x / vw - .5) * near, 4, dt); my = follow(my, (p.y / vh - .5) * near, 4, dt);
        room.style.transform = `translate3d(${(-mx * 2.6).toFixed(3)}%,${(-my * 1.8 + sy / vh * 1.2).toFixed(3)}%,0)`;
      }
      dusk.style.opacity = clamp(sy / vh * 1.15).toFixed(3);

      /* кого торкається вказівник */
      let hit = -1, best = 1;
      if (p.on && !p.touch && sy < vh * .35 && !locked && over) for (const s of flock) {
        if (s.p > .02 || s.grow.v < .7) continue;
        const d = Math.hypot(p.x - s.X, p.y - s.Y) / (s.W * .54);
        if (d < best) { best = d; hit = s.i; }
      }
      if (hit !== hover) { hover = hit; hero.style.cursor = hit < 0 ? '' : 'pointer'; if (hit >= 0) chip.textContent = menu.items[hit].name; chip.classList.toggle('on', hit >= 0); }

      let busy = home;
      for (const s of flock) {
        const slot = slots[s.i], g = (t * 1000 > s.at && (s.grow.to = 1), s.grow.step(dt)), to = goal(s);
        s.p = Math.abs(to - s.p) < .003 ? to : follow(s.p, to, 9, dt);
        if (s.p !== to || (s.p > 0 && s.p < 1)) busy = true;
        if (s.p === 1 && !s.landed) { s.landed = true; show.land(s.i, !awake); }
        if (s.p < 1 && s.landed) { s.landed = false; show.lift(s.i); }

        const e = ease(s.p), out = 1 - e, sway = SB.calm.matches ? 0 : 1;
        let x = slot.x + (Math.sin(t * .55 + s.seed) * 7 - mx * slot.w * .22) * sway, y = slot.y + (Math.cos(t * .7 + s.seed * 1.7) * 9 - my * slot.w * .22) * sway;
        if (g < .999 || s.grow.s) { const k = clamp(g, 0, 1.2); x = mix(nest.x, x, k); y = mix(nest.y, y, k) - Math.sin(Math.PI * clamp(g)) * vh * .12; }

        /* сусіди розступаються, а вибраний тягнеться до вказівника */
        let ax = -s.ox * 58 - s.vx * 8.5, ay = -s.oy * 58 - s.vy * 8.5;
        if (near > .05 && !p.touch && s.p < .05 && !locked) {
          const dx = x + s.ox - p.x, dy = y + s.oy - p.y, d = Math.hypot(dx, dy) || 1, R = slot.w * 1.7;
          if (s.i !== hover && d < R) { const f = (1 - d / R) ** 2 * 2600 * near; ax += dx / d * f; ay += dy / d * f; }
        }
        s.vx += ax * dt; s.vy += ay * dt; s.ox += s.vx * dt; s.oy += s.vy * dt;
        x += s.ox * out; y += s.oy * out;

        const face = near * clamp(1.25 - Math.hypot(p.x - x, p.y - y) / (vw * .62));
        const ry = mix(Math.sin(t * .62 + s.seed) * .34, clamp((p.x - x) / (slot.w * 2.2), -1, 1) * .56, face), rx = mix(Math.cos(t * .5 + s.seed * 2) * .16, clamp((p.y - y) / (slot.w * 2.4), -1, 1) * .36, face);
        s.rx = follow(s.rx, rx * sway, 6, dt); s.ry = follow(s.ry, ry * sway, 6, dt);
        s.up = follow(s.up, s.i === hover ? 1 : 0, 10, dt);

        let w = slot.w * (.25 + .75 * clamp(g, 0, 1.3)) * (1 + s.up * .16), rz = Math.sin(t * .45 + s.seed) * .07 * sway * out + (1 - clamp(g)) * (s.i % 2 ? 5 : -5);
        if (SB.calm.matches) y -= sy;
        else if (s.p > 0) {
          const b = show.box(s.i), arc = Math.sin(Math.PI * e), side = s.i % 2 ? 1 : -1;
          x = mix(x, b.x, e) + arc * side * vw * .05; y = mix(y, b.y - sy, ease(s.p ** 1.25)); w = mix(w, b.w, e) * (1 + arc * .10); rz += arc * side * .85;
        }
        s.X = x; s.Y = y; s.W = w;
        Object.assign(s.base, { x, y, w, rx: s.rx * out, ry: s.ry * out, rz, persp: out, light: .7 * out, gloss: .15 * out, alpha: clamp(g * 5), show: !s.away && !s.landed && y > -w && y < vh + w });
      }

      if (hover >= 0) {
        const s = flock[hover], w = chip.offsetWidth, h = chip.offsetHeight;
        chip.style.transform = `translate(${clamp(s.X - w / 2, 8, vw - w - 8).toFixed(1)}px,${Math.max(84, s.Y - s.W * .60 - h).toFixed(1)}px)`;
      }

      if (busy || idle++ < 3) {
        stage.begin();
        for (const s of flock) if (s.base.show) stage.shadow(s.base, s.X + s.W * .10, s.Y + s.W * .19, s.W * 1.02, s.W * 1.02, [.30, .06, .30], .34 * clamp(s.grow.v) * (1 - ease(s.p)), s.base.rz);
        for (const s of [...flock].sort((a, b) => a.up - b.up || a.W - b.W)) stage.draw(s.base);
        stage.end();
      }
      if (busy) idle = 0;
    });

    /* що не долетить саме, чекає під ковпаком */
    menu.items.forEach((_, i) => { if (i >= flock.length || SB.calm.matches) show.land(i, SB.calm.matches); });

    hero.addEventListener('pointermove', e => { over = !e.target.closest('button, a'); }, { passive: true });
    hero.addEventListener('pointerleave', () => { over = false; });
    hero.addEventListener('click', e => {
      if (e.target.closest('button, a')) return;
      let hit = null, best = 1;
      for (const s of flock) { const d = Math.hypot(e.clientX - s.X, e.clientY - s.Y) / (s.W * .6); if (s.p < .1 && d < best) { best = d; hit = s; } }
      if (hit) { api.wave(hit.X, hit.Y, 520); SB.open(hit.i); }
    });

    const api = {
      loop, stage, flock,
      /* після гри макарони знову вилітають з лап ведмедика */
      again() { for (const s of flock) { s.grow.set(0); s.p = 0; s.ox = s.oy = s.vx = s.vy = 0; if (s.landed) { s.landed = false; show.lift(s.i); } } api.start(); },
      start() {
        const now = performance.now(), late = scrollY > vh * .5;
        for (const s of flock) { s.at = now + (late || SB.calm.matches ? 0 : 260 + s.i * 62); if (late || SB.calm.matches) s.grow.set(1); if (late) { s.p = goal(s); if (s.p === 1) { s.landed = true; show.land(s.i, true); } } }
        awake = true; loop.play();
        if (!late) bear?.hop(1.1);
      },
      /* поштовх повітря від точки */
      wave(x, y, power) {
        for (const s of flock) { const dx = s.X - x, dy = s.Y - y, d = Math.hypot(dx, dy) || 1, f = power * Math.exp(-d / (vw * .34)); s.vx += dx / d * f; s.vy += dy / d * f; }
      },
      where(i) {
        const s = flock[i];
        if (s && s.p < .5 && scrollY < vh * .7) return { x: s.X, y: s.Y, w: s.W, rx: s.rx, ry: s.ry };
        const b = show.box(i), y = b.y - scrollY;
        return y > -b.w * .3 && y < vh + b.w * .3 ? { x: b.x, y, w: b.w, rx: 0, ry: 0 } : null;
      },
      hide(i, on) { if (flock[i]) flock[i].away = on; show.hide(i, on); },
      lock(on) { locked = on; if (on) { hover = -1; hero.style.cursor = ''; chip.classList.remove('on'); loop.stop(); } else loop.play(); }
    };
    return api;
  };
})();
