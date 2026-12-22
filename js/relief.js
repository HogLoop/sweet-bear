/*
  Об'ємна сцена з плоских картинок.
  Кожна картинка натягнута на сітку, а карта глибини висуває її точки вперед, тому фото можна
  повертати, як справжній предмет: змінюється перспектива, світло й блиски.
  Якщо WebGL недоступний, та сама сцена складається зі звичайних <img>.
*/
(() => {
  'use strict';
  const SB = window.SB, GRID = 88;

  const HEAD = '#version 300 es\nprecision highp float;\n';
  const MESH_V = HEAD + `
    in vec2 p; out vec2 v;
    uniform sampler2D uDepth; uniform vec4 uTile; uniform vec2 uView;
    uniform vec3 uAt, uBox, uPivot, uShift; uniform mat3 uTurn; uniform vec2 uSlot;
    void main(){
      v = p;
      float d = textureLod(uDepth, uTile.xy + p*uTile.zw, 0.).r;
      vec3 q = vec3((p.x-uPivot.x)*uBox.x, (uPivot.y-p.y)*uBox.y, (d-uPivot.z)*uBox.z) + uShift;
      q = uTurn*q;
      float w = uAt.z > 0. ? 1./(1.-q.z/uAt.z) : 1.;
      vec2 c = (uAt.xy + vec2(q.x,-q.y)*w)/uView*2.-1.;
      gl_Position = vec4(c.x, -c.y, uSlot.x - uSlot.y*clamp(q.z/max(uBox.x,uBox.y),-1.,1.), 1.);
    }`;
  const MESH_F = HEAD + `
    in vec2 v; out vec4 o;
    uniform sampler2D uTex, uDepth; uniform vec4 uTile, uEyes; uniform vec3 uBox, uTint; uniform mat3 uTurn;
    uniform vec4 uLook;   /* прозорість, розмиття, сила світла, блиск */
    uniform vec3 uBlink;  /* повіки 0..1, радіуси ока */
    float D(vec2 p){ vec2 e = uTile.zw*.012; return textureLod(uDepth, clamp(uTile.xy+p*uTile.zw, uTile.xy+e, uTile.xy+uTile.zw-e), 0.).r; }
    vec4 T(vec2 p){ return texture(uTex, p, uLook.y); }
    void main(){
      vec4 c = T(v);
      if (uBlink.x > .001) for (int i=0;i<2;i++){
        vec2 e = i==0 ? uEyes.xy : uEyes.zw, r = uBlink.yz, q = (v-e)/r;
        float edge = 1.-smoothstep(.78,1.14,length(q)), lid = -1.15 + 2.3*uBlink.x;
        float cover = edge*(1.-smoothstep(lid-.10,lid+.10,q.y));
        /* повіка з того самого хутра, що довкола ока: зверху, знизу та з боків */
        vec4 fur = mix(mix(T(vec2(v.x, e.y-r.y*1.45)), T(vec2(v.x, e.y+r.y*1.45)), clamp(q.y*.5+.5,0.,1.)), mix(T(vec2(e.x-r.x*1.5, v.y)), T(vec2(e.x+r.x*1.5, v.y)), clamp(q.x*.5+.5,0.,1.)), .5);
        fur.rgb *= 1. - .06*smoothstep(-.6, .6, q.y)*edge;
        float line = edge*smoothstep(.22,.0,abs(q.y-lid))*step(.12,uBlink.x);
        c = mix(c, fur, cover); c.rgb = mix(c.rgb, vec3(.05,.10,.13), line*.75);
      }
      if (c.a < .02) discard;
      const float h = 1.6/128.;
      float gx = (D(v+vec2(h,0))-D(v-vec2(h,0)))*uBox.z/(2.*h*uBox.x);
      float gy = (D(v+vec2(0,h))-D(v-vec2(0,h)))*uBox.z/(2.*h*uBox.y);
      vec3 n = normalize(vec3(-gx, gy, 1.)), m = uTurn*n;
      const vec3 L = vec3(-.41,.62,.67), H = vec3(-.225,.34,.913);
      float lit = dot(m,L)-dot(n,L);
      float s0 = pow(max(dot(n,H),0.),34.), s1 = pow(max(dot(m,H),0.),34.);
      c.rgb = c.rgb*uTint*(1.+lit*uLook.z) + c.a*uLook.w*max(s1-s0*.75,0.);
      o = min(c, vec4(c.a))*uLook.x;
    }`;
  const FLAT_V = HEAD + `
    in vec2 p; out vec2 v; uniform vec2 uView; uniform vec4 uRect; uniform vec2 uRot; uniform float uZ;
    void main(){ v=p; vec2 q=(p-.5)*uRect.zw; q=vec2(q.x*uRot.x-q.y*uRot.y, q.x*uRot.y+q.y*uRot.x);
      vec2 c=(uRect.xy+q)/uView*2.-1.; gl_Position=vec4(c.x,-c.y,uZ,1.); }`;
  const FLAT_F = HEAD + `
    in vec2 v; out vec4 o; uniform sampler2D uTex; uniform vec4 uColor; uniform float uMode;
    void main(){ float a = uMode>.5 ? pow(max(0.,1.-length(v-.5)*2.),1.6) : texture(uTex,v).r; o = vec4(uColor.rgb,1.)*uColor.a*a; if(o.a<.002) discard; }`;
  const DOT_V = HEAD + `
    in vec4 a; in vec4 b; out vec4 c; uniform vec2 uView; uniform float uZ, uDpr;
    void main(){ c=b; vec2 q=a.xy/uView*2.-1.; gl_Position=vec4(q.x,-q.y,uZ,1.); gl_PointSize=max(1.,a.z*uDpr); }`;
  const DOT_F = HEAD + `
    in vec4 c; out vec4 o;
    void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard;
      float l=.72+.42*dot(vec3(q.x,-q.y,sqrt(1.-r)),vec3(-.41,.62,.67)); float a=c.a*smoothstep(1.,.72,r); o=vec4(c.rgb*l,1.)*a; }`;

  /* ---------- глибина й тінь для картинок без готової карти ---------- */
  const alphaOf = (img, n, pad = 0) => {
    const c = SB.canvas(n, n), g = c.getContext('2d', { willReadFrequently: true });
    const k = Math.min((n - pad * 2) / img.width, (n - pad * 2) / img.height), w = img.width * k, h = img.height * k;
    g.drawImage(img, (n - w) / 2, (n - h) / 2, w, h);
    const d = g.getImageData(0, 0, n, n).data, a = new Float32Array(n * n);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
    return a;
  };
  const blur = (a, n, r, times = 2) => {
    const t = new Float32Array(a.length), w = r * 2 + 1;
    for (let k = 0; k < times; k++) for (let pass = 0; pass < 2; pass++) {
      const [src, dst] = pass ? [t, a] : [a, t], step = pass ? n : 1, line = pass ? 1 : n;
      for (let l = 0; l < n; l++) {
        const at = i => src[l * line + SB.clamp(i, 0, n - 1) * step];
        let s = 0;
        for (let i = -r; i <= r; i++) s += at(i);
        for (let i = 0; i < n; i++) { dst[l * line + i * step] = s / w; s += at(i + r + 1) - at(i - r); }
      }
    }
    return a;
  };
  const bytes = a => Uint8Array.from(a, v => SB.clamp(v) * 255);
  /* карти глибини 16-бітні: старший байт у червоному каналі, молодший у зеленому */
  const heights = img => {
    const c = SB.canvas(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data, f = new Float32Array(c.width * c.height);
    for (let i = 0; i < f.length; i++) f[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 65535;
    return { f, w: c.width, h: c.height };
  };
  const inflate = (img, n = 96) => {
    const a = alphaOf(img, n), d = new Float32Array(n * n), from = new Int32Array(n * n);
    for (let i = 0; i < d.length; i++) { d[i] = a[i] > .5 ? 1e4 : 0; from[i] = i; }
    const near = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c; };
    for (let y = 1; y < n; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; if (d[i]) { near(i, i - 1, 1); near(i, i - n, 1); near(i, i - n - 1, 1.41); near(i, i - n + 1, 1.41); } }
    for (let y = n - 2; y > 0; y--) for (let x = n - 2; x > 0; x--) { const i = y * n + x; if (d[i]) { near(i, i + 1, 1); near(i, i + n, 1); near(i, i + n + 1, 1.41); near(i, i + n - 1, 1.41); } }
    let top = 1;
    for (const v of d) if (v < 1e3) top = Math.max(top, v);
    const R = Math.min(top, n * .24);
    for (let i = 0; i < d.length; i++) { const q = 1 - Math.min(1, d[i] / R); d[i] = Math.sqrt(1 - q * q); }
    return { f: blur(d, n, 2), w: n, h: n };
  };
  const shade = (img, n = 72) => ({ data: bytes(blur(alphaOf(img, n, 14), n, 4, 3)), n, pad: n / (n - 28) });

  const turn = (rx, ry, rz, m) => {
    const a = Math.sin(rx), A = Math.cos(rx), b = Math.sin(ry), B = Math.cos(ry), c = Math.sin(-rz), C = Math.cos(rz);
    /* Rz·Rx·Ry, по стовпцях */
    m[0] = C * B - c * a * b; m[1] = c * B + C * a * b; m[2] = -A * b;
    m[3] = -c * A; m[4] = C * A; m[5] = a;
    m[6] = C * b + c * a * B; m[7] = c * b - C * a * B; m[8] = A * B;
    return m;
  };

  let uid = 0;
  const keyOf = src => typeof src === 'string' ? src : (src.reliefId ||= 'canvas-' + ++uid);

  const look = o => Object.assign({
    x: 0, y: 0, w: 100, h: 0, relief: .5, px: .5, py: .5, pz: .5, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1,
    dx: 0, dy: 0, dz: 0, persp: 1, alpha: 1, blur: 0, light: .75, gloss: .16, tint: [1, 1, 1], blink: 0, eyes: null, show: true
  }, o);

  /* ---------- WebGL ---------- */
  class Relief {
    constructor(host) {
      const c = this.el = document.createElement('canvas');
      const gl = this.gl = c.getContext('webgl2', {
        alpha: true, premultipliedAlpha: true, antialias: (devicePixelRatio || 1) < 1.5, depth: true, stencil: false,
        failIfMajorPerformanceCaveat: !window.SB_ANY_GPU, powerPreference: 'high-performance'
      });
      if (!gl) throw new Error('webgl2');
      host.append(c);
      this.flat = false; this.tex = new Map(); this.m = new Float32Array(9);
      this.mesh = this.program(MESH_V, MESH_F); this.quad = this.program(FLAT_V, FLAT_F); this.dots = this.program(DOT_V, DOT_F);

      const pts = [], idx = [], n = GRID + 1;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) pts.push(x / GRID, y / GRID);
      for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) { const i = y * n + x; idx.push(i, i + 1, i + n, i + 1, i + n + 1, i + n); }
      this.count = idx.length;
      this.grid = gl.createVertexArray(); gl.bindVertexArray(this.grid);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      this.card = gl.createVertexArray(); gl.bindVertexArray(this.card);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.pts = gl.createVertexArray(); gl.bindVertexArray(this.pts);
      this.stream = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.stream);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.onlost?.(); });
    }
    program(v, f) {
      const gl = this.gl, p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o));
        gl.attachShader(p, o);
      }
      ['p', 'b'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.bindAttribLocation(p, 0, 'a');
      gl.linkProgram(p);
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); }
      return { p, u };
    }
    texture(img, map) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !map);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (img.f) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, img.w, img.h, 0, gl.RED, gl.FLOAT, img.f);
      else if (img.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, img.n, img.n, 0, gl.RED, gl.UNSIGNED_BYTE, img.data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
      for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE);
      if (map) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      else {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      }
      return t;
    }
    cached(key, make) { if (!this.tex.has(key)) this.tex.set(key, make().catch(e => { this.tex.delete(key); throw e; })); return this.tex.get(key); }
    /* src — адреса або <canvas>; depth — [адреса карти, номер, колонок, рядків]; без depth форма «надувається» за силуетом */
    async add(src, o = {}) {
      const s = look(o), img = await SB.image(src);
      s.ratio = img.height / img.width;
      const key = keyOf(src);
      s.tex = await this.cached(key, async () => this.texture(img));
      if (o.depth) {
        const [url, i, cols, rows] = o.depth;
        s.depth = await this.cached(url, async () => this.texture(heights(await SB.image(url)), true));
        s.tile = [(i % cols) / cols, Math.floor(i / cols) / rows, 1 / cols, 1 / rows];
      } else { s.depth = await this.cached('z:' + key, async () => this.texture(inflate(img), true)); s.tile = [0, 0, 1, 1]; }
      if (o.cast) { const q = shade(img); s.pad = q.pad; s.cast = await this.cached('s:' + key, async () => this.texture(q, true)); }
      s.ready = true;
      return s;
    }
    copy(s) { return { ...s }; }
    async free(src) {
      for (const k of ['', 'z:', 's:']) { const t = this.tex.get(k + keyOf(src)); if (t) { this.tex.delete(k + keyOf(src)); this.gl.deleteTexture(await t); } }
    }
    size(w, h, dpr) {
      const W = Math.round(w * dpr), H = Math.round(h * dpr);
      this.w = w; this.h = h; this.dpr = dpr;
      if (this.el.width !== W || this.el.height !== H) { this.el.width = W; this.el.height = H; }
    }
    begin() {
      const gl = this.gl;
      this.slot = 0; this.now = null;
      gl.viewport(0, 0, this.el.width, this.el.height); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }
    use(k) {
      if (this.now === k) return k.u;
      this.gl.useProgram(k.p); this.gl.uniform2f(k.u.uView, this.w, this.h); this.now = k;
      return k.u;
    }
    z() { return .98 - 1.94 * (this.slot++ / 96); }
    bind(unit, t) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
    draw(s) {
      if (!s?.ready || !s.show || s.alpha < .004 || s.w < 1) return;
      const gl = this.gl, u = this.use(this.mesh), h = s.h || s.w * s.ratio, w = s.w * s.sx, hh = h * s.sy, z = this.z();
      gl.bindVertexArray(this.grid);
      this.bind(0, s.tex); this.bind(1, s.depth);
      gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uDepth, 1); gl.uniform4fv(u.uTile, s.tile);
      gl.uniform3f(u.uAt, s.x + (s.px - .5) * s.w, s.y + (s.py - .5) * h, s.persp > .01 ? Math.max(s.w, h) * 3.6 / s.persp : 0);
      gl.uniform3f(u.uBox, w, hh, s.w * s.relief);
      gl.uniform3f(u.uPivot, s.px, s.py, s.pz); gl.uniform3f(u.uShift, s.dx * s.w, s.dy * s.w, s.dz * s.w);
      gl.uniformMatrix3fv(u.uTurn, false, turn(s.rx, s.ry, s.rz, this.m));
      gl.uniform2f(u.uSlot, z, .0095);
      gl.uniform3fv(u.uTint, s.tint); gl.uniform4f(u.uLook, s.alpha, s.blur, s.light, s.gloss);
      gl.uniform3f(u.uBlink, s.eyes ? s.blink : 0, .036, .0225); gl.uniform4fv(u.uEyes, s.eyes || [0, 0, 0, 0]);
      gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    }
    /* м'яка тінь: силует картинки або просто пляма, якщо картинки немає */
    shadow(s, x, y, w, h, color, alpha, rz = 0) {
      if (alpha < .004) return;
      const gl = this.gl, u = this.use(this.quad);
      gl.bindVertexArray(this.card); gl.depthMask(false);
      if (s?.cast) { this.bind(0, s.cast); w *= s.pad; h *= s.pad; }
      gl.uniform1i(u.uTex, 0); gl.uniform1f(u.uMode, s?.cast ? 0 : 1);
      gl.uniform4f(u.uRect, x, y, w, h); gl.uniform2f(u.uRot, Math.cos(rz), Math.sin(rz)); gl.uniform1f(u.uZ, this.z());
      gl.uniform4f(u.uColor, color[0], color[1], color[2], alpha);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);
    }
    /* крихти: [x, y, розмір, 0, r, g, b, прозорість] поспіль */
    crumbs(data, n) {
      if (!n) return;
      const gl = this.gl, u = this.use(this.dots);
      gl.bindVertexArray(this.pts); gl.bindBuffer(gl.ARRAY_BUFFER, this.stream); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 8), gl.DYNAMIC_DRAW);
      gl.uniform1f(u.uZ, this.z()); gl.uniform1f(u.uDpr, this.dpr); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, n); gl.depthMask(true);
    }
    end() { }
  }

  /* ---------- запасний варіант на <img> ---------- */
  class Plain {
    constructor(host) { this.el = document.createElement('div'); this.el.className = 'plain'; host.append(this.el); this.flat = true; this.all = []; }
    async add(src, o = {}) {
      const s = look(o), img = await SB.image(src), el = s.el = document.createElement(img instanceof HTMLCanvasElement ? 'canvas' : 'img');
      if (img instanceof HTMLCanvasElement) { el.width = img.width; el.height = img.height; el.getContext('2d').drawImage(img, 0, 0); } else { el.src = img.src; el.alt = ''; }
      s.ratio = img.height / img.width; s.ready = true; el.style.visibility = 'hidden';
      this.el.append(el); this.all.push(s);
      return s;
    }
    copy(s) { const el = s.el.cloneNode(); if (el.getContext) el.getContext('2d').drawImage(s.el, 0, 0); el.style.visibility = 'hidden'; this.el.append(el); const c = { ...s, el }; this.all.push(c); return c; }
    free() { }
    size(w, h) { this.w = w; this.h = h; }
    begin() { this.seen = new Set(); this.order = 0; }
    draw(s) {
      if (!s?.ready || !s.show || s.alpha < .004) return;
      const h = s.h || s.w * s.ratio, a = 180 / Math.PI, st = s.el.style;
      this.seen.add(s);
      st.visibility = 'visible'; st.width = s.w + 'px'; st.height = h + 'px'; st.zIndex = this.order++; st.opacity = s.alpha;
      st.transformOrigin = `${s.px * 100}% ${s.py * 100}%`;
      st.transform = `translate(${s.x - s.w / 2 + s.dx * s.w}px,${s.y - h / 2 - s.dy * s.w}px) rotate(${s.rz * a}deg) perspective(${s.w * 4}px) rotateX(${-s.rx * a * .6}deg) rotateY(${s.ry * a * .6}deg) scale(${s.sx},${s.sy})`;
    }
    shadow() { }
    crumbs() { }
    end() { for (const s of this.all) if (!this.seen.has(s)) s.el.style.visibility = 'hidden'; }
  }

  SB.turn = turn;
  SB.stage = host => {
    try { return new Relief(host); } catch (e) { host.replaceChildren(); return new Plain(host); }
  };
})();
