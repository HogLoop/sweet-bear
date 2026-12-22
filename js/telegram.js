/* QR-код бота. Поки посилання в config.js порожнє, малюється декоративна заглушка, яку камера не зчитує. */
(() => {
  'use strict';
  const SB = window.SB, { $ } = SB;
  const eye = (x, y) => `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="1.9" fill="none" stroke="#34113a"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="1" fill="#34113a"/>`;

  SB.telegram = () => {
    const box = $('#code'), url = String(SB.config.telegram || '').trim(), ok = /^https:\/\/(t\.me|telegram\.me)\/\S+$/i.test(url);
    let n = 29, dark;
    if (ok) { const q = qrcode(0, 'H'); q.addData(url); q.make(); n = q.getModuleCount(); dark = (x, y) => q.isDark(y, x); }
    else { let s = 7; const field = Array.from({ length: n * n }, () => (s = (s * 16807) % 2147483647) / 2147483647 > .54); dark = (x, y) => field[y * n + x]; }
    const mid = n / 2, hole = ok ? n * .115 : n * .17, pad = ok ? 3.6 : 2.6, dots = [];
    const corner = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (corner(x, y) || Math.hypot(x + .5 - mid, y + .5 - mid) < hole || !dark(x, y)) continue;
      dots.push(ok ? `<rect x="${x - .01}" y="${y - .01}" width="1.02" height="1.02" rx=".3"/>` : `<circle cx="${x + .5}" cy="${y + .5}" r=".46"/>`);
    }
    box.innerHTML = `<div><svg viewBox="${-pad} ${-pad} ${n + pad * 2} ${n + pad * 2}" role="img" aria-label="${ok ? 'QR-код Telegram-бота' : 'Тут буде QR-код Telegram-бота'}"><g fill="#34113a"${ok ? '' : ' opacity=".34"'}>${dots.join('')}</g>${eye(0, 0)}${eye(n - 7, 0)}${eye(0, n - 7)}</svg><img src="img/logo.webp" alt=""></div>${ok ? '' : '<span>QR-код з’явиться разом із ботом</span>'}`;
    if (!ok) return;
    const a = $('#gobot'); a.href = url; a.hidden = false; a.target = '_blank'; a.rel = 'noopener';
    $('#botnote').textContent = 'Наведіть камеру на код. У боті можна зробити замовлення, побачити ціни, склад і алергени.';
    $('.go.soft').textContent = 'Instagram';
  };
})();
