/*
  Рідке скло. У Chrome та Edge край елемента справді заломлює те, що під ним: для кожного розміру
  малюється карта заломлення опуклої лінзи й застосовується через backdrop-filter.
  В інших браузерах лишається розмиття з відблисками з CSS.
*/
(() => {
  'use strict';
  const SB = window.SB;
  const lens = !!navigator.userAgentData?.brands?.some(b => /Chromium/i.test(b.brand)) && CSS.supports('backdrop-filter', 'url(#a)');
  document.documentElement.classList.toggle('lens', lens);

  /* профіль заломлення від краю (0) до плаского скла (1) за законом Снелліуса */
  const LUT = (() => {
    const f = t => Math.pow(1 - Math.pow(1 - t, 4), .25), out = [];
    for (let i = 0; i <= 64; i++) {
      const t = SB.clamp(i / 64, .004, .996), k = (f(t + .003) - f(t - .003)) / .006, a = Math.atan(k), b = Math.asin(Math.sin(a) / 1.5);
      out.push(Math.tan(a - b) * (f(t) * .8 + .35));
    }
    const top = Math.max(...out);
    return out.map(v => v / top);
  })();

  const NS = 'http://www.w3.org/2000/svg', made = new Map();
  let defs;
  const filter = (w, h, r) => {
    const key = `lg-${w}-${h}-${r}`;
    if (made.has(key)) return key;
    if (!defs) {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:absolute;pointer-events:none';
      defs = svg.appendChild(document.createElementNS(NS, 'defs')); document.body.append(svg);
    }
    const k = Math.min(1, 520 / Math.max(w, h)), W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k));
    const c = SB.canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const bezel = Math.min(r, h / 2, w / 2, 30), R = Math.min(r, h / 2, w / 2);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = (i + .5) / k - w / 2, y = (j + .5) / k - h / 2, qx = Math.abs(x) - (w / 2 - R), qy = Math.abs(y) - (h / 2 - R);
      let nx, ny, dist;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = qx / l; ny = qy / l; dist = R - l; }
      else if (qx > qy) { nx = 1; ny = 0; dist = R - qx; }
      else { nx = 0; ny = 1; dist = R - qy; }
      const m = dist < bezel ? LUT[Math.round(SB.clamp(dist / bezel) * 64)] : 0, o = (j * W + i) * 4;
      d[o] = 128 - Math.sign(x) * nx * m * 127; d[o + 1] = 128 - Math.sign(y) * ny * m * 127; d[o + 2] = 128; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const f = document.createElementNS(NS, 'filter'), S = Math.round(bezel * 1.5);
    f.id = key;
    for (const [a, v] of Object.entries({ x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(a, v);
    /* три канали заломлюються трохи по-різному — тонка райдуга на краю */
    const part = (s, n, row) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" values="${row} 0 0 0 1 0" result="c${n}"/>`;
    f.innerHTML = `<feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>`
      + part(S * 1.12, 1, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0') + part(S, 2, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0') + part(S * .88, 3, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0')
      + '<feBlend in="c1" in2="c2" mode="screen" result="e"/><feBlend in="e" in2="c3" mode="screen"/>';
    defs.append(f); made.set(key, f);
    if (made.size > 48) { const [old, node] = made.entries().next().value; node.remove(); made.delete(old); }
    return key;
  };

  const fit = el => {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (w < 8 || h < 8) return;
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h / 2, w / 2);
    el.style.setProperty('--lens', `url(#${filter(w, h, Math.round(r))})`);
  };
  const ro = lens ? new ResizeObserver(list => list.forEach(e => fit(e.target))) : null;
  SB.glass = root => { if (lens) for (const el of root.matches?.('.glass') ? [root] : SB.$$('.glass', root)) ro.observe(el); };
})();
