/* Ведмедик. Голова й тіло — дві об'ємні картинки, тому він стежить за вказівником, кліпає та пружинить. */
(() => {
  'use strict';
  const SB = window.SB, MAPS = 'img/depth/photos.png';
  /* шия на картинці: навколо цієї точки повертається голова */
  const NECK = [.4955, .3925], FEET = .93;

  SB.Bear = class {
    constructor() {
      this.wrap = document.createElement('div'); this.wrap.className = 'stage';
      this.aim = { x: 0, y: 0 }; this.look = { x: 0, y: 0 };
      this.squash = new SB.Spring(1, 230, 9); this.tilt = new SB.Spring(0, 80, 8);
      this.next = 0; this.blinkAt = 2.4; this.lid = 9;
      this.loop = SB.loop((dt, t) => this.run(dt, t));
    }
    async load() {
      this.stage = SB.stage(this.wrap);
      [this.body, this.head] = await Promise.all([
        this.stage.add('img/photo/bear-body.webp', { depth: [MAPS, 17, 5, 4], relief: .52, py: FEET, light: .5, gloss: .08 }),
        this.stage.add('img/photo/bear-head.webp', { depth: [MAPS, 16, 5, 4], relief: .66, px: NECK[0], py: NECK[1], pz: .40, light: .55, gloss: .12, eyes: [.3851, .2533, .5866, .2579] })
      ]);
    }
    place(host, tint) {
      if (this.host === host) return;
      this.host = host; host.prepend(this.wrap); this.body.tint = this.head.tint = tint; this.fit();
    }
    fit() {
      if (!this.host || !this.stage) return;
      this.W = this.host.offsetWidth; this.H = this.host.offsetHeight;
      this.stage.size(this.wrap.offsetWidth, this.wrap.offsetHeight, Math.min(devicePixelRatio || 1, 2));
      this.box = this.host.getBoundingClientRect();
    }
    hop(power = 1) { this.squash.s = -2.7 * power; this.tilt.s = SB.pick([-1, 1]) * 1.5 * power; this.lid = 0; }
    run(dt, t) {
      const { W, H, head, body } = this, p = SB.pointer, box = this.host.getBoundingClientRect();
      if (SB.calm.matches) this.aim = { x: 0, y: 0 };
      else if (!p.on && performance.now() - p.at > 2200) {
        if (t > this.next) { this.next = t + SB.rand(1.5, 3.4); this.aim = { x: SB.rand(-.85, .85), y: SB.rand(-.5, .45) }; }
      } else this.aim = {
        x: SB.clamp((p.x - box.left - W * .5) / (innerWidth * .40), -1, 1),
        y: SB.clamp((p.y - box.top - H * .29) / (innerHeight * .5), -1, 1)
      };
      this.look.x = SB.follow(this.look.x, this.aim.x, 5, dt); this.look.y = SB.follow(this.look.y, this.aim.y, 5, dt);
      if (t > this.blinkAt) { this.blinkAt = t + (Math.random() < .18 ? .32 : SB.rand(2.2, 5.6)); this.lid = 0; }
      this.lid += dt;
      const s = this.squash.step(dt) + (SB.calm.matches ? 0 : Math.sin(t * 1.7) * .005), k = 1 / Math.sqrt(Math.max(.5, s));
      const ox = W * .36, oy = H * .20, floor = oy + H * FEET;
      Object.assign(body, { x: ox + W / 2, y: oy + H / 2, w: W, sx: k, sy: s, rx: this.look.y * .03, ry: this.look.x * .11 });
      Object.assign(head, {
        x: ox + W / 2 + this.look.x * W * .012, y: floor + (NECK[1] - FEET) * H * s - (NECK[1] - .5) * H, w: W, sx: SB.mix(1, k, .6), sy: SB.mix(1, s, .5),
        rx: this.look.y * .27, ry: this.look.x * .52, rz: this.tilt.step(dt) + this.look.x * .045, blink: this.lid < .24 ? Math.sin(Math.PI * this.lid / .24) : 0
      });
      this.stage.begin();
      this.stage.shadow(null, ox + W * .5, oy + H * .955, W * 1.42, H * .15, [.18, .04, .18], .55);
      this.stage.draw(body); this.stage.draw(head);
      this.stage.end();
    }
  };
})();
