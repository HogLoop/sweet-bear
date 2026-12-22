/*
  Налаштування сайту Sweet Bear.
  Змінюйте лише текст у лапках. Усе, що після двох скісних рисок, — підказки.
*/
window.SWEET_BEAR = {
  // Сторінка в Instagram
  instagram: 'https://www.instagram.com/sweet.bear.kyiv/',

  // Telegram-бот для замовлень, наприклад '@sweet_bear_bot' або 'https://t.me/sweet_bear_bot'.
  // Щойно тут з'явиться адреса, QR-код і кнопки «Замовити» самі поведуть до бота.
  telegram: '',

  // Telegram-чат, у який пишуть, доки бота немає: нік акаунта, наприклад '@sweet_bear_kyiv'.
  // Якщо порожньо і тут, і в боті, QR-код веде в Instagram.
  chat: '',

  // Звідки брати меню. Порожньо — з файлу data/menu.js.
  // Можна вказати опубліковану Google Таблицю (CSV) або адресу майбутнього сервера (JSON).
  // Як це зробити, описано в README.md.
  menuUrl: '',

  // Пора року: 'auto' — за календарем, або 'winter', 'spring', 'summer', 'autumn', 'none'.
  season: 'auto'
};
