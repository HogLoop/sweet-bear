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
  const rooms = () => { for (const id of ['morning', 'night']) $('#' + id).src = `img/room/${id}${tall.matches ? '-p' : ''}-${season}.webp`; };
  rooms(); tall.addEventListener('change', rooms);

  SB.glass(document);
  SB.telegram();
  const weather = SB.weather($('#weather'));
  weather.play();

  const grid = (panes, xs, ys, wx, wy) => ({ panes, bars: panes.flatMap(([x0, y0, x1, y1]) => [...xs.filter(x => x > x0 && x < x1).map(x => [x - wx, y0, x + wx, y1]), ...ys.map(y => [x0, y - wy, x1, y + wy])]) });
  const day = SB.outside($('.loft .room canvas'), $('#morning'), {
    wide: grid([[.0715, .166, .2965, .655], [.703, .166, .931, .655]], [.1235, .1835, .2435, .757, .8165, .876], [.263, .368, .473, .578], .0021, .0026),
    tall: grid([[0, .2795, .277, .655], [.725, .2795, 1, .655]], [.063, .175, .826, .937], [.340, .407, .475, .542, .610], .0042, .0022)
  });
  const dark = SB.outside($('.night .room canvas'), $('#night'), {
    wide: grid([[.2335, .182, .766, .672]], [.3055, .383, .4605, .5385, .616, .6935], [.278, .384, .489, .5945], .0024, .0030),
    tall: grid([[.143, .263, .855, .690]], [.317, .5, .683], [.332, .407, .483, .559, .635], .0045, .0024)
  }, 1.25);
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
  inside.route();

  if (location.hash.length < 2) return;
  const spot = ['#menu', '#telegram'].includes(location.hash) && $(location.hash);
  if (spot) spot.scrollIntoView();
})().catch(e => { console.error(e); });
