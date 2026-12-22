/* Вечірня вітрина: полиці, скляні ковпаки, по два макарони кожного смаку. */
(() => {
  'use strict';
  const SB = window.SB, { $ } = SB;

  SB.showcase = menu => {
    const root = $('#shelves'), wide = matchMedia('(min-width: 861px)');
    const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };

    const cells = menu.items.map((item, i) => {
      const b = el('button', 'cell', `<span class="dome"><img class="plate" src="img/room/cloche-base.webp" alt=""><span class="bite a"><img alt=""></span><span class="bite b"><img alt=""></span><img class="lid" src="img/room/cloche-glass.webp" alt=""></span><span class="name"></span>`);
      b.type = 'button'; $('.name', b).textContent = item.name; b.setAttribute('aria-label', `${item.name}: подивитися зсередини`);
      const [a, c] = SB.$$('.bite img', b);
      if (item.look) { a.src = item.photos[0]; c.src = item.photos[1]; }
      else item.paint().then(p => { a.src = c.src = p.url; a.style.scale = .92; c.style.scale = '-.92 .92'; a.style.transformOrigin = c.style.transformOrigin = '50% 100%'; });
      b.addEventListener('click', () => SB.open(i, b));
      return { el: b, item, bite: $('.a', b), row: 0, col: 0, box: null };
    });

    const measure = () => {
      for (const c of cells) {
        let x = 0, y = 0;
        for (let n = c.bite; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
        const w = c.bite.offsetWidth;
        c.box = { x: x + w / 2, y: y + w / 2, w };
      }
    };
    const arrange = () => {
      const cols = wide.matches ? 4 : 2, rows = [];
      cells.forEach((c, i) => {
        c.row = Math.floor(i / cols); c.col = i % cols;
        const row = rows[c.row] ||= el('div', 'row', wide.matches ? '<i style="left:25%"></i><i style="left:75%"></i>' : '<i style="left:1.5%"></i><i style="left:98.5%"></i>');
        const slot = el('div'); slot.setAttribute('role', 'listitem'); slot.append(c.el); row.append(slot);
      });
      root.replaceChildren(...rows);
      measure();
    };
    arrange(); wide.addEventListener('change', arrange);

    /* ковпак опускається, коли полиця з'являється на екрані */
    const eye = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); eye.unobserve(e.target); } }), { threshold: .45 });
    cells.forEach(c => eye.observe(c.el));
    new IntersectionObserver((list, me) => { if (list.some(e => e.isIntersecting)) { $('#menu').classList.add('on'); me.disconnect(); } }, { threshold: .55 }).observe($('.sign'));

    return {
      cells, measure,
      box: i => cells[i].box,
      land(i, quiet) { const c = cells[i].el.classList; c.toggle('quiet', !!quiet); c.add('in'); },
      lift(i) { cells[i].el.classList.remove('in', 'quiet'); },
      hide(i, on) { cells[i].el.classList.toggle('away', on); }
    };
  };
})();
