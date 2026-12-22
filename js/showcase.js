/*
  Вітрина. Два вигляди одного меню: полиці з двома макаронами кожного смаку та список.
  Гість перемикає їх сам, вибір запам'ятовується в його браузері.
*/
(() => {
  'use strict';
  const SB = window.SB, { $, $$ } = SB, KEY = 'sweetbear-view';

  SB.showcase = menu => {
    const root = $('#shelves'), list = $('#list'), view = $('#view');
    const wide = matchMedia('(min-width: 861px), (min-width: 561px) and (max-height: 520px)'), two = matchMedia('(min-width: 761px)');
    const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
    let mode = 'shelves';

    const photos = (item, a, b) => {
      if (item.look) { a.src = item.photos[0]; b.src = item.photos[1]; }
      else item.paint().then(p => { a.src = b.src = p.url; a.style.scale = .92; b.style.scale = '-.92 .92'; a.style.transformOrigin = b.style.transformOrigin = '50% 100%'; });
    };
    const button = (item, i, cls, html) => {
      const b = el('button', cls, html);
      b.type = 'button'; $('.name', b).textContent = item.name; b.setAttribute('aria-label', `${item.name}: подивитися зсередини`);
      b.addEventListener('click', () => SB.open(i, b));
      const slot = el('div'); slot.setAttribute('role', 'listitem'); slot.append(b);
      return { el: b, slot, name: $('.name', b), bite: $('.a', b), row: 0, col: 0, box: null };
    };

    /* ---------- полиці ---------- */
    const cells = menu.items.map((item, i) => {
      const c = button(item, i, 'cell', '<span class="dome"><span class="plate"></span><span class="bite a"><img alt=""></span><span class="bite b"><img alt=""></span><span class="lid"></span></span><span class="name"></span>');
      photos(item, ...$$('.bite img', c.el));
      return c;
    });

    /* ---------- список ---------- */
    const lines = menu.items.map((item, i) => {
      const c = button(item, i, 'line', '<span class="pair"><span class="bite b"><img alt=""></span><span class="bite a"><img alt=""></span></span><span class="what"><span class="name"></span></span><span class="bits" aria-hidden="true"></span>');
      c.el.style.setProperty('--c', item.color); c.slot.style.setProperty('--n', i);
      const [b, a] = $$('.bite img', c.el);
      photos(item, a, b);
      if (item.text) { const s = el('small'); s.textContent = item.text; $('.what', c.el).append(s); }
      for (const id of item.parts.slice(0, 3)) { const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.src = SB.part(id); $('.bits', c.el).append(im); }
      return c;
    });
    list.append(...lines.map(c => c.slot));

    /* ---------- де стоїть макарон: туди сідають ті, що прилетіли з першого екрана ---------- */
    const now = () => mode === 'list' ? lines : cells;
    const measure = () => {
      if (mode === 'shelves') {
        /* цегла на стіні продовжує цеглу за полицями; довга назва трохи меншає, щоб стати на край полиці */
        root.parentElement.style.setProperty('--by', root.offsetTop + 'px');
        for (const c of cells) {
          const n = c.name; n.style.fontSize = '';
          for (let s = parseFloat(getComputedStyle(n).fontSize); s > 13 && (n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1); s--) n.style.fontSize = s - 1 + 'px';
        }
      }
      for (const c of now()) {
        let x = 0, y = 0;
        for (let n = c.bite; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
        const w = c.bite.offsetWidth;
        c.box = { x: x + w / 2, y: y + w / 2, w };
      }
    };
    const arrange = () => {
      const cols = wide.matches ? 4 : 2, pair = two.matches ? 2 : 1, rows = [];
      cells.forEach((c, i) => {
        c.row = Math.floor(i / cols); c.col = i % cols;
        (rows[c.row] ||= el('div', 'row')).append(c.slot);
      });
      lines.forEach((c, i) => { c.row = Math.floor(i / pair); c.col = i % pair; });
      root.replaceChildren(...rows);
      measure();
    };
    const pick = v => {
      mode = v === 'list' ? 'list' : 'shelves';
      view.dataset.on = mode; root.hidden = mode === 'list'; list.hidden = !root.hidden;
      for (const b of $$('button', view)) b.setAttribute('aria-pressed', b.dataset.view === mode);
      measure();
    };
    let saved;
    try { saved = localStorage.getItem(KEY); } catch (e) { /* приватний режим */ }
    pick(saved); arrange();
    wide.addEventListener('change', arrange); two.addEventListener('change', arrange);
    for (const b of $$('button', view)) b.addEventListener('click', () => {
      if (b.dataset.view === mode) return;
      list.classList.add('fresh'); pick(b.dataset.view);
      try { localStorage.setItem(KEY, mode); } catch (e) { /* приватний режим */ }
      dispatchEvent(new Event('scroll'));
    });

    /* полиця оживає, коли з'являється на екрані */
    const eye = new IntersectionObserver(seen => seen.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); eye.unobserve(e.target); } }), { threshold: .45 });
    cells.forEach(c => eye.observe(c.el));
    new IntersectionObserver((seen, me) => { if (seen.some(e => e.isIntersecting)) { $('#menu').classList.add('on'); me.disconnect(); } }, { threshold: .55 }).observe($('.sign'));

    const both = (i, f) => { for (const c of [cells[i], lines[i]]) f(c.el.classList); };
    return {
      measure,
      box: i => now()[i].box,
      place: i => now()[i],
      land(i, quiet) { both(i, c => { c.toggle('quiet', !!quiet); c.add('in'); }); },
      lift(i) { both(i, c => c.remove('in', 'quiet')); },
      hide(i, on) { both(i, c => c.toggle('away', on)); }
    };
  };
})();
