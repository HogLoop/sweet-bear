/* Збирання сторінки докупи */
(async () => {
  'use strict';
  const SB = window.SB, { $, $$ } = SB;

  for (const a of $$('[data-instagram]')) {
    a.href = SB.config.instagram; a.target = '_blank'; a.rel = 'noopener';
    if ('handle' in a.dataset) a.textContent = '@' + SB.config.instagram.replace(/\/+$/, '').split('/').pop();
  }

  /* ---------- кімнати: пора року та орієнтація екрана ---------- */
  const tall = matchMedia('(max-aspect-ratio: 4/5)'), season = ['winter', 'spring', 'summer', 'autumn'].includes(SB.season) ? SB.season : 'winter';
  const paint = id => { $('#' + id).src = `img/room/${id}${tall.matches ? '-p' : ''}-${season}.webp`; };
  /* вечірня кімната внизу сторінки вантажиться після першого екрана */
  paint('morning'); tall.addEventListener('change', () => { paint('morning'); paint('night'); });

  SB.glass(document);
  SB.order();
  const weather = SB.weather($('#weather'));
  weather.play();

  /*
    Вранці й увечері це та сама 3D-кімната. Камера відома, тож місце кожного вогника й чашки рахуємо
    з їхніх координат у сцені: x вправо, y вглиб, z угору.
  */
  const lens = (from, eye, kx, ky, shift) => (x, y, z) => [.5 + x / (y + from) * kx, .5 - (z - eye) / (y + from) * ky - shift];
  const garland = (at, x0, x1, z0, z1, sag, n) => Array.from({ length: n }, (_, i) => { const u = (i + .5) / n; return [...at(SB.mix(x0, x1, u), 1.78, SB.mix(z0, z1, u) - sag * 4 * u * (1 - u) - .04), .011, .62]; });
  const glazing = () => {
    const a = lens(8.2, 2.6, .8889, 1.5797, .1630), b = lens(10.6, 2.9, 2.667, 1.5, .0655), spring = season === 'spring' ? [[0, 0], [.30, .08], [.14, -.22]] : [];
    return {
      wide: {
        panes: [[.0702, .1084, .2974, .6153], [.7026, .1084, .9298, .6153]], mask: 'img/room/panes.webp',
        glow: [...garland(a, -6.4, -2.15, 4.4, 4.4, .26, 17), ...garland(a, -2.15, 2.15, 4.4, 4.4, .26, 17), ...garland(a, 2.15, 6.4, 4.4, 4.4, .26, 17), [...a(-1.86, 1, 3.5), .05, .5], [...a(1.8, 1, 3.26), .05, .5], [...a(-1.95, -.3, .16), .026, .8, 1], [...a(-1.72, -.42, .12), .024, .8, 1], ...spring.map(([x, y]) => [...a(-3.62 + x, -.52 + y, .15), .024, .8, 1])],
        steam: [[...a(1.98, -.72, .24), .021], [...a(3.62, -.42, .21), .018], [...a(2.21, .53, .47), .011], [...a(3.11, .33, .47), .011]]
      },
      tall: {
        panes: [[0, .2701, .3083, .6607], [.6917, .2701, 1, .6607]], mask: 'img/room/panes-p.webp',
        glow: [...garland(b, -3.2, 0, 5.95, 5.9, .36, 15), ...garland(b, 0, 3.2, 5.9, 5.95, .36, 15), [...b(-1.02, .9, 3.92), .10, .5], [...b(1.08, .9, 3.66), .10, .5], ...spring.map(([x, y]) => [...b(-1.4 + x, -.55 + y, .15), .05, .8, 1])].map(q => q[2] === .011 ? [q[0], q[1], .024, q[3]] : q),
        steam: [[...b(1.32, -.25, .22), .042], [...b(1.22, .90, .37), .022], [...b(1.90, .70, .37), .022]]
      }
    };
  };
  const day = SB.room($('.loft .room canvas'), $('#morning'), glazing()), dark = SB.room($('.night .room canvas'), $('#night'), glazing(), true);
  day.play();

  const menu = await SB.loadMenu();
  $('#title').textContent = menu.title;
  const n = menu.items.length;
  $('#lead').textContent = `${n} ${SB.plural(n, 'смак', 'смаки', 'смаків')} макаронс. Торкніться будь-якого або попросіть ведмедика обрати за вас.`;

  const show = SB.showcase(menu), bear = new SB.Bear();
  const alive = await bear.load().then(() => true, () => false);
  if (alive) { bear.place($('#host'), [1, 1, 1]); bear.loop.play(); }
  const air = await SB.flight(menu, show, alive && bear);
  const inside = SB.inside(menu, air, alive && bear);
  SB.play = SB.game(menu, air, alive && bear);

  /* ---------- ведмедик обирає за вас ---------- */
  let last = -1;
  $('#bear').addEventListener('click', () => {
    if (inside.state !== 'shut') return;
    let i; do i = Math.floor(Math.random() * n); while (i === last && n > 1);
    last = i; inside.warm(i);
    if (alive) bear.hop(1.5);
    const b = $('#bear').getBoundingClientRect(); air.wave(b.left + b.width / 2, b.top + b.height * .45, 900);
    setTimeout(() => SB.open(i, $('#bear')), SB.calm.matches ? 0 : 420);
  });

  /* ---------- що видно, те й живе ---------- */
  const bar = $('#bar'), wall = $('#menu'), night = $('#telegram');
  const watch = () => {
    const y = scrollY, vh = innerHeight, wallTop = wall.offsetTop + wall.offsetParent.offsetTop, wallEnd = wallTop + wall.offsetHeight;
    bar.classList.toggle('dark', y > wallTop - 40);
    const atHome = y < vh * 1.05, atNight = y + vh > wallEnd + 4;
    atHome ? day.play() : day.stop(); atNight ? dark.play() : dark.stop();
    night.style.visibility = atNight ? '' : 'hidden';
    if (alive) {
      bear.place(atNight ? $('#nighthost') : $('#host'), atNight ? [.80, .74, .97] : [1, 1, 1]);
      if (inside.state === 'shut') (atHome && y < vh * .98) || atNight ? bear.loop.play() : bear.loop.stop();
    }
  };
  addEventListener('scroll', watch, { passive: true });
  addEventListener('resize', () => { bear.fit(); watch(); });
  watch();

  air.start();
  document.body.classList.add('ready');
  paint('night');
  inside.route();

  /* вечірня кімната «прилипає» до низу екрана, тому до неї треба прокрутити всю сторінку */
  if (location.hash === '#menu') wall.scrollIntoView();
  if (location.hash === '#telegram') scrollTo(0, document.documentElement.scrollHeight);
})().catch(e => { console.error(e); });
