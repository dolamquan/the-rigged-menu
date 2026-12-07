/* Original pixel characters and restaurant scenery, drawn locally with Canvas.
   The simulation's earnings remain in model.js; this file handles the world. */
(function () {
  'use strict';
  const W = 960, H = 576;
  const palette = { ink: '#203d34', wall: '#31594f', trim: '#19382f', floor: '#d4b789', grout: '#b99a70', light: '#ffe4a1', wood: '#875034', edge: '#613e2d', cream: '#f4e5c3', orange: '#ce6b41' };
  const goals = {
    mirror: { x: 458, y: 184, name: 'the mirror', label: 'GET READY' },
    kitchen: { x: 350, y: 190, name: 'the kitchen pass', label: 'PICK UP ORDER' },
    window: { x: 307, y: 342, name: 'the window table', label: 'SERVE TABLE' },
    booth: { x: 610, y: 320, name: 'the corner booth', label: 'SERVE TABLE' },
    regular: { x: 610, y: 466, name: 'the regular', label: 'SERVE TABLE' },
    board: { x: 855, y: 188, name: 'the policy board', label: 'POLICY BOARD' },
    maya: { x: 310, y: 417, name: 'Maya', label: 'TALK TO MAYA' },
    bench: { x: 145, y: 467, name: 'the staff bench', label: 'TAKE A BREAK' },
    rosa: { x: 492, y: 496, name: 'Rosa', label: 'HEAR THE STAFF' },
    roster: { x: 615, y: 184, name: 'the staffing roster', label: 'CHECK COVER' },
    phone: { x: 550, y: 184, name: 'the owner’s phone', label: 'ASK FOR RESOURCES' }
  };
  const obstacles = [
    { x: 128, y: 242, w: 162, h: 75 },
    { x: 657, y: 234, w: 158, h: 78 },
    { x: 657, y: 414, w: 158, h: 78 },
    { x: 38, y: 350, w: 53, h: 64 },
    { x: 864, y: 438, w: 60, h: 66 },
    { x: 100, y: 494, w: 140, h: 32 }
  ];
  const people = {
    rosa: { skin: '#d7a075', shade: '#b87954', hair: '#442d2c', shirt: '#f3dfbd', apron: '#42685b', pants: '#283d3e', shoes: '#252c30', role: 'Rosa' },
    manager: { skin: '#a96e49', shade: '#825338', hair: '#29282c', shirt: '#d8e3d1', apron: '#5b7176', pants: '#314447', shoes: '#252c30', role: 'Manager' },
    guest1: { skin: '#ecc29b', shade: '#c59873', hair: '#96714e', shirt: '#ac5d42', apron: '#ac5d42', pants: '#514d54', shoes: '#252c30' },
    guest2: { skin: '#b77854', shade: '#935d40', hair: '#282d30', shirt: '#62858c', apron: '#62858c', pants: '#333f43', shoes: '#252c30' },
    regular: { skin: '#e1b18a', shade: '#ba8b68', hair: '#d5d0bd', shirt: '#9b7351', apron: '#9b7351', pants: '#465053', shoes: '#252c30' },
    chef: { skin: '#c38b62', shade: '#a66f4d', hair: '#343132', shirt: '#f2ead6', apron: '#e4d6b6', pants: '#303d37', shoes: '#252c30' },
    maya: { skin: '#b17d58', shade: '#8e5b40', hair: '#272d2c', shirt: '#d9a578', apron: '#766276', pants: '#3d454e', shoes: '#252c30' }
  };

  class Restaurant {
    constructor(canvas, onInteract) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.onInteract = onInteract;
      this.actor = { x: 450, y: 485, direction: 'up', moving: false };
      this.role = 'rosa'; this.objective = null; this.path = []; this.keys = new Set();
      this.destinations = []; this.planLabel = null; this.trayId = null;
      this.served = new Set(); this.tray = false; this.makeup = false;
      this.managerNPC = { x: 852, y: 365 }; this.managerSupport = false; this.activePolicy = 'baseline';
      this.audio = null; this.soundEnabled = false; this.stepTimer = 0;
      this.active = true; this.autoInteract = false; this.ready = false; this.floaters = [];
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.last = performance.now(); this.time = 0; this.speechTimer = 0;
      this.canvas.addEventListener('pointerdown', event => {
        const r = this.canvas.getBoundingClientRect();
        const scale = Math.min(r.width / W, r.height / H);
        const point = { x: (event.clientX - r.left - (r.width - W * scale) / 2) / scale, y: (event.clientY - r.top - (r.height - H * scale) / 2) / scale };
        this.canvas.focus({ preventScroll: true });
        const aliases = { kitchen: [181, 120], mirror: [458, 90], board: [842, 95], roster: [615, 95], phone: [525, 105], window: [210, 270], booth: [736, 262], regular: [736, 442] };
        const destination = [...this.destinations].map(g => ({ g, distance: Math.min(Math.hypot(point.x - g.x, point.y - g.y), aliases[g.id] ? Math.hypot(point.x - aliases[g.id][0], point.y - aliases[g.id][1]) : Infinity) })).sort((a, b) => a.distance - b.distance)[0];
        if (destination && destination.distance < 70) { this.objective = destination.g; this.walkToGoal(true); }
        else if (this.objective && Math.hypot(point.x - this.objective.x, point.y - this.objective.y) < 65) this.walkToGoal(true);
        else this.walkTo(point.x, point.y);
      });
      document.addEventListener('keydown', event => {
        if (!this.active || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
        const key = event.key.toLowerCase();
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'].includes(key)) {
          event.preventDefault(); this.keys.add(key); this.path = []; this.autoInteract = false;
        }
        if (key === 'e' && !event.repeat) { event.preventDefault(); this.interact(); }
      });
      document.addEventListener('keyup', event => this.keys.delete(event.key.toLowerCase()));
      window.addEventListener('blur', () => this.keys.clear());
      document.getElementById('walk-button').addEventListener('click', () => this.walkToGoal(true));
      document.getElementById('interact-button').addEventListener('click', () => this.interact());
      document.getElementById('sound-button').addEventListener('click', event => {
        this.soundEnabled = !this.soundEnabled;
        if (this.soundEnabled && !this.audio) this.audio = new (window.AudioContext || window.webkitAudioContext)();
        if (this.audio && this.audio.state === 'suspended') this.audio.resume();
        event.currentTarget.textContent = this.soundEnabled ? 'Sound on' : 'Sound off';
        event.currentTarget.setAttribute('aria-pressed', String(this.soundEnabled));
        if (this.soundEnabled) this.sound('pickup');
      });
      this.frame = this.frame.bind(this);
      requestAnimationFrame(this.frame);
    }
    setRole(role, reset = false) {
      if (this.role !== role || reset) {
        this.role = role; this.path = []; this.keys.clear();
        this.actor.x = role === 'manager' ? 820 : 455;
        this.actor.y = role === 'manager' ? 375 : 497;
        this.actor.direction = 'up'; this.tray = false;
      }
    }
    setObjective(id, text) {
      this.objective = id ? { ...goals[id], id } : null;
      this.path = []; this.autoInteract = false; this.ready = false;
      document.getElementById('world-objective').textContent = text || 'The shift is complete.';
      const walk = document.getElementById('walk-button');
      const interact = document.getElementById('interact-button');
      walk.hidden = interact.hidden = !this.objective;
      if (this.objective) { walk.textContent = 'Walk to ' + this.objective.name; interact.textContent = 'Interact · E'; }
    }
    setDestinations(ids, primary, text) {
      this.destinations = ids.filter(id => goals[id]).map(id => ({ ...goals[id], id }));
      this.setObjective(primary || ids[0] || null, text);
    }
    go(id) {
      const goal = this.destinations.find(g => g.id === id);
      if (!goal) return;
      this.objective = goal; this.walkToGoal(true);
    }
    free(x, y, radius = 13) {
      return x >= 25 && x <= W - 25 && y >= 164 && y <= H - 24 && !obstacles.some(o => x > o.x - radius && x < o.x + o.w + radius && y > o.y - radius && y < o.y + o.h + radius);
    }
    walkToGoal(interact = false) {
      if (!this.objective || !this.active) return;
      this.walkTo(this.objective.x, this.objective.y);
      this.autoInteract = interact;
    }
    walkTo(x, y) {
      if (!this.active) return;
      const size = 24, cols = 40, rows = 24;
      const cell = (x, y) => [Math.max(0, Math.min(cols - 1, Math.floor(x / size))), Math.max(0, Math.min(rows - 1, Math.floor(y / size)))];
      const [sx, sy] = cell(this.actor.x, this.actor.y);
      const [tx, ty] = cell(x, y);
      const key = (x, y) => x + ',' + y;
      const queue = [[sx, sy]], prev = new Map([[key(sx, sy), null]]);
      let found = null, closest = [sx, sy], best = Infinity;
      for (let i = 0; i < queue.length; i++) {
        const [cx, cy] = queue[i];
        const distance = Math.hypot(cx - tx, cy - ty);
        if (distance < best) { closest = [cx, cy]; best = distance; }
        if (cx === tx && cy === ty) { found = [cx, cy]; break; }
        for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || prev.has(key(nx, ny)) || !this.free(nx * size + 12, ny * size + 12)) continue;
          prev.set(key(nx, ny), [cx, cy]); queue.push([nx, ny]);
        }
      }
      let cursor = found || closest;
      const route = [];
      while (cursor) { route.push({ x: cursor[0] * size + 12, y: cursor[1] * size + 12 }); cursor = prev.get(key(...cursor)); }
      route.reverse(); route.shift();
      if (found && this.free(x, y)) route.push({ x, y });
      this.path = route; this.autoInteract = false; this.keys.clear();
    }
    interact() {
      if (!this.active) return;
      const nearby = this.destinations.filter(g => Math.hypot(this.actor.x - g.x, this.actor.y - g.y) <= 55).sort((a, b) => Math.hypot(this.actor.x - a.x, this.actor.y - a.y) - Math.hypot(this.actor.x - b.x, this.actor.y - b.y))[0];
      if (nearby) this.objective = nearby;
      if (!this.objective) return;
      if (Math.hypot(this.actor.x - this.objective.x, this.actor.y - this.objective.y) > 55) {
        this.say('Move closer, or use the walk button to reach the next task.'); return;
      }
      this.path = []; this.keys.clear(); this.onInteract(this.objective.id);
    }
    say(text, duration = 4800) {
      const speech = document.getElementById('world-speech');
      speech.textContent = text; speech.hidden = false;
      this.speechTimer = duration / 1000;
    }
    sound(kind) {
      if (!this.soundEnabled || !this.audio) return;
      const audio = this.audio, start = audio.currentTime;
      const notes = kind === 'step' ? [120] : kind === 'tip' ? [660, 880] : kind === 'serve' ? [440, 550] : [580];
      notes.forEach((frequency, i) => {
        const oscillator = audio.createOscillator(), gain = audio.createGain(), at = start + i * .09;
        oscillator.type = kind === 'step' ? 'sine' : 'triangle'; oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(kind === 'step' ? .018 : .035, at); gain.gain.exponentialRampToValueAtTime(.0001, at + .12);
        oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(at); oscillator.stop(at + .13);
      });
    }
    tip(cents) { this.floaters.push({ x: this.actor.x, y: this.actor.y - 75, text: '+$' + (cents / 100).toFixed(2) + ' tip', ttl: 2.8 }); this.sound('tip'); }
    resetTables() { this.served.clear(); this.floaters = []; this.tray = false; }
    update(dt) {
      this.time += dt;
      const managerTarget = this.managerSupport ? (this.supportTarget || { x: 615, y: 355 }) : { x: 852, y: 365 };
      const managerDistance = Math.hypot(managerTarget.x - this.managerNPC.x, managerTarget.y - this.managerNPC.y);
      if (managerDistance > 2) {
        this.managerNPC.x += (managerTarget.x - this.managerNPC.x) / managerDistance * Math.min(dt * 100, managerDistance);
        this.managerNPC.y += (managerTarget.y - this.managerNPC.y) / managerDistance * Math.min(dt * 100, managerDistance);
      }
      if (this.speechTimer > 0) {
        this.speechTimer -= dt;
        if (this.speechTimer <= 0) document.getElementById('world-speech').hidden = true;
      }
      for (const item of this.floaters) { item.ttl -= dt; if (!this.reduced) item.y -= dt * 16; }
      this.floaters = this.floaters.filter(item => item.ttl > 0);
      let dx = 0, dy = 0;
      if (this.active) {
        dx = Number(this.keys.has('d') || this.keys.has('arrowright')) - Number(this.keys.has('a') || this.keys.has('arrowleft'));
        dy = Number(this.keys.has('s') || this.keys.has('arrowdown')) - Number(this.keys.has('w') || this.keys.has('arrowup'));
        if (!dx && !dy && this.path.length) {
          const next = this.path[0], distance = Math.hypot(next.x - this.actor.x, next.y - this.actor.y);
          if (distance < 4) { this.actor.x = next.x; this.actor.y = next.y; this.path.shift(); }
          else { dx = (next.x - this.actor.x) / distance; dy = (next.y - this.actor.y) / distance; }
        }
      }
      const length = Math.hypot(dx, dy);
      this.actor.moving = Boolean(length);
      this.stepTimer -= dt;
      if (length && this.stepTimer <= 0) { this.sound('step'); this.stepTimer = .3; }
      if (length) {
        const amount = dt * 185 * (this.path.length ? this.assistScale || 1 : 1);
        dx = dx / length * amount; dy = dy / length * amount;
        if (Math.abs(dx) > Math.abs(dy)) this.actor.direction = dx > 0 ? 'right' : 'left';
        else this.actor.direction = dy > 0 ? 'down' : 'up';
        if (this.free(this.actor.x + dx, this.actor.y)) this.actor.x += dx;
        if (this.free(this.actor.x, this.actor.y + dy)) this.actor.y += dy;
      }
      if (this.autoInteract && !this.path.length) { this.autoInteract = false; this.interact(); }
      const near = this.objective && Math.hypot(this.actor.x - this.objective.x, this.actor.y - this.objective.y) <= 55;
      const interact = document.getElementById('interact-button');
      if (!interact.hidden) interact.textContent = near ? 'Interact · E' : 'Move closer to interact';
    }
    rect(x, y, w, h, color) { this.ctx.fillStyle = color; this.ctx.fillRect(Math.round(x), Math.round(y), w, h); }
    text(text, x, y, color = palette.cream, size = 12, align = 'left') {
      const c = this.ctx; c.font = `${size}px Consolas, monospace`; c.textAlign = align; c.fillStyle = color; c.fillText(text, Math.round(x), Math.round(y));
    }
    plant(x, y, tall = false) {
      this.rect(x - 15, y - 19, 30, 23, '#a75c3a'); this.rect(x - 19, y - 22, 38, 8, '#d68b52');
      this.rect(x - 2, y - 78, 4, 58, '#547347');
      for (const [dx, dy, w, h] of [[-24, -68, 27, 11], [0, -56, 28, 12], [-29, -44, 29, 11], [0, -84, 20, 12], [-16, -92, 17, 12]]) {
        this.rect(x + dx, y + dy, w, h, '#44694e'); this.rect(x + dx + 4, y + dy + 3, w - 5, 3, '#73905a');
      }
    }
    room() {
      const c = this.ctx;
      this.rect(0, 0, W, H, palette.trim);
      this.rect(18, 18, 924, 142, palette.wall);
      this.rect(18, 151, 924, 8, '#172f2a');
      for (let y = 160; y < H - 16; y += 32) for (let x = 18; x < W - 18; x += 32) {
        this.rect(x, y, 32, 32, (Math.floor(x / 32) + Math.floor(y / 32)) % 2 ? '#d3bb94' : '#dcc8a4');
        this.rect(x, y + 30, 32, 2, '#c3ab84');
      }
      this.rect(18, H - 18, 924, 18, '#8a6345');
      // Kitchen, counter, and warm tiled backsplash.
      this.rect(34, 42, 300, 81, '#d4c8a5');
      for (let y = 43; y < 120; y += 16) for (let x = 35; x < 330; x += 25) { this.rect(x, y, 24, 15, (x + y) % 3 ? '#d7d2b7' : '#aebaa0'); }
      this.rect(63, 58, 154, 51, '#243e38'); this.rect(69, 65, 140, 8, '#56746c');
      this.rect(28, 120, 310, 40, '#6e4734'); this.rect(24, 116, 318, 12, '#b88854');
      for (let x = 45; x < 327; x += 34) this.rect(x, 134, 3, 24, '#523c2c');
      this.text('KITCHEN PASS', 181, 148, '#f4dfb4', 12, 'center');
      this.rect(276, 95, 23, 19, '#728079'); this.rect(270, 92, 35, 5, '#bec8ad');
      // Mirror, handwritten specials, and the policy noticeboard.
      this.rect(424, 38, 70, 103, '#b18b52'); this.rect(430, 44, 58, 90, '#65888a');
      this.rect(436, 49, 5, 76, '#a9c1b7'); this.rect(444, 52, 32, 3, '#8ca7a0');
      if (Math.hypot(this.actor.x - 458, this.actor.y - 184) < 50 && this.role === 'rosa') {
        this.rect(449, 83, 21, 29, '#31594e'); this.rect(448, 61, 23, 24, people.rosa.hair); this.rect(452, 67, 16, 17, people.rosa.skin);
        this.rect(454, 74, 3, 3, '#342c29'); this.rect(463, 74, 3, 3, '#342c29'); this.rect(457, 80, 6, 2, this.makeup ? '#a64f45' : '#a67550');
      }
      this.text('MIRROR', 459, 155, '#f5e3bd', 10, 'center');
      this.rect(508, 77, 27, 50, '#213a32'); this.rect(511, 81, 21, 42, '#b97750');
      this.rect(506, 77, 7, 29, '#e4c388'); this.rect(530, 77, 7, 29, '#e4c388');
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) this.rect(515 + i * 5, 106 + j * 5, 3, 3, '#3a5042');
      this.rect(550, 34, 135, 104, '#b0804e'); this.rect(556, 40, 123, 92, '#263e34');
      this.text('STAFF ROTA', 617, 63, '#f2dfae', 15, 'center');
      this.text('FLOOR / KITCHEN', 617, 85, '#c1cab4', 10, 'center');
      this.text(this.coverScheduled ? 'COVER SCHEDULED' : 'NO COVER ASSIGNED', 617, 104, '#c1cab4', 10, 'center');
      this.rect(775, 36, 134, 105, '#a37b4b'); this.rect(781, 42, 122, 93, '#c6aa75');
      for (const [x, y, angle] of [[791, 51, 0], [839, 66, 0]]) {
        this.rect(x, y, 50, 57, '#f3e3ba'); this.rect(x + 23, y + 3, 4, 4, '#a14c36');
        for (let i = 0; i < 4; i++) this.rect(x + 8, y + 18 + i * 7, 33 - i * 4, 2, '#978d70');
      }
      this.text('POLICY BOARD', 842, 155, '#f5e3bd', 10, 'center');
      this.rect(789, 114, 106, 17, '#203d34');
      this.text(this.planLabel || ({ optional: 'MAKEUP OPTIONAL', support: 'STAFF SUPPORT', guarantee: 'PAY FLOOR $110', baseline: 'LOOK POLISHED' })[this.activePolicy] || 'STAFF COMMITMENTS', 842, 126, '#f3dfae', 10, 'center');
      // Left window: city lights outside.
      this.rect(24, 185, 48, 122, '#704d36'); this.rect(29, 190, 37, 110, '#263c4e');
      this.rect(45, 190, 4, 110, '#a1794c'); this.rect(29, 244, 37, 5, '#a1794c');
      for (let i = 0; i < 4; i++) this.rect(32 + (i % 2) * 22, 210 + i * 19, 4, 7, '#d9bc78');
      // Entrance rug and directional floor mat.
      this.rect(388, 526, 136, 32, '#496355'); this.rect(396, 532, 120, 3, '#78917a');
      this.text('EVENING SHIFT', 457, 549, '#e1d0a8', 11, 'center');
      this.plant(64, 396); this.plant(896, 495);
      this.rect(98, 491, 145, 10, '#79513a'); this.rect(104, 502, 133, 14, '#9e7250');
      this.rect(109, 516, 10, 14, '#614832'); this.rect(220, 516, 10, 14, '#614832');
      this.rect(121, 488, 18, 4, '#e5d4b0'); this.text('STAFF BREAK', 172, 546, '#5e4935', 10, 'center');
      // Brass pendant lights are part of the room, not interactive indicators.
      for (const x of [350, 735]) {
        this.rect(x - 2, 0, 4, 29, '#213830'); this.rect(x - 19, 26, 38, 7, '#ba8e50');
        this.rect(x - 28, 33, 56, 10, '#deb66d'); this.rect(x - 17, 43, 34, 4, '#f4d78e');
      }
      // A slow clock keeps the room alive without changing the simulation.
      this.rect(709, 55, 31, 31, '#e8d8b0'); this.rect(712, 58, 25, 25, '#365149');
      this.rect(723, 63, 2, 10, '#e8d8b0'); this.rect(724, 71, 8, 2, '#e8d8b0');
    }
    table(x, y, id) {
      const c = this.ctx;
      this.rect(x - 63, y + 13, 126, 36, '#775239');
      this.rect(x - 57, y + 30, 12, 34, '#563b2b'); this.rect(x + 45, y + 30, 12, 34, '#563b2b');
      this.rect(x - 78, y - 11, 156, 51, '#7d4b35'); this.rect(x - 75, y - 14, 150, 47, '#b5744b');
      this.rect(x - 70, y - 9, 140, 33, '#be8257');
      for (let i = 0; i < 2; i++) {
        const px = x - 41 + i * 82;
        this.rect(px - 22, y - 5, 44, 27, '#e5d7ad');
        c.fillStyle = '#f4e9c9'; c.beginPath(); c.ellipse(px, y + 7, 15, 8, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#c5b28b'; c.lineWidth = 2; c.stroke();
        this.rect(px + 22, y - 4, 2, 20, '#d8d6bf');
        if (this.served.has(id)) { this.rect(px - 9, y + 3, 18, 7, '#8e653d'); this.rect(px - 4, y - 1, 10, 7, '#6f884b'); }
      }
      this.rect(x - 4, y - 21, 8, 18, '#d3a870'); this.rect(x - 1, y - 28, 3, 9, '#7d9162');
      this.rect(x - 7, y - 32, 7, 7, '#dc9b76'); this.rect(x + 1, y - 35, 7, 8, '#e7b275');
      if (this.served.has(id) && !this.reduced) {
        for (let i = 0; i < 2; i++) { const a = (this.time * 14 + i * 11) % 25; this.rect(x - 40 + i * 80, y - 3 - a, 3, 6, '#e6d8b5'); }
      }
    }
    sprite(x, y, type, options = {}) {
      const p = people[type], c = this.ctx;
      const moving = options.moving, facing = options.direction || 'down';
      const step = moving ? Math.sin(this.time * 15) : 0;
      const bob = moving && !this.reduced ? Math.abs(step) * 1.5 : 0;
      const seated = options.seated;
      c.save(); c.translate(Math.round(x), Math.round(y - bob));
      const r = (a, b, w, h, col) => this.rect(a, b, w, h, col);
      r(-14, -3, 28, 5, 'rgba(32,42,33,.2)');
      if (!seated) {
        r(-10, -19, 8, 18 + Math.round(step * 3), p.pants); r(3, -19, 8, 18 - Math.round(step * 3), p.pants);
        r(-12, -3 + Math.round(step * 3), 11, 5, p.shoes); r(3, -3 - Math.round(step * 3), 11, 5, p.shoes);
      } else { r(-13, -12, 11, 12, p.pants); r(3, -12, 11, 12, p.pants); }
      if (type === 'rosa') { r(-15, -58, 29, 31, p.hair); r(-18, -49, 34, 20, p.hair); }
      r(-13, -37, 26, seated ? 23 : 25, p.shirt); r(-9, -30, 18, 20, p.apron);
      r(-6, -32, 12, 4, p.shirt); r(-4, -18, 8, 4, type === 'rosa' ? '#c1cdb0' : p.shirt);
      const arm = Math.round(step * 3);
      r(-18, -34 + arm, 6, 16, p.shirt); r(-18, -19 + arm, 6, 7, p.skin);
      r(13, -34 - arm, 6, 16, p.shirt); r(13, -19 - arm, 6, 7, p.skin);
      r(-5, -42, 10, 9, p.shade); r(-13, -60, 26, 24, p.hair); r(-10, -55, 20, 20, p.skin);
      r(-13, -51, 3, 10, p.shade); r(10, -51, 3, 10, p.shade);
      r(-12, -61, 24, 8, p.hair);
      if (facing === 'up') { r(-12, -56, 24, 18, p.hair); r(-9, -40, 18, 4, p.hair); }
      else {
        const eyeShift = facing === 'left' ? -3 : facing === 'right' ? 3 : 0;
        const blink = !this.reduced && (this.time + x / 100) % 5.1 < .14;
        r(-6 + eyeShift, -47, 3, blink ? 1 : 3, '#302e2a'); r(4 + eyeShift, -47, 3, blink ? 1 : 3, '#302e2a');
        r(-2 + eyeShift, -39, 5, 2, type === 'rosa' && this.makeup ? '#a64f45' : '#9c6449');
        if (type === 'rosa' && this.makeup) { r(-8, -42, 4, 2, '#ca8b72'); r(5, -42, 4, 2, '#ca8b72'); }
      }
      if (type === 'chef') { r(-14, -70, 28, 12, '#eee9d6'); r(-10, -75, 20, 8, '#f6efdc'); }
      if (type === 'regular') { r(-9, -48, 19, 2, '#625b50'); r(-10, -49, 8, 6, '#6d7770'); r(3, -49, 8, 6, '#6d7770'); }
      if (options.tray) {
        r(-22, -25, 44, 5, '#7a8e82'); r(-18, -28, 36, 4, '#e1dec5');
        if (this.trayId === 'regular') { r(-11, -38, 13, 10, '#ebdfbf'); r(2, -36, 4, 6, '#e2c79a'); r(8, -32, 9, 5, '#b27f42'); }
        else { r(-11, -35, 22, 9, this.trayId === 'window' ? '#c77b3c' : '#c0a263'); r(-7, -38, 14, 5, this.trayId === 'window' ? '#cf683d' : '#78935c'); }
      }
      c.restore();
    }
    draw() {
      this.room();
      const wave = this.reduced ? 0 : Math.sin(this.time * .8) * 1;
      this.sprite(156 + (this.reduced ? 0 : Math.sin(this.time * .6) * 7), 119, 'chef');
      // Chairs, customers, and tables share a consistent view into the room.
      this.rect(162, 216, 48, 36, '#315747'); this.rect(235, 216, 48, 36, '#315747');
      this.sprite(184, 260 + wave, 'guest1', { seated: true }); this.sprite(260, 260 - wave, 'guest2', { seated: true });
      this.rect(654, 205, 164, 35, '#a45c43'); this.rect(665, 210, 144, 22, '#bb7553');
      this.sprite(699, 251 - wave, 'guest2', { seated: true }); this.sprite(775, 251 + wave, 'guest1', { seated: true });
      this.rect(702, 385, 48, 42, '#315747'); this.sprite(726, 432 + wave, 'regular', { seated: true });
      const drawables = [
        { y: 306, draw: () => this.table(210, 270, 'window') },
        { y: 298, draw: () => this.table(736, 262, 'booth') },
        { y: 476, draw: () => this.table(736, 442, 'regular') },
        { y: this.actor.y, draw: () => this.sprite(this.actor.x, this.actor.y, this.role, { moving: this.actor.moving, direction: this.actor.direction, tray: this.tray }) },
        { y: 417, draw: () => { this.sprite(354, 417 + wave, 'maya'); this.text('MAYA', 354, 345, '#3b4937', 10, 'center'); } }
      ];
      if (this.role !== 'manager') drawables.push({ y: this.managerNPC.y, draw: () => this.sprite(this.managerNPC.x, this.managerNPC.y + wave, 'manager', { moving: this.managerSupport && this.managerNPC.x > 620, direction: this.managerSupport ? 'left' : 'down' }) });
      if (this.role === 'manager') drawables.push({ y: 500, draw: () => this.sprite(452, 500 + wave, 'rosa') });
      drawables.sort((a, b) => a.y - b.y).forEach(item => item.draw());
      this.text('WINDOW', 210, 343, '#684a32', 10, 'center');
      this.text('CORNER BOOTH', 735, 339, '#684a32', 10, 'center');
      this.text('REGULAR', 736, 518, '#684a32', 10, 'center');
      const activeName = this.role === 'manager' ? 'MANAGER' : 'ROSA';
      this.rect(this.actor.x - (this.role === 'manager' ? 38 : 25), this.actor.y - 83, this.role === 'manager' ? 76 : 50, 17, '#203d34');
      this.text(activeName, this.actor.x, this.actor.y - 70, '#fff0c9', 11, 'center');
      if (this.objective) {
        const g = this.objective, pulse = this.reduced ? 0 : Math.sin(this.time * 3) * 3;
        const c = this.ctx;
        c.strokeStyle = '#a63d25'; c.lineWidth = 3; c.setLineDash([5, 5]); c.strokeRect(g.x - 22, g.y - 12, 44, 25); c.setLineDash([]);
        const width = g.label.length * 7 + 20;
        this.rect(g.x - width / 2, g.y - 48 + pulse, width, 22, '#a63d25');
        this.text(g.label, g.x, g.y - 33 + pulse, '#fff6df', 11, 'center');
        this.rect(g.x - 3, g.y - 25 + pulse, 6, 7, '#a63d25');
      }
      for (const destination of this.destinations) {
        if (destination.id === this.objective?.id) continue;
        this.rect(destination.x - 6, destination.y - 7, 12, 12, '#426252');
        this.rect(destination.x - 2, destination.y - 3, 4, 4, '#f5dfae');
      }
      for (const item of this.floaters) {
        this.rect(item.x - 54, item.y - 18, 108, 26, '#203d34'); this.text(item.text, item.x, item.y, '#f3dfaa', 13, 'center');
      }
    }
    frame(now) {
      const dt = Math.min((now - this.last) / 1000, .04); this.last = now;
      if (document.visibilityState === 'visible') { this.update(dt); this.draw(); }
      requestAnimationFrame(this.frame);
    }
    snapshot() { return { role: this.role, x: this.actor.x, y: this.actor.y, objective: this.objective ? this.objective.name : null, tray: this.tray, served: [...this.served], moving: this.actor.moving }; }
    portrait(canvas, type = this.role) {
      const previous = this.ctx;
      this.ctx = canvas.getContext('2d'); this.ctx.clearRect(0, 0, canvas.width, canvas.height);
      this.ctx.imageSmoothingEnabled = false; this.ctx.save(); this.ctx.translate(canvas.width / 2, canvas.height - 10); this.ctx.scale(1.35, 1.35);
      this.sprite(0, 0, people[type] ? type : 'rosa', { direction: 'down' });
      this.ctx.restore(); this.ctx = previous;
    }
  }
  window.RestaurantGame = Restaurant;
})();
