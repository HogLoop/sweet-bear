/*
  Замовлення: QR-код і посилання. Ведуть до бота; доки його немає, у Telegram-чат; якщо немає й чату, в Instagram.
  Адреси лежать у data/config.js. Той самий код стоїть у віконці «Замовити» та внизу сторінки.
*/
(() => {
  'use strict';
  const SB = window.SB, { $, $$ } = SB;

  /* приймає і @нік, і повну адресу */
  const telegram = v => {
    v = String(v || '').trim();
    if (/^@?[a-z]\w{3,31}$/i.test(v)) return 'https://t.me/' + v.replace('@', '');
    return /^https:\/\/(t\.me|telegram\.me)\/\S+$/i.test(v) ? v : '';
  };
  const target = () => {
    const bot = telegram(SB.config.telegram), chat = telegram(SB.config.chat);
    if (bot) return { url: bot, title: 'Замовлення в Telegram', go: 'Відкрити бота', note: 'Наведіть камеру на код або натисніть кнопку. У боті можна зробити замовлення, побачити ціни, склад і алергени.' };
    if (chat) return { url: chat, title: 'Замовлення в Telegram', go: 'Написати в Telegram', note: 'Наведіть камеру на код або натисніть кнопку й напишіть нам. Ціни, склад і алергени підкажемо в чаті.' };
    return { url: SB.config.instagram, insta: true, title: 'Замовлення в Instagram', go: 'Написати в Instagram', note: 'Наведіть камеру на код або натисніть кнопку й напишіть нам. Ціни, склад і алергени підкажемо в повідомленні.' };
  };

  const draw = url => {
    const q = qrcode(0, 'H'); q.addData(url); q.make();
    const n = q.getModuleCount(), mid = n / 2, pad = 3.6, dots = [];
    const corner = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    const eye = (x, y) => `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="1.9" fill="none" stroke="#34113a"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="1"/>`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (corner(x, y) || Math.hypot(x + .5 - mid, y + .5 - mid) < n * .115 || !q.isDark(y, x)) continue;
      dots.push(`<rect x="${x - .01}" y="${y - .01}" width="1.02" height="1.02" rx=".3"/>`);
    }
    return `<svg viewBox="${-pad} ${-pad} ${n + pad * 2} ${n + pad * 2}" role="img" aria-label="QR-код"><g fill="#34113a">${dots.join('')}${eye(0, 0)}${eye(n - 7, 0)}${eye(0, n - 7)}</g></svg><img src="img/logo.webp" alt="">`;
  };

  SB.order = () => {
    const to = target(), box = $('#order');
    for (const e of $$('[data-code]')) e.innerHTML = draw(to.url);
    for (const e of $$('[data-order-title]')) e.textContent = to.title;
    for (const e of $$('[data-order-note]')) e.textContent = to.note;
    for (const e of $$('[data-order-link]')) { e.href = to.url; e.textContent = to.go; e.target = '_blank'; e.rel = 'noopener'; }
    for (const e of $$('.act [data-instagram]')) e.hidden = !!to.insta;

    const open = e => {
      if (box.open) return;
      const b = e.currentTarget.getBoundingClientRect(), sheet = $('.sheet', box);
      box.classList.remove('bye'); box.showModal(); document.body.classList.add('locked');
      /* віконце виростає з кнопки */
      const s = sheet.getBoundingClientRect();
      sheet.style.transformOrigin = `${b.left + b.width / 2 - s.left}px ${b.top + b.height / 2 - s.top}px`;
    };
    const close = () => {
      if (!box.open || box.classList.contains('bye')) return;
      const end = () => { box.close(); box.classList.remove('bye'); document.body.classList.remove('locked'); };
      if (SB.calm.matches) return end();
      box.classList.add('bye'); setTimeout(end, 220);
    };
    for (const b of $$('[data-order]')) b.addEventListener('click', open);
    box.addEventListener('cancel', e => { e.preventDefault(); close(); });
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('.shut')) close(); });
  };
})();
