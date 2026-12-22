/*
  «Збірка». Натиснутий макарон прилітає в центр, екран заливається кольором смаку,
  і макарон розкривається на 3D-шари, а навколо розлітаються інгредієнти та крихти.
*/
(() => {
  'use strict';
  const SB = window.SB, { $, $$, clamp, mix, ease, rand } = SB;

  /* місця інгредієнтів у частках розміру макарона: x, y, глибина, розмір */
  const WIDE = [[-.90, -.36, .30, .33], [1.02, -.40, -.10, .29], [1.13, .34, .36, .33], [-1.06, .32, -.12, .28], [-1.40, .56, .55, .34], [1.38, .72, .50, .28], [-.50, -.50, -.45, .16], [.52, -.52, -.40, .16], [-.60, .55, -.30, .18], [.58, .58, -.35, .16], [-1.42, -.44, -.3, .20], [1.44, -.36, .2, .22]];
  const TALL = [[-.36, -.56, .22, .27], [.38, -.55, -.12, .25], [.37, .58, .28, .28], [-.39, .57, -.10, .25], [-.50, .05, -.55, .22], [.51, -.10, -.55, .22], [.03, -.68, -.50, .15], [.02, .70, -.45, .15]];
  /* куди розходяться шари: вправо, вгору, до глядача */
  const CAKE = { top: [0, .252, .098], mid: [0, 0, 0], bot: [0, -.252, -.098], deco: [0, -.012, .26] };
  const FACE = { top: [-.225, .125, .20], mid: [0, 0, 0], bot: [.225, -.155, -.20], deco: [0, 0, .2] };
  const EDGE = { cake: { top: [.36, .145], mid: [.35, -.015], bot: [.355, -.155] }, face: { top: [-.36, .02], mid: [-.26, -.23], bot: [.36, -.05] } };

  SB.inside = (menu, air, bear) => {
    const root = $('#open'), title = $('#name'), slider = $('#gap'), dock = $('#dock'), lab = $('#lab'), hues = $$('.hue'), page = [$('#page'), $('#bar')];
    const tags = Object.fromEntries($$('#tags span').map(e => [e.dataset.l, e]));
    const stage = SB.stage(lab), p = SB.pointer, items = menu.items;
    let vw, vh, S, cx, cy, tall, room = [0, 0], aim = [1, 0], cast = [], cur = -1, state = 'shut', opener = null, pushed = false;
    const rot = { x: 0, y: 0 }, drag = { on: false, x: 0, y: 0, dx: 0, dy: 0, at: 0, sx: 0, sy: 0 };

    /* макарон займає все місце між назвою та панеллю */
    const fit = now => {
      vw = document.documentElement.clientWidth; vh = innerHeight; tall = vw < vh * .95;
      stage.size(vw, vh, Math.min(devicePixelRatio || 1, 2));
      const top = title.offsetHeight - 6, low = Math.max(top + 120, $('.desk', root).offsetTop - 10), free = low - top;
      cx = vw / 2; aim = [Math.min(vw * (tall ? .92 : .44), free / (items[cur]?.face ? 1.32 : 1.23)), top + free * .49]; room = [aim[1] - top, low - aim[1]];
      if (now) [S, cy] = aim;
    };
    addEventListener('resize', () => { if (state !== 'shut') fit(true); });

    /* ---------- завантаження моделі; у пам'яті відеокарти тримаємо кілька останніх ---------- */
    const kits = new Map();
    const photoOf = async it => stage.add(it.look ? it.photos[0] : (await it.paint()).whole, { depth: it.relief || undefined, relief: .52 });
    const kit = i => {
      if (kits.has(i)) { const k = kits.get(i); kits.delete(i); kits.set(i, k); return k; }
      const it = items[i], at = { top: 0, mid: 1, bot: 2, deco: 3 };
      const k = (async () => {
        const paint = it.look ? null : await it.paint(), src = [];
        const [parts, ...layers] = await Promise.all([
          Promise.all(it.parts.map(id => stage.add(SB.part(id), { relief: .30, light: .7, gloss: .22 }))),
          ...it.order.map(l => {
            const s = paint ? paint[l] : `img/layers/${it.look}-${l}.webp`; src.push(s);
            return stage.add(s, { depth: [`img/depth/${it.look || 'plain'}.png`, at[l], 4, 1], relief: 1.17, light: .6, gloss: .15 });
          })
        ]);
        return { parts, src, layers: Object.fromEntries(it.order.map((l, n) => [l, layers[n]])) };
      })();
      k.catch(() => kits.delete(i));
      kits.set(i, k);
      if (kits.size > 6) for (const [old, gone] of kits) { if (cast.some(a => a.i === old) || old === i) continue; kits.delete(old); gone.then(g => g.src.forEach(s => stage.free(s))); break; }
      return k;
    };

    /* ---------- крихти ---------- */
    const crumbs = [], buf = new Float32Array(220 * 8);
    const burst = (it, n, power) => {
      if (SB.calm.matches) return;
      const col = it.crumb.map(SB.hex);
      for (let k = 0; k < n && crumbs.length < 210; k++) {
        const a = rand(Math.PI * 2), v = rand(.25, 1) * power * S, c = SB.pick(col);
        crumbs.push({ x: cx + Math.cos(a) * S * .22, y: cy + Math.sin(a) * S * .12, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - S * .55, s: rand(2.5, 9) * (S / 520 + .3), c, life: 0, end: rand(.9, 1.7) });
      }
    };
    const drawCrumbs = dt => {
      let n = 0;
      for (let k = crumbs.length - 1; k >= 0; k--) {
        const c = crumbs[k]; c.life += dt;
        if (c.life > c.end) { crumbs.splice(k, 1); continue; }
        c.vy += S * 2.6 * dt; c.vx *= 1 - 1.1 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
        buf.set([c.x, c.y, c.s, 0, ...c.c, clamp((c.end - c.life) * 4)], n++ * 8);
      }
      stage.crumbs(buf, n);
    };

    /* ---------- актор: один макарон на сцені ---------- */
    class Actor {
      constructor(i) {
        this.i = i; this.it = items[i]; this.phase = 'wait'; this.t = 0;
        this.gap = new SB.Spring(0, 88, 9.4); this.size = new SB.Spring(1, 230, 12); this.x = new SB.Spring(0, 70, 13);
        this.parts = []; this.moves = this.it.face ? FACE : CAKE;
      }
      equip(k) {
        this.kit = k; this.layers = {};
        for (const [l, s] of Object.entries(k.layers)) this.layers[l] = stage.flat ? stage.copy(s) : { ...s };
        const slots = tall ? TALL : WIDE;
        if (k.parts.length) this.parts = slots.map((slot, n) => ({ slot, s: stage.copy(k.parts[n % k.parts.length]), go: new SB.Spring(0, 62, 8.4), wait: n * .035, seed: n * 1.7 + this.i, tilt: rand(-.35, .35) }));
      }
      pop() {
        this.phase = 'open'; this.t = 0; this.size.v = .80; this.size.to = 1; this.size.s = 3; this.spread(1); burst(this.it, tall ? 60 : 90, 1.5);
      }
      spread(v) {
        this.gap.to = v; this.amount = v;
        if (SB.calm.matches) { this.gap.set(v); for (const q of this.parts) { q.wait = 0; q.go.set(ease(v * 2.2)); } }
      }
      draw(dt, t) {
        this.t += dt;
        const X = cx + this.x.step(dt), gap = this.gap.step(dt), size = S * Math.max(.05, this.size.step(dt)), calm = SB.calm.matches ? 0 : 1;
        const Y = cy + Math.sin(t * 1.1) * S * .008 * calm, rx = rot.x, ry = rot.y + clamp(this.x.s / vw * .10, -.6, .6);
        const open = this.phase === 'open' || this.phase === 'enter' || this.phase === 'leave' || this.phase === 'fold';
        if (this.photo && this.phase !== 'open') this.flyer(X, Y, t);
        if (!open || !this.layers) return;

        const want = this.phase === 'open' ? ease(this.amount * 2.2) : 0;
        for (const q of this.parts) {
          if (want && (q.wait -= dt) > 0) { q.s.show = false; continue; }
          q.go.to = want;
          const [sx, y, z, w] = q.slot, sy = tall ? clamp(y, w * .46 - room[0] / S, room[1] / S - w * .42) : y, b = q.go.step(dt), wide = tall ? 1 : Math.min(1, (vw * .5 - S * .10) / (S * 1.44)), f = Math.sin(t * .8 + q.seed) * .014 * calm;
          const near = 1 + z * .35;
          Object.assign(q.s, {
            x: X + (sx * wide * b + rot.y * z * .30) * S, y: Y + (sy * b + f - rot.x * z * .30) * S, w: w * S * near * clamp(b * 1.1, .15, 1.25) * (this.phase === 'open' ? 1 : clamp(b * 1.6)),
            alpha: clamp(b * 5), rx: rot.x * .9 + Math.sin(t * .7 + q.seed) * .16 * calm, ry: rot.y * .9 + Math.sin(t * .9 + q.seed * 2) * .30 * calm, rz: q.tilt + Math.sin(t * .5 + q.seed) * .10 * calm + (1 - clamp(b)) * 3,
            blur: z > .45 ? 1.6 : z < -.35 ? .9 : 0, show: b > .02
          });
        }
        stage.shadow(null, X, Y + S * (.385 + .235 * gap), S * (1.02 - .12 * gap), S * .15, SB.hex('#4a1440'), .26 * (this.phase === 'leave' ? 0 : 1));
        for (const q of this.parts) if (q.slot[2] < 0) stage.draw(q.s);
        for (const [l, s] of Object.entries(this.layers)) {
          const [ex, ey, ez] = this.moves[l], n = l === 'top' ? 1 : l === 'bot' ? -1 : 0, bob = Math.sin(t * 1.25 + n) * .007 * gap * calm;
          Object.assign(s, { x: X, y: Y, w: size, rx, ry: ry + Math.sin(t * .8 + n * 1.1) * .05 * gap * calm, rz: Math.sin(t * .6 + n) * .018 * gap * calm, dx: ex * gap, dy: ey * gap + bob, dz: ez * gap });
        }
        for (const l of this.it.order) stage.draw(this.layers[l]);
        for (const q of this.parts) if (q.slot[2] >= 0) stage.draw(q.s);
        if (this === cast[cast.length - 1]) this.label(X, Y, gap);
      }
      /* справжнє фото, що летить до центру й назад */
      flyer(X, Y, t) {
        const a = this.from, k = ease(this.fly ?? 0), arc = Math.sin(Math.PI * k), W = S * .72;
        Object.assign(this.photo, {
          x: mix(a.x, X, k), y: mix(a.y, Y + S * .012, k) - arc * vh * .06, w: mix(a.w, W, k) * (1 + arc * .12) * this.size.v,
          rx: mix(a.rx, rot.x, k), ry: mix(a.ry, rot.y, k) + arc * .16 * this.side, rz: arc * .42 * this.side, alpha: this.fade ?? 1
        });
        stage.shadow(null, X, Y + S * .385, S * 1.02, S * .15, SB.hex('#4a1440'), .26 * k * (this.fade ?? 1));
        stage.draw(this.photo);
      }
      label(X, Y, gap) {
        const side = this.it.face ? EDGE.face : EDGE.cake, show = this.phase === 'open' ? clamp((gap - .55) * 4) * clamp(this.t * 2 - .5) : 0;
        const m = SB.turn(rot.x, rot.y, 0, new Float32Array(9));
        for (const [l, e] of Object.entries(tags)) {
          const [ex, ey, ez] = this.moves[l], [ax, ay] = side[l], w = e.offsetWidth, h = e.offsetHeight, left = ax < 0;
          const vx = ax + ex * gap, vy = ay + ey * gap, vz = ez * gap, x = X + (m[0] * vx + m[3] * vy + m[6] * vz) * S, y = Y - (m[1] * vx + m[4] * vy + m[7] * vz) * S;
          e.classList.toggle('left', left); e.style.opacity = show.toFixed(3);
          e.style.transform = `translate(${clamp(left ? x - w : x, 8, vw - w - 8).toFixed(1)}px,${(y - h / 2).toFixed(1)}px)`;
        }
      }
    }

    /* ---------- кадр ---------- */
    let touched = false;
    const loop = SB.loop((dt, t) => {
      const calm = SB.calm.matches;
      S = SB.follow(S, aim[0], 9, dt); cy = SB.follow(cy, aim[1], 9, dt);
      let ty, tx;
      if (drag.on) { ty = drag.dx * .0085; tx = drag.dy * .0065; }
      else if (p.on && !p.touch) { ty = (p.x / vw - .5) * .95; tx = (p.y / vh - .46) * .60; }
      else { ty = Math.sin(t * .75) * .26; tx = Math.sin(t * .55) * .08; }
      rot.y = SB.follow(rot.y, calm && !drag.on ? 0 : clamp(ty, -.62, .62), drag.on ? 16 : 5, dt); rot.x = SB.follow(rot.x, calm && !drag.on ? 0 : clamp(tx, -.36, .42), drag.on ? 16 : 5, dt);

      for (const a of cast) {
        if (a.phase === 'fly') { a.fly = Math.min(1, a.fly + dt / (calm ? .01 : .60)); if (a.fly === 1 && a.kit) { a.photo.show = false; a.phase = 'open'; a.pop(); if (!stage.flat) a.photo = null; } }
        if (a.phase === 'enter' && Math.abs(a.x.v) < vw * .045) { wipe(a.it.color, cx, cy, 620); a.pop(); }
        if (a.phase === 'home') a.fly = Math.max(0, a.fly - dt / (calm ? .01 : .52));
        if (a.phase === 'vanish') { a.fade = Math.max(0, (a.fade ?? 1) - dt * 5); a.size.to = .4; }
      }
      stage.begin();
      for (const a of cast) a.draw(dt, t);
      drawCrumbs(dt);
      stage.end();
      cast = cast.filter(a => !(a.phase === 'leave' && a.t > .6));

      const a = cast[cast.length - 1];
      if (a?.phase === 'open' && !touched) { const v = Math.round(clamp(a.gap.v) * 100); if (+slider.value !== v) setSlider(v); }
    });
    const setSlider = v => { slider.value = v; slider.style.setProperty('--v', v + '%'); };

    /* ---------- заливка кольором ---------- */
    const reach = (x, y) => Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + 40;
    const wipe = (color, x, y, ms) => {
      const [under, over] = hues; hues.reverse();
      over.style.setProperty('--c', color); over.style.zIndex = 1; under.style.zIndex = 0;
      over.getAnimations().forEach(a => a.cancel());
      const end = `circle(${reach(x, y)}px at ${x}px ${y}px)`;
      over.style.clipPath = end;
      if (!SB.calm.matches) over.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, end] }, { duration: ms, easing: 'cubic-bezier(.55,.05,.25,1)' });
      document.querySelector('meta[name=theme-color]').content = color;
    };

    const caption = i => {
      title.textContent = items[i].name;
      fit(); title.style.animation = 'none'; void title.offsetWidth; title.style.animation = '';
      $$('button', dock).forEach((b, k) => { b.setAttribute('aria-current', k === i); });
      const b = dock.children[i];
      if (b) dock.scrollTo({ left: b.offsetLeft - dock.clientWidth / 2 + b.offsetWidth / 2, behavior: SB.calm.matches ? 'auto' : 'smooth' });
      for (const k of [1, -1]) kit((i + k + items.length) % items.length).catch(() => { });
    };

    /* ---------- відкрити, перегорнути, закрити ---------- */
    const open = async i => {
      state = 'opening'; root.hidden = false; cur = i; title.textContent = items[i].name; fit(true); touched = false; setSlider(0);
      page.forEach(e => { e.inert = true; });
      const from = air.where(i) || { x: cx, y: cy, w: S * .3, rx: 0, ry: 0 };
      const a = new Actor(i); a.from = from; a.side = from.x < cx ? -1 : 1; a.fly = 0; cur = i; cast = [a];
      const loading = kit(i).then(k => a.equip(k));
      try { a.photo = stage.copy(await photoOf(a.it)); a.photo.show = true; } catch (e) { a.photo = null; a.fly = 1; }
      if (state !== 'opening' || cur !== i) return;
      rot.x = from.rx; rot.y = from.ry; drag.on = false;
      a.phase = 'fly'; hues.forEach(h => { h.style.clipPath = 'circle(0px at 50% 50%)'; }); wipe(a.it.color, from.x, from.y, 680);
      loop.play(); air.hide(i, true); setTimeout(() => { if (state === 'shut' || state === 'closing') return; air.lock(true); bear?.loop.stop(); document.body.classList.add('locked'); }, SB.calm.matches ? 0 : 700);
      root.classList.add('on'); caption(i); root.focus({ preventScroll: true });
      state = 'open';
      loading.catch(() => { close(); });
    };

    const turn = (i, dir) => {
      if (state !== 'open' || i === cur) return;
      const old = cast[cast.length - 1];
      if (old) { old.phase = 'leave'; old.t = 0; old.spread(0); old.gap.k = 260; old.gap.c = 26; old.x.k = 26; old.x.c = 6; old.x.to = -dir * vw * 1.1; if (old.photo) old.photo.show = false; }
      air.hide(cur, false); air.hide(i, true); cur = i; touched = false; setSlider(0);
      const a = new Actor(i); a.x.set(dir * vw * .85); a.phase = 'wait';
      cast = [...cast.filter(c => c === old), a]; caption(i);
      history.replaceState(null, '', '#' + items[i].id);
      kit(i).then(k => { if (cast.includes(a)) { a.equip(k); a.phase = 'enter'; a.x.to = 0; } }, () => close());
    };
    const step = d => { const n = items.length; if (n > 1) turn((cur + d + n) % n, d); };

    const close = async () => {
      if (state === 'shut' || state === 'closing') return;
      state = 'closing'; root.classList.remove('on');
      const a = cast[cast.length - 1], i = cur, calm = SB.calm.matches;
      a.spread(0); a.gap.k = 240; a.gap.c = 24; if (a.phase === 'open') a.phase = 'fold';
      document.body.classList.remove('locked'); air.lock(false); bear?.loop.play();
      const photo = stage.copy(await photoOf(a.it));
      await new Promise(r => setTimeout(r, calm ? 0 : 230));
      const to = air.where(i); a.photo = photo; photo.show = true; a.x.to = 0; a.x.v = 0;
      if (to) { a.from = to; a.side = to.x < cx ? -1 : 1; a.fly = 1; a.phase = 'home'; } else { a.from = { x: cx, y: cy, w: S * .7, rx: 0, ry: 0 }; a.fly = 1; a.phase = 'vanish'; }
      const x = to ? to.x : cx, y = to ? to.y : cy, [over, under] = hues;
      under.style.clipPath = 'circle(0px at 50% 50%)';
      if (!calm) await over.animate({ clipPath: [`circle(${reach(x, y)}px at ${x}px ${y}px)`, `circle(0px at ${x}px ${y}px)`] }, { duration: 560, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }).finished.catch(() => { });
      air.hide(i, false); loop.stop(); cast = []; crumbs.length = 0; root.hidden = true; state = 'shut'; cur = -1;
      over.getAnimations().forEach(q => q.cancel()); over.style.clipPath = 'circle(0px at 50% 50%)';
      page.forEach(e => { e.inert = false; });
      document.querySelector('meta[name=theme-color]').content = '#d9aed6';
      opener?.focus?.({ preventScroll: true }); opener = null;
    };

    /* ---------- адреса: #vanilla відкриває смак, «Назад» закриває ---------- */
    const find = () => items.findIndex(it => it.id === decodeURIComponent(location.hash.slice(1)));
    const route = () => { const i = find(); if (i >= 0) { if (state === 'shut') open(i); else if (state === 'open' && i !== cur) turn(i, 1); } else if (state !== 'shut') close(); };
    addEventListener('hashchange', route);
    SB.open = (i, el) => { if (state !== 'shut') return; opener = el || null; pushed = true; if (find() === i) open(i); else location.hash = items[i].id; };
    const leave = () => { if (state !== 'open') return; if (pushed) { pushed = false; history.back(); setTimeout(() => { if (state === 'open') { history.replaceState(null, '', '#menu'); close(); } }, 160); } else { history.replaceState(null, '', location.pathname + location.search); close(); } };

    /* ---------- керування ---------- */
    $('#shut').onclick = leave; $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
    addEventListener('keydown', e => {
      if (state !== 'open') return;
      if (e.key === 'Escape') { e.preventDefault(); leave(); }
      if (e.target !== slider && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); }
      if (e.key === 'Tab') {
        const f = $$('button, input', root).filter(x => x.offsetParent), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    slider.addEventListener('input', () => { touched = true; const a = cast[cast.length - 1]; slider.style.setProperty('--v', slider.value + '%'); if (a?.phase === 'open') a.spread(slider.value / 100); });
    lab.addEventListener('pointerdown', e => { if (e.button) return; Object.assign(drag, { on: true, x: e.clientX, y: e.clientY, dx: 0, dy: 0, at: performance.now(), base: rot.y }); try { lab.setPointerCapture(e.pointerId); } catch (_) { } });
    lab.addEventListener('pointermove', e => { if (drag.on) { drag.dx = e.clientX - drag.x + (drag.base || 0) / .0085; drag.dy = e.clientY - drag.y; } });
    const drop = e => {
      if (!drag.on) return;
      drag.on = false;
      const dx = e.clientX - drag.x, ms = performance.now() - drag.at;
      if (e.type === 'pointerup' && ms < 420 && Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(e.clientY - drag.y) * 1.4) step(dx < 0 ? 1 : -1);
      else if (e.type === 'pointerup' && ms < 260 && Math.hypot(dx, e.clientY - drag.y) < 8) {   /* дотик складає або розкриває */
        const a = cast[cast.length - 1]; if (a?.phase === 'open') { touched = false; a.spread(a.amount > .5 ? 0 : 1); a.size.s = -2.4; if (a.amount) burst(a.it, 40, 1.2); }
      }
    };
    lab.addEventListener('pointerup', drop); lab.addEventListener('pointercancel', drop);
    root.addEventListener('wheel', e => {
      if (e.target.closest('.dock') && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const a = cast[cast.length - 1];
      if (a?.phase === 'open') { touched = true; const v = clamp(a.amount + e.deltaY * .0012); a.spread(v); setSlider(Math.round(v * 100)); }
    }, { passive: false });

    /* ---------- полиця з усіма смаками ---------- */
    items.forEach((it, i) => {
      const b = document.createElement('button'), im = new Image(); b.type = 'button'; b.setAttribute('aria-label', it.name); b.title = it.name; im.alt = ''; im.loading = 'lazy';
      if (it.look) im.src = it.photos[0]; else it.paint().then(q => { im.src = q.url; });
      b.append(im); b.onclick = () => turn(i, i > cur ? 1 : -1); b.addEventListener('pointerenter', () => { kit(i).catch(() => { }); }); dock.append(b);
    });
    if (matchMedia('(hover: hover)').matches) {
      dock.addEventListener('pointermove', e => { for (const b of dock.children) { const r = b.getBoundingClientRect(), d = Math.abs(e.clientX - r.left - r.width / 2); b.firstChild.style.setProperty('--k', (1 + .62 * Math.exp(-((d / 62) ** 2))).toFixed(3)); } });
      dock.addEventListener('pointerleave', () => { for (const b of dock.children) b.firstChild.style.setProperty('--k', 1); });
    }

    return { route, warm: i => kit(i).catch(() => { }), get state() { return state; } };
  };
})();
