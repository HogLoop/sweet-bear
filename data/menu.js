/*
  Меню, яке показує сайт, якщо в config.js не вказано Google Таблицю.

  name        назва смаку
  look        готовий вигляд із data/looks.js (фото та шари)
  shell       колір кришечок, якщо готового вигляду немає
  filling     колір начинки, якщо готового вигляду немає
  ingredients що розлітається навколо: 'полуниця, шоколад'

  Щоб додати новий смак, досить однієї назви:
  { name: 'Полуниця / банан' }
  Кольори й інгредієнти сайт підбере сам.
*/
window.SWEET_BEAR_MENU = {
  title: 'Зимове меню',
  items: [
    { name: 'Кіндер Пінгві', look: 'penguin' },
    { name: 'Ваніль / мандарин', look: 'vanilla' },
    { name: 'Бабл-гам', look: 'cat' },
    { name: 'Матча / малина', look: 'matcha' },
    { name: 'Зелене яблуко / полуниця', look: 'turtle' },
    { name: 'Буено', look: 'bueno' },
    { name: 'Гранат / смородина', look: 'pomegranate' },
    { name: 'Банан / Нутелла', look: 'koala' },
    { name: 'Кіндер', look: 'kinder' },
    { name: 'Фісташка / вишня', look: 'pistachio' },
    { name: 'Манго / кокос', look: 'mango' },
    { name: 'Ірландський крем / карамель', look: 'irish' },
    { name: 'Пармезан / абрикос', look: 'parmesan' },
    { name: 'Снікерс', look: 'snickers' },
    { name: 'Дор блю / груша', look: 'dorblu' },
    { name: 'Три молока', look: 'milk' }
  ]
};
