/*
  Гра «Нагодуй ведмедика». Макарони падають згори, ведмедик їх ловить, а від сніжок ухиляється.
  Іде просто на першому екрані: та сама кімната, той самий ведмедик, ті самі макарони.
*/
(() => {
  'use strict';
  const SB = window.SB, { $, clamp, mix, ease, follow, rand } = SB, KEY = 'sweetbear-best', LIVES = 3, FEET = .93;

  /* сніжка взимку, дощова крапля в решту року */
  const snowball = () => {
    const c = SB.canvas(180, 180), g = c.getContext('2d'), q = g.createRadialGradient(70, 62, 8, 90, 90, 84);
    q.addColorStop(0, '#ffffff'); q.addColorStop(.6, '#e9f0ff'); q.addColorStop(1, '#a9b9e6');
    g.fillStyle = q; g.beginPath();
    for (let k = 0; k <= 72; k++) { const a = k / 72 * Math.PI * 2, r = 80 + 2.6 * Math.sin(a * 7) + 2 * Math.sin(a * 11 + 1); g.lineTo(90 + Math.cos(a) * r, 90 + Math.sin(a) * r); }
    g.fill(); g.globalCompositeOperation = 'source-atop';
    for (let k = 0; k < 130; k++) { const a = rand(Math.PI * 2), r = Math.sqrt(Math.random()) * 80, s = rand(2, 9); g.fillStyle = k % 2 ? 'rgba(255,255,255,.55)' : 'rgba(150,170,224,.20)'; g.beginPath(); g.arc(90 + Math.cos(a) * r, 90 + Math.sin(a) * r, s, 0, 7); g.fill(); }
    return c;
  };
  const drop = () => {
    const c = SB.canvas(180, 180), g = c.getContext('2d'), q = g.createRadialGradient(72, 104, 6, 90, 112, 78);
    q.addColorStop(0, '#e6faff'); q.addColorStop(.55, '#86cdf0'); q.addColorStop(1, '#3f86cf');
    g.fillStyle = q; g.beginPath(); g.moveTo(90, 8); g.bezierCurveTo(104, 52, 146, 82, 146, 118); g.arc(90, 118, 56, 0, Math.PI); g.bezierCurveTo(34, 82, 76, 52, 90, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(68, 106, 9, 18, .4, 0, 7); g.fill();
    return c;
  };

  SB.game = (menu, air, bear) => {
    const root = $('#game'), start = $('#feed'), score = $('#score'), hearts = $('#hearts'), hint = $('#hint'), wish = $('#wish'), pops = $('#pops'), over = $('#over');
    const stage = air.stage, flock = air.flock, page = [$('#page'), $('#bar')], winter = SB.season === 'winter' || SB.season === 'none', p = SB.pointer;
    if (!bear || !flock.length) return;
    start.hidden = false;
    hint.textContent = `Ведіть ведмедика мишкою або пальцем. Ловіть макарони й тікайте від ${winter ? 'сніжок' : 'крапель'}!`;

    let state = 'off', hero, ball, vw, vh, W, H, floor, size, x, vx, to, items, time, next, last, points, fed, life, want, safe, slow, tally, from, talk, keys = 0, best = 0;
    try { best = +localStorage.getItem(KEY) || 0; } catch (e) { /* приватний режим */ }

    const fit = () => {
      vw = document.documentElement.clientWidth; vh = innerHeight;
      H = Math.min(vh * .38, vw * .68); W = H * 670 / 1070; floor = vh * .925; size = Math.min(vw * .19, vh * .125);
    };

    /* ---------- крихти та сніг ---------- */
    const bits = [], buf = new Float32Array(200 * 8);
    const burst = (cx, cy, colors, n, power) => {
      const col = colors.map(SB.hex);
      for (let k = 0; k < n && bits.length < 190; k++) { const a = rand(Math.PI * 2), v = rand(.2, 1) * power * H; bits.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - H * .5, s: rand(3, 9) * (H / 330 + .2), c: SB.pick(col), t: 0, end: rand(.5, 1.1) }); }
    };
    const crumbs = dt => {
      let n = 0;
      for (let k = bits.length - 1; k >= 0; k--) {
        const b = bits[k]; b.t += dt;
        if (b.t > b.end) { bits.splice(k, 1); continue; }
        b.vy += H * 4.2 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        buf.set([b.x, b.y, b.s, 0, ...b.c, clamp((b.end - b.t) * 5)], n++ * 8);
      }
      stage.crumbs(buf, n);
    };
    const say = (text, px, py, cls = '') => {
      const e = document.createElement('span'); e.className = 'hand ' + cls; e.textContent = text;
      pops.append(e);
      const w = e.offsetWidth; e.style.left = clamp(px - w / 2, 8, vw - w - 8) + 'px'; e.style.top = py + 'px';
      e.addEventListener('animationend', () => e.remove());
    };

    const lives = () => { hearts.innerHTML = Array.from({ length: LIVES }, (_, k) => `<svg viewBox="0 0 24 24" class="${k < life ? '' : 'gone'}" aria-hidden="true"><path d="M12 20.4C4.6 15.6 2.8 11.9 2.8 8.9a4.7 4.7 0 0 1 9.2-1.6 4.7 4.7 0 0 1 9.2 1.6c0 3-1.8 6.7-9.2 11.5z"/></svg>`).join(''); hearts.setAttribute('aria-label', `Життів: ${life}`); };
    const ask = () => {
      let i; do i = Math.floor(Math.random() * flock.length); while (i === want && flock.length > 1);
      want = i; const im = $('img', wish), it = menu.items[i];
      if (it.look) im.src = it.photos[0]; else it.paint().then(q => { if (want === i) im.src = q.url; });
      $('b', wish).textContent = it.name; wish.classList.remove('new'); void wish.offsetWidth; wish.classList.add('new');
      /* назва показується на дві секунди, далі лишається тільки фото, щоб не затуляти гру */
      clearTimeout(talk); wish.classList.add('talk'); talk = setTimeout(() => wish.classList.remove('talk'), 2600);
    };

    /* ---------- що падає ---------- */
    const spawn = () => {
      const k = 1 - Math.exp(-time / 52), bad = time > 2.5 && last !== 'ball' && Math.random() < mix(.22, .42, k), busy = new Set(items.filter(o => o.i >= 0).map(o => o.i));
      const free = flock.map((_, i) => i).filter(i => !busy.has(i));
      if (!bad && !free.length) return;
      const reach = Math.min(vw / 2 - size * .6, vh * .72), i = bad ? -1 : !busy.has(want) && Math.random() < .34 ? want : SB.pick(free);
      const step = vh * .85, prev = items.length ? items[items.length - 1].x : x, px = clamp(prev + rand(-step, step), vw / 2 - reach, vw / 2 + reach);
      items.push({ i, s: bad ? stage.copy(ball) : flock[i].base, x: px, y: -size, w: size * (bad ? .82 : 1), v: vh * mix(.36, .92, k) * rand(.88, 1.12), a: rand(6), spin: rand(-1.6, 1.6), rz: rand(-.5, .5), eat: 0, land: 0 });
      last = bad ? 'ball' : 'mac';
    };
    const hide = o => { o.s.show = false; if (stage.flat && o.i < 0) o.s.el.remove(); };

    /* хмаринка з бажаним смаком тримається біля вуха */
    const bubble = (bx, top, w) => {
      const side = bx > vw * .55 ? -1 : 1, ww = wish.offsetWidth;
      wish.style.transform = `translate(${clamp(side > 0 ? bx + w * .34 : bx - w * .34 - ww, 8, vw - ww - 8).toFixed(1)}px,${(top - wish.offsetHeight * .30).toFixed(1)}px)`; wish.dataset.side = side;
    };

    /* ---------- кадр ---------- */
    const loop = SB.loop((raw, t) => {
      const dt = raw * slow;
      stage.begin();
      if (state === 'intro' || state === 'outro') {
        time += dt; const k = ease(time / .8);
        flock.forEach((s, n) => {
          const e = clamp((time - n * .012) / .62); s.y0 ??= s.Y;
          Object.assign(s.base, { x: s.X, y: s.y0 - e * e * (vh + 260), rz: (n % 2 ? 1 : -1) * e * 1.4, show: e < 1, alpha: 1 }); if (e < 1) stage.draw(s.base);
        });
        hero.draw(dt, t, mix(from.x, x - W / 2, k), mix(from.y, floor - H * FEET, k), mix(from.w, W, k), mix(from.h, H, k), { x: 0, y: -.5 });
        stage.end(); bubble(mix(from.x + from.w / 2, x, k), mix(from.y, floor - H * FEET, k), mix(from.w, W, k));
        if (time > 1) { flock.forEach(s => { s.y0 = undefined; s.base.show = false; }); state = 'play'; time = 0; next = .15; }
        return;
      }

      /* рух */
      if (keys) to = clamp(to + keys * vw * .95 * dt, 0, vw);
      const was = x; x = follow(x, clamp(to, W * .40, vw - W * .40), 12, dt); vx = follow(vx, dt ? (x - was) / dt : 0, 14, dt);
      hero.lean = clamp(vx / vw * .16, -.20, .20);
      if (state === 'play') { time += dt; if ((next -= dt) < 0) { spawn(); next = mix(.86, .40, 1 - Math.exp(-time / 48)) * rand(.8, 1.15); } }
      safe -= dt;

      const ox = x - W / 2, oy = floor - H * FEET, mouth = { x: x + hero.lean * H * .62, y: oy + H * .335 };
      const seek = items.filter(o => o.i >= 0 && !o.eat && !o.land).sort((a, b) => b.y - a.y)[0];
      const blink = safe > 0 && safe < 1.1 && Math.floor(safe * 9) % 2;
      if (safe > 1.1) hero.lid = .12;
      hero.body.alpha = hero.head.alpha = blink ? .45 : 1;
      hero.draw(dt, t, ox, oy, W, H, seek ? { x: Math.tanh((seek.x - mouth.x) / (W * .9)), y: Math.tanh((seek.y - mouth.y) / (vh * .4)) } : { x: 0, y: 0 }, 9);

      for (const o of items) {
        o.a += dt;
        if (o.eat) {   /* летить у рот */
          o.eat += dt / .15; const k = clamp(o.eat - 1);
          Object.assign(o.s, { x: mix(o.x, mouth.x, k), y: mix(o.y, mouth.y, k), w: o.w * mix(1, .25, k), show: true });
          if (k >= 1) o.gone = true;
        } else if (o.land) {
          o.land += dt; const k = o.land - 1;
          Object.assign(o.s, { x: o.x, y: floor - o.w * .34 - Math.abs(Math.sin(k * 6)) * o.w * .5 * Math.exp(-k * 4), alpha: clamp((.95 - k) * 4), show: true });
          if (k > .95) o.gone = true;
        } else {
          o.y += o.v * dt; o.rz += o.spin * dt;
          Object.assign(o.s, { x: o.x, y: o.y, w: o.w, sx: 1, sy: 1, dx: 0, dy: 0, dz: 0, persp: 1, light: .7, gloss: .15, alpha: 1, rx: Math.sin(o.a * 1.7) * .22, ry: Math.sin(o.a * 1.3) * .5, rz: o.i < 0 ? (winter ? o.rz * 2 : 0) : o.rz, show: true });
          const near = Math.abs(o.x - (x + hero.lean * H * .5)) < W * .36 + o.w * .20 && o.y > oy + H * .06 && o.y < oy + H * .62;
          if (near && o.i < 0) {
            if (safe <= 0 && state === 'play') {
              o.gone = true; safe = 1.7; life--; lives(); burst(o.x, o.y, winter ? ['#ffffff', '#dfe9ff', '#bccbf2'] : ['#bfe8fb', '#7cc4ec'], 46, 1.5); hero.tilt.s = (o.x < x ? 1 : -1) * 9; hero.squash.s = -3.4; hero.lid = 0;
              say(winter ? 'Ой, холодно!' : 'Ой, мокро!', x, oy - 34, 'cold');
              if (!SB.calm.matches) document.body.classList.add('bump'); setTimeout(() => document.body.classList.remove('bump'), 420);
              if (!life) end();
            }
          } else if (near && state === 'play') {
            const it = menu.items[o.i], good = o.i === want;
            o.eat = 1; points += good ? 5 : 1; fed++; tally[o.i] = (tally[o.i] || 0) + 1; score.textContent = points; score.classList.remove('up'); void score.offsetWidth; score.classList.add('up');
            burst(mouth.x, mouth.y, it.crumb, good ? 34 : 18, good ? 1.3 : .9); hero.squash.s = good ? -4.2 : -2.6; hero.tilt.s = rand(-2.4, 2.4);
            say(good ? 'Смакота! +5' : it.name + ' +1', mouth.x, oy - 30, good ? 'good' : ''); if (good) ask();
          } else if (o.y > floor - o.w * .4) { if (o.i < 0) { o.gone = true; burst(o.x, floor - 6, winter ? ['#ffffff', '#dfe9ff'] : ['#bfe8fb', '#7cc4ec'], 16, .7); } else o.land = 1; }
          stage.shadow(null, o.x, floor + 4, o.w * 1.1, o.w * .26, [.18, .04, .18], .34 * clamp(o.y / floor) ** 1.5);
        }
        if (!o.gone) stage.draw(o.s);
      }
      items = items.filter(o => { if (o.gone) hide(o); return !o.gone; });
      crumbs(dt);
      stage.end();

      bubble(x, oy, W);
    });

    /* ---------- початок і кінець ---------- */
    const begin = () => {
      Object.assign(hero, { lean: 0 }); items = []; bits.length = 0; time = 0; next = .4; last = ''; points = fed = 0; life = LIVES; safe = 0; slow = 1; tally = {}; vx = 0; want = -1; keys = 0;
      x = to = vw / 2; score.textContent = 0; lives(); ask(); over.hidden = true; root.classList.remove('done'); hint.classList.remove('gone'); setTimeout(() => hint.classList.add('gone'), 4600);
    };
    const play = async () => {
      if (state !== 'off') return;
      state = 'load'; fit(); scrollTo({ top: 0, behavior: 'instant' });
      if (!hero) { hero = new SB.Bear(); await Promise.all([hero.load(stage), stage.add(winter ? snowball() : drop(), { relief: .8, light: .5, gloss: .06 }).then(b => { ball = b; b.show = false; })]); }
      const b = $('#host').getBoundingClientRect(); from = { x: b.left, y: b.top, w: b.width, h: b.height };
      page.forEach(e => { e.inert = true; }); document.body.classList.add('locked', 'playing'); root.hidden = false; root.focus({ preventScroll: true });
      air.lock(true); bear.loop.stop(); begin(); state = 'intro'; loop.play();
    };
    const end = () => {
      state = 'end'; slow = .35; const record = points > best;
      if (record) { best = points; try { localStorage.setItem(KEY, best); } catch (e) { /* приватний режим */ } }
      setTimeout(() => {
        if (state !== 'end') return;
        slow = 1; root.classList.add('done');
        $('#overtitle').textContent = record && points ? 'Новий рекорд!' : 'Смачно, дякую!';
        $('#overtext').textContent = `Балів: ${points}. ${fed ? `Ведмедик з'їв ${fed} ${SB.plural(fed, 'макарон', 'макарони', 'макаронів')}.` : 'Ведмедик лишився голодний.'}${record ? '' : ` Ваш рекорд: ${best}.`}`;
        const top = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 5);
        $('#eaten').replaceChildren(...top.map(([i, n]) => {
          const it = menu.items[i], e = document.createElement('button'), im = new Image(), c = document.createElement('b'); e.type = 'button'; e.title = it.name; e.setAttribute('aria-label', `${it.name}: подивитися зсередини`); im.alt = ''; c.textContent = '×' + n;
          if (it.look) im.src = it.photos[0]; else it.paint().then(q => { im.src = q.url; });
          e.append(im, c); e.onclick = () => { quit(); setTimeout(() => SB.open(+i, start), 900); }; return e;
        }));
        over.hidden = false; $('#again').focus({ preventScroll: true });
      }, SB.calm.matches ? 300 : 900);
    };
    const quit = () => {
      if (state === 'off' || state === 'load') return;
      state = 'off'; loop.stop(); items.forEach(hide); items = [];
      hero.body.show = hero.head.show = false; stage.begin(); stage.end(); hero.body.show = hero.head.show = true;
      root.hidden = true; document.body.classList.remove('locked', 'playing', 'bump'); page.forEach(e => { e.inert = false; });
      air.again(); bear.loop.play(); air.lock(false); start.focus({ preventScroll: true });
    };

    start.addEventListener('click', play);
    $('#again').addEventListener('click', () => { begin(); state = 'play'; root.focus({ preventScroll: true }); });
    $('#tomenu').addEventListener('click', () => { quit(); $('#menu').scrollIntoView({ behavior: SB.calm.matches ? 'auto' : 'smooth' }); });
    $('#quit').addEventListener('click', quit);
    const lead = e => { if (state === 'play' || state === 'end') to = e.clientX; };
    root.addEventListener('pointermove', lead); root.addEventListener('pointerdown', lead);
    addEventListener('resize', () => { if (state !== 'off') { fit(); to = clamp(to ?? vw / 2, 0, vw); } });
    addEventListener('keydown', e => {
      if (state === 'off') return;
      if (e.key === 'Escape') { e.preventDefault(); quit(); }
      const d = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1, A: -1, D: 1, ф: -1, в: 1, Ф: -1, В: 1 }[e.key];
      if (d && over.hidden) { e.preventDefault(); keys = d; }
      if (e.key === 'Tab') {
        const f = SB.$$('button', root).filter(b => b.offsetParent), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === a || document.activeElement === root)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    addEventListener('keyup', e => { if (/^(Arrow(Left|Right)|[adфв])$/i.test(e.key)) keys = 0; });
    return { play, quit, get state() { return state; }, get debug() { return { x, points, life, items, time, W, H, floor }; } };
  };
})();
