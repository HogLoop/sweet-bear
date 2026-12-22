/*
  Меню. Джерело — data/menu.js, опублікована Google Таблиця (CSV) або адреса сервера (JSON у тому ж форматі).
  На виході завжди список однакових записів:
  { id, name, color, crumb, parts, face, photos: [a, b], relief, layers: { top, mid, bot, deco } }
*/
(() => {
  'use strict';
  const SB = window.SB, LOOKS = window.SWEET_BEAR_LOOKS, PARTS = window.SWEET_BEAR_PARTS, COLORS = window.SWEET_BEAR_COLORS;

  const tidy = s => String(s ?? '').trim().toLowerCase().replace(/[’ʼ`]/g, "'").replace(/\s+/g, ' ').replace(/\s*\/\s*/g, ' / ');
  const byWord = {};
  for (const [id, l] of Object.entries(LOOKS)) for (const w of [id, ...l.words]) byWord[tidy(w)] = id;

  const color = v => {
    const s = tidy(v);
    if (/^#?[0-9a-f]{6}$/.test(s)) return '#' + s.replace('#', '');
    return COLORS[s] || COLORS[Object.keys(COLORS).find(k => s && tidy(k).startsWith(s.slice(0, -2)))] || '';
  };
  const partsOf = text => {
    const s = ' ' + tidy(text) + ' ';
    return PARTS.map(p => [p, Math.min(...p.roots.map(r => { const i = s.indexOf(r); return i < 0 ? 1e6 : i; }))]).filter(e => e[1] < 1e6).sort((a, b) => a[1] - b[1]).map(e => e[0]);
  };
  const tone = (hex, k) => {   /* світліший відтінок для тла */
    const [r, g, b] = SB.hex(hex).map(v => Math.round(SB.mix(v, 1, k) * 255));
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  };

  /* ---------- новий смак без фото: фарбуємо білу 3D-заготовку ---------- */
  const tinted = async (part, hex) => {
    const im = await SB.image(`img/layers/plain-${part}.webp`), c = SB.canvas(im.width, im.height), g = c.getContext('2d');
    g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = hex; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
    return c;
  };
  const painted = item => {
    let layers;
    item.paint = () => layers ||= (async () => {
      const [bot, mid, top] = await Promise.all([tinted('bot', item.shell), tinted('mid', item.filling), tinted('top', item.shell)]);
      const whole = SB.canvas(420, 420), g = whole.getContext('2d');
      /* той самий кадр, що й у фото: макарон на всю ширину, основа внизу */
      const cut = [92, 86, 456, 456];
      for (const l of [bot, mid, top]) g.drawImage(l, ...cut, 0, 0, 420, 420);
      const blob = await new Promise(r => whole.toBlob(r, 'image/webp', .92));
      return { bot, mid, top, whole, url: blob ? URL.createObjectURL(blob) : whole.toDataURL() };
    })();
  };

  const slug = (name, taken) => {
    const map = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ю: 'iu', я: 'ia' };
    let s = tidy(name).replace(/[а-яґєії]/g, c => map[c] || '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'smak';
    while (taken.has(s) || ['top', 'menu', 'telegram'].includes(s)) s += '-2';
    taken.add(s);
    return s;
  };

  const words = v => String(v ?? '').trim().replace(/\s*,\s*/g, ', ').toLowerCase();

  SB.readMenu = raw => {
    const taken = new Set(), items = [];
    for (const r of raw.items || []) {
      const name = String(r.name ?? '').trim().replace(/\s*\/\s*/g, '\u00a0/ ');
      if (!name || r.show === false) continue;
      const look = LOOKS[byWord[tidy(r.look)]] ? byWord[tidy(r.look)] : r.look || r.shell ? '' : byWord[tidy(name)] || '';
      if (look) {
        const l = LOOKS[look];
        items.push({
          id: slug(taken.has(look) ? name : look, taken), name, look, color: color(r.color) || l.color, crumb: l.crumb, parts: r.ingredients ? partsOf(r.ingredients).map(p => p.id) : l.parts, face: !!l.face, text: words(r.ingredients),
          photos: l.view === 'a' ? [`img/photo/${look}-a.webp`, `img/photo/${look}-b.webp`] : [`img/photo/${look}-b.webp`, `img/photo/${look}-a.webp`],
          relief: ['img/depth/photos.png', l.tile, 5, 4], order: l.deco ? ['bot', 'mid', 'top', 'deco'] : ['bot', 'mid', 'top']
        });
        continue;
      }
      const found = partsOf(r.ingredients || name), tinting = found.filter(p => p.shell);
      const shell = color(r.shell) || tinting[0]?.shell || '#f3b6cf', filling = color(r.filling) || (tinting[1] || tinting[0])?.filling || '#fbf1df';
      const it = { id: slug(name, taken), name, look: '', shell, filling, color: color(r.color) || tone(shell, .55), crumb: [shell, filling, tone(shell, .3)], parts: found.map(p => p.id).slice(0, 4), face: false, text: words(r.ingredients), relief: null, order: ['bot', 'mid', 'top'] };
      painted(it); items.push(it);
    }
    return { title: String(raw.title || 'Меню').trim(), items };
  };

  /* ---------- CSV з Google Таблиці ---------- */
  SB.readCsv = text => {
    const rows = []; let row = [], cell = '', q = false;
    text = text.replace(/^\ufeff/, '');
    const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += c; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
    const at = rows.findIndex(r => r.some(c => tidy(c).startsWith('назва')));
    if (at < 0) throw new Error('У таблиці немає колонки «Назва»');
    const head = rows[at].map(tidy), col = w => head.findIndex(h => h.startsWith(w));
    const k = { show: col('показ'), name: col('назва'), look: col('вигляд'), shell: col('колір криш'), filling: col('колір нач'), ingredients: col('інгр') };
    const get = (r, i) => i < 0 ? '' : (r[i] || '').trim();
    let title = '';
    const items = [];
    for (const r of rows.slice(at + 1)) {
      const name = get(r, k.name), show = tidy(get(r, k.show));
      if (!name) continue;
      if (show.startsWith('загол')) { title = name; continue; }
      items.push({ name, show: !/^(ні|нi|no|false|0|-)$/.test(show), look: get(r, k.look), shell: get(r, k.shell), filling: get(r, k.filling), ingredients: get(r, k.ingredients) });
    }
    return { title, items };
  };

  SB.loadMenu = async () => {
    const own = window.SWEET_BEAR_MENU, url = SB.config.menuUrl;
    if (url) try {
      const stop = AbortSignal.timeout ? { signal: AbortSignal.timeout(6000) } : {};
      const r = await fetch(url, stop);
      if (!r.ok) throw new Error(r.status);
      const text = await r.text(), data = /^\s*[{[]/.test(text) ? JSON.parse(text) : SB.readCsv(text);
      const menu = SB.readMenu(Array.isArray(data) ? { items: data } : data);
      if (menu.items.length) { if (!data.title) menu.title = own.title; return menu; }
    } catch (e) { console.warn('Меню за посиланням не відкрилося, показую меню з data/menu.js.', e); }
    return SB.readMenu(own);
  };

  SB.part = id => `img/ingredients/${id}.webp`;
})();
