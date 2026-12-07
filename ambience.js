/* Ambient life around Rosa's shift: a night street beyond the window, a
   passing car and pedestrian, lit apartment windows, and rising steam over
   hot food. Everything here is decorative motion; it stops under reduced
   ambient animation and never carries story information. */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) return;

  function softTexture(inner, outer) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d'), g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, inner); g.addColorStop(1, outer);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; return texture;
  }

  function skyTexture() {
    const canvas = document.createElement('canvas'); canvas.width = 8; canvas.height = 256;
    const ctx = canvas.getContext('2d'), g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#0c1a1f'); g.addColorStop(.55, '#1c3236'); g.addColorStop(.82, '#5a4a3a'); g.addColorStop(1, '#8a6a45');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 8, 256);
    const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; return texture;
  }

  class Ambience {
    constructor(host) {
      this.host = host; this.scene = host.scene; this.time = 0;
      this.steam = []; this.cityWindows = []; this.windowTimer = 2;
      this.steamTexture = softTexture('rgba(255,250,240,.9)', 'rgba(255,250,240,0)');
      this.buildStreet();
    }
    buildStreet() {
      const h = this.host, s = this.scene;
      const sky = new T.Mesh(new T.PlaneGeometry(26, 14), new T.MeshBasicMaterial({ map: skyTexture(), fog: false }));
      sky.position.set(-16.5, 5, -1.9); sky.rotation.y = Math.PI / 2; s.add(sky);
      const moon = new T.Mesh(new T.CircleGeometry(.32, 24), new T.MeshBasicMaterial({ color: '#f3e6c4', fog: false }));
      moon.position.set(-16.3, 7.4, -.2); moon.rotation.y = Math.PI / 2; s.add(moon);
      // Apartment blocks with windows that occasionally switch on and off.
      for (let i = 0; i < 5; i++) {
        const x = -12.1 - (i % 2) * 1.9, z = -6 + i * 2.3, height = 5 + i % 3;
        h.box(2.2, height, 1.7, x, height / 2 - .1, z, i % 2 ? '#34434e' : '#293a44');
        for (let floor = 0; floor < height - 1; floor++) for (const dz of [-.4, .4]) {
          const lit = (floor * 7 + i * 3 + (dz > 0 ? 1 : 0)) % 3 !== 0;
          const material = new T.MeshBasicMaterial({ color: lit ? '#d9b46e' : '#3c4f5b' });
          const pane = h.box(.03, .5, .42, x + 1.12, .95 + floor * .95, z + dz, material);
          pane.castShadow = false; this.cityWindows.push({ material, lit });
        }
      }
      h.box(8, .12, 13, -11.4, -.12, -1.7, '#333f47');
      // Sidewalk, curb, road markings, and a street lamp with a warm pool.
      h.box(1.7, .1, 13, -8.2, -.03, -1.7, '#4b5452');
      h.box(.12, .14, 13, -9.05, -.01, -1.7, '#6d7570');
      for (let z = -7.5; z < 4.5; z += 1.6) h.box(.07, .01, .7, -10.08, -.05, z, '#b9a776');
      const lampX = -8.7, lampZ = -3.6;
      h.cylinder(.045, 3.2, lampX, 1.6, lampZ, '#1e2b2a');
      h.box(.5, .05, .05, lampX + .22, 3.2, lampZ, '#1e2b2a');
      const bulb = new T.Mesh(new T.SphereGeometry(.09, 10, 8), new T.MeshBasicMaterial({ color: '#ffe0a0' }));
      bulb.position.set(lampX + .45, 3.12, lampZ); s.add(bulb);
      const pool = new T.Mesh(new T.CircleGeometry(1.6, 32), new T.MeshBasicMaterial({ map: softTexture('rgba(243,201,122,.5)', 'rgba(243,201,122,0)'), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(lampX + .3, .03, lampZ); s.add(pool);
      // A car that passes now and then, headlights first.
      this.car = new T.Group();
      h.box(1.7, .42, .78, 0, .42, 0, '#6b3a2e', this.car);
      h.box(.95, .34, .72, -.1, .8, 0, '#5a3127', this.car);
      h.box(.9, .26, .74, -.1, .8, 0, new T.MeshStandardMaterial({ color: '#2b3c44', roughness: .2, metalness: .4 }), this.car);
      for (const dx of [-.55, .55]) for (const dz of [-.4, .4]) { const wheel = h.cylinder(.17, .12, dx, .17, dz, '#151a1a', this.car, 12); wheel.rotation.x = Math.PI / 2; }
      for (const dz of [-.26, .26]) {
        h.box(.03, .09, .14, .86, .5, dz, new T.MeshBasicMaterial({ color: '#fff1c4' }), this.car);
        h.box(.03, .08, .12, -.86, .52, dz, new T.MeshBasicMaterial({ color: '#c5402e' }), this.car);
      }
      const beam = new T.Mesh(new T.PlaneGeometry(2.6, 1.1), new T.MeshBasicMaterial({ map: softTexture('rgba(255,236,190,.35)', 'rgba(255,236,190,0)'), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      beam.rotation.x = -Math.PI / 2; beam.position.set(2.1, .02, 0); this.car.add(beam);
      this.car.rotation.y = Math.PI / 2; s.add(this.car);
      this.carState = { z: -14, dir: 1, wait: 1.5 };
      // A pedestrian walking home past the window.
      this.walker = window.RestaurantCast.create(h.castKit(), 'guest2', { override: { shirt: '#3e4a52', pants: '#2c3134', hairStyle: 'part', sleeves: 'long' } });
      this.walker.scale.setScalar(.96); s.add(this.walker);
      this.walkerState = { z: 5, dir: -1, phase: 0 };
      this.layoutMovers(true);
    }
    steamOver(parent, x, y, z, options = {}) {
      const count = options.count || 3, sprites = [];
      for (let i = 0; i < count; i++) {
        const sprite = new T.Sprite(new T.SpriteMaterial({ map: this.steamTexture, color: '#f6f1e6', transparent: true, depthWrite: false, opacity: 0 }));
        sprite.position.set(x, y, z); parent.add(sprite); sprites.push(sprite);
      }
      this.steam.push({ sprites, x, y, z, height: options.height || .32, size: options.size || .11, speed: options.speed || .32 });
    }
    layoutMovers(still) {
      this.car.visible = !still;
      this.car.position.set(this.carState.dir > 0 ? -9.62 : -10.52, 0, this.carState.z);
      this.car.rotation.y = this.carState.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      this.walker.visible = !still;
      this.walker.position.set(-8.3, 0, this.walkerState.z);
      this.walker.rotation.y = this.walkerState.dir > 0 ? 0 : Math.PI;
    }
    update(dt, reduced) {
      this.time += dt;
      for (const emitter of this.steam) emitter.sprites.forEach((sprite, i) => {
        sprite.visible = !reduced;
        if (reduced) return;
        const p = (this.time * emitter.speed + i / emitter.sprites.length) % 1;
        sprite.position.set(emitter.x + Math.sin(this.time * 1.3 + i * 2.1) * .035 * p, emitter.y + p * emitter.height, emitter.z + Math.cos(this.time * 1.1 + i) * .02 * p);
        sprite.scale.setScalar(emitter.size * (.55 + p * 1.5));
        sprite.material.opacity = Math.sin(p * Math.PI) * .3;
      });
      if (reduced) { this.layoutMovers(true); return; }
      const car = this.carState;
      if (car.wait > 0) { car.wait -= dt; this.car.visible = false; }
      else {
        car.z += car.dir * dt * 3.4;
        if (Math.abs(car.z) > 14) { car.dir *= -1; car.z = car.dir * -14; car.wait = 4 + Math.random() * 7; }
        this.layoutMovers(false);
      }
      const walker = this.walkerState;
      walker.z += walker.dir * dt * 1.15; walker.phase += dt * 6.4;
      if (Math.abs(walker.z) > 9) { walker.dir *= -1; walker.z = walker.dir * -9; }
      this.walker.visible = true;
      this.walker.position.set(-8.3, 0, walker.z); this.walker.rotation.y = walker.dir > 0 ? 0 : Math.PI;
      window.RestaurantCast.animate(this.walker, dt, this.time, { walk: 1, phase: walker.phase, lookYaw: 0, lookPitch: -.05 });
      if ((this.windowTimer -= dt) <= 0) {
        const pane = this.cityWindows[Math.floor(Math.random() * this.cityWindows.length)];
        pane.lit = !pane.lit; pane.material.color.set(pane.lit ? '#d9b46e' : '#3c4f5b');
        this.windowTimer = 3 + Math.random() * 6;
      }
    }
  }
  window.RestaurantAmbience = Ambience;
})();
