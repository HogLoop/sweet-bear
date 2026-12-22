/*
  Каталог готових виглядів. Для кожного є два фото з меню (img/photo), 3D-шари (img/layers)
  і карта глибини (img/depth).

  tile    місце фото на спільній карті глибини img/depth/photos.png
  view    яке з двох фото літає на першому екрані: 'a' або 'b'
  color   колір, яким заливається екран, коли макарон розкривається
  crumb   кольори крихт
  parts   інгредієнти з img/ingredients
  deco    є окремий шар прикраси
  face    макарон-звірятко: шари розходяться по діагоналі
  words   як цей вигляд можна назвати в Google Таблиці
*/
window.SWEET_BEAR_LOOKS = {
  penguin:     { tile: 0,  view: 'a', color: '#bfe3f4', crumb: ['#8f8b8f', '#f3ead2', '#ffb81f'], parts: ['choco', 'drop', 'balls'], face: true, words: ['пінгвін', 'пінгві'] },
  vanilla:     { tile: 1,  view: 'b', color: '#ffc98f', crumb: ['#f59a40', '#fff3dd', '#e58325'], parts: ['mandarin', 'segment', 'vanilla', 'leaf'], deco: true, words: ['ваніль / мандарин'] },
  cat:         { tile: 2,  view: 'a', color: '#b9e9ee', crumb: ['#ff8790', '#f7e8d2', '#ff6f9f'], parts: ['gum'], face: true, words: ['кіт', 'котик', 'бабл-гам'] },
  matcha:      { tile: 3,  view: 'b', color: '#c3e6b4', crumb: ['#f262a8', '#efe4c4', '#c81f52'], parts: ['raspberry', 'tea'], deco: true, words: ['матча / малина'] },
  turtle:      { tile: 4,  view: 'a', color: '#ffbcc6', crumb: ['#94bd74', '#f2eedf', '#d8b45c'], parts: ['apple', 'strawberry'], face: true, words: ['черепаха', 'черепашка', 'зелене яблуко / полуниця'] },
  bueno:       { tile: 5,  view: 'b', color: '#ffdcae', crumb: ['#7b4f38', '#efe7d8', '#b08f7b'], parts: ['hazelnut', 'choco'], words: ['буено'] },
  pomegranate: { tile: 6,  view: 'a', color: '#dcc6f8', crumb: ['#b98ede', '#f7a6a2', '#a01436'], parts: ['aril', 'currant'], deco: true, words: ['гранат / смородина'] },
  koala:       { tile: 7,  view: 'b', color: '#ffe189', crumb: ['#a9a7a2', '#f3ecd0', '#6d4a3c'], parts: ['banana', 'hazelnut', 'choco'], face: true, words: ['коала', 'банан / нутелла'] },
  kinder:      { tile: 8,  view: 'a', color: '#ffcdb0', crumb: ['#7a4a35', '#fbf4e6', '#c79a86'], parts: ['balls', 'choco', 'drop'], deco: true, words: ['кіндер'] },
  pistachio:   { tile: 9,  view: 'b', color: '#d7e69c', crumb: ['#fb4b64', '#ffe59c', '#7f1228'], parts: ['pistachio', 'cherry'], deco: true, words: ['фісташка / вишня'] },
  mango:       { tile: 10, view: 'a', color: '#ffd479', crumb: ['#f2cd97', '#fffaf0', '#f0a53a'], parts: ['mango', 'coconut'], words: ['манго / кокос'] },
  irish:       { tile: 11, view: 'b', color: '#b6e4cf', crumb: ['#ee6f24', '#8a4c26', '#f4e4c6'], parts: ['caramel', 'bottle', 'drop'], deco: true, words: ['ірландський крем / карамель'] },
  parmesan:    { tile: 12, view: 'a', color: '#ffe0a3', crumb: ['#f5a48a', '#fcf3e0', '#e08a10'], parts: ['parmesan', 'apricot'], deco: true, words: ['пармезан / абрикос'] },
  snickers:    { tile: 13, view: 'b', color: '#ffc991', crumb: ['#7f4223', '#ecc28c', '#c98a4b'], parts: ['peanut', 'caramel', 'choco'], words: ['снікерс'] },
  dorblu:      { tile: 14, view: 'a', color: '#bccff2', crumb: ['#efe9d6', '#6f93a6', '#dfe6d0'], parts: ['bluecheese', 'pear'], deco: true, words: ['дор блю / груша'] },
  milk:        { tile: 15, view: 'b', color: '#f9d8c9', crumb: ['#c39680', '#f6ebcd', '#4a2a22'], parts: ['drop', 'curls'], deco: true, words: ['три молока'] }
};

/*
  Інгредієнти для нових смаків. Сайт шукає ці корені слів у назві або в колонці «Інгредієнти»,
  додає картинку й підказує кольори кришечки та начинки.
*/
window.SWEET_BEAR_PARTS = [
  { id: 'strawberry', roots: ['полуниц', 'клубнік'], shell: '#f4687f', filling: '#ffd9dc' },
  { id: 'raspberry', roots: ['малин'], shell: '#e8407c', filling: '#ffc4d6' },
  { id: 'cherry', roots: ['вишн', 'черешн'], shell: '#c92446', filling: '#f7b3bf' },
  { id: 'aril', roots: ['гранат'], shell: '#c2274a', filling: '#f7a6a2' },
  { id: 'currant', roots: ['смородин', 'чорниц', 'ожин', 'лохин'], shell: '#8a63b8', filling: '#d9c3ee' },
  { id: 'apple', roots: ['яблук'], shell: '#a4cf6b', filling: '#f1f3d2' },
  { id: 'pear', roots: ['груш'], shell: '#d5dc7a', filling: '#f8f3d6' },
  { id: 'apricot', roots: ['абрикос', 'персик', 'нектарин'], shell: '#f6a25f', filling: '#ffe3bd' },
  { id: 'mandarin', roots: ['мандарин', 'апельсин', 'цитрус'], shell: '#f59a40', filling: '#ffe6bf' },
  { id: 'segment', roots: ['мандарин', 'апельсин', 'цитрус'] },
  { id: 'mango', roots: ['манго', 'маракуй', 'ананас'], shell: '#ffc04d', filling: '#ffe9b0' },
  { id: 'banana', roots: ['банан'], shell: '#ffe07a', filling: '#fff3cc' },
  { id: 'coconut', roots: ['кокос'], shell: '#f4eee6', filling: '#fffdf8' },
  { id: 'pistachio', roots: ['фісташ'], shell: '#a9cf7c', filling: '#dfedbf' },
  { id: 'tea', roots: ['матч', 'чай', 'базилік', 'мят', "м'ят", 'м’ят'], shell: '#93bd6b', filling: '#e3eec8' },
  { id: 'vanilla', roots: ['ваніл', 'лаванд', 'жасмин', 'троянд'], shell: '#f3dfb6', filling: '#fff6df' },
  { id: 'hazelnut', roots: ['фундук', 'горіх', 'нутел', 'праліне'], shell: '#a9744a', filling: '#ecd2ae' },
  { id: 'peanut', roots: ['арахіс'], shell: '#d29a55', filling: '#f3dcae' },
  { id: 'caramel', roots: ['карамел', 'іриск', 'тофі'], shell: '#d98a3d', filling: '#f7d6a1' },
  { id: 'choco', roots: ['шоколад', 'какао', 'брауні'], shell: '#7a4a35', filling: '#c9a083' },
  { id: 'bottle', roots: ['лікер', 'крем-лікер', 'ром ', 'віскі', 'просекко', 'шампан'], shell: '#c98b52', filling: '#f4e4c6' },
  { id: 'parmesan', roots: ['пармезан', 'чеддер', 'чізкейк', 'маскарпоне'], shell: '#f3d58a', filling: '#fff3d0' },
  { id: 'bluecheese', roots: ['дор блю', 'дорблю', 'горгонзол', 'сир '], shell: '#efe9d6', filling: '#f7f2e0' },
  { id: 'drop', roots: ['молок', 'вершк', 'йогурт', 'пломбір'], shell: '#f6ead9', filling: '#fffaf0' },
  { id: 'gum', roots: ['гам', 'жуйк', 'зефір', 'маршмел'], shell: '#ff8fb4', filling: '#ffe3ec' },
  { id: 'balls', roots: ['кульк', 'драже', 'посипк'], shell: '#c79a86', filling: '#fbf4e6' },
  { id: 'curls', roots: ['стружк', 'тирамісу', 'кава', 'кавов', 'еспресо', 'лате'], shell: '#a87a5c', filling: '#f0dcc0' },
  { id: 'leaf', roots: ['листок', 'листя'] }
];

/* Кольори, які можна писати в таблиці звичайними словами */
window.SWEET_BEAR_COLORS = {
  'білий': '#f8f4ee', 'кремовий': '#f8ecd2', 'бежевий': '#ecd2ab', 'жовтий': '#ffd45e', 'лимонний': '#ffe96b',
  'оранжевий': '#f59a40', 'помаранчевий': '#f59a40', 'персиковий': '#ffbf96', 'кораловий': '#ff8573', 'червоний': '#e0344f',
  'малиновий': '#d92c69', 'рожевий': '#f58ab6', 'бузковий': '#c8a4e4', 'ліловий': '#c8a4e4', 'фіолетовий': '#8a63b8',
  'синій': '#5d7fd0', 'блакитний': '#a6d3ef', 'бірюзовий': '#66c4c6', 'м’ятний': '#aee3cf', "м'ятний": '#aee3cf',
  'зелений': '#94bd74', 'салатовий': '#b9dc72', 'фісташковий': '#b3d189', 'карамельний': '#d98a3d', 'коричневий': '#8a5a3f',
  'шоколадний': '#6d4330', 'сірий': '#b5b3af', 'чорний': '#3a3236'
};
