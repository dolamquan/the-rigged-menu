/* Original first-person restaurant: real WebGL geometry, camera, lighting,
   animated mesh characters, local materials, and an unchanged campaign API. */
(function () {
  'use strict';
  const T = window.THREE, Space = window.RestaurantSpace, Classic = window.RestaurantGame;
  if (!T || !Space || !window.RestaurantCast) return;
  const Cast = window.RestaurantCast, Ambience = window.RestaurantAmbience;
  const colors = Cast.palettes;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  class FirstPersonRestaurant {
    constructor(canvas, onInteract) {
      this.canvas = canvas; this.onInteract = onInteract;
      this.is3D = true; this.perspective = 'rosa'; this.role = 'rosa';
      this.actor = { x: 455, y: 497, direction: 'up', moving: false };
      this.yaw = 0; this.pitch = -.035; this.eyeHeight = 1.64;
      this.keys = new Set(); this.path = []; this.assistScale = 1; this.destinations = []; this.objective = null;
      this.served = new Set(); this.tray = false; this.trayId = null; this.makeup = false;
      this.managerSupport = false; this.managerNPC = { x: 852, y: 365 }; this.supportTarget = null;
      this.planLabel = null; this.coverScheduled = false; this.activePolicy = 'baseline';
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.audio = null; this.soundEnabled = false; this.stepTimer = 0; this.time = 0; this.speechTimer = 0;
      this.autoInteract = false; this.wantPointerLock = false; this._active = false;
      this.last = performance.now(); this.lastDraw = -1000; this.draws = 0;
      this.materials = new Map(); this.geometries = new Map(); this.npcs = []; this.interactables = [];
      this.portraits = new Map(); this.foodGroups = new Map(); this.byGoal = new Map(); this.pendants = [];
      this.speech = null; this.engaged = null; this.nods = new Set(); this.prevServed = new Set(); this.serveTimers = new Map();
      this.signPulses = new Map(); this.stepPhase = 0; this.lastStep = 0; this.bobAmount = 0; this.trayLift = 0; this.trayTilt = 0;
      this.prevYaw = 0; this.managerPhase = 0;
      this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      this.renderer.outputColorSpace = T.SRGBColorSpace;
      this.renderer.toneMapping = T.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = T.PCFSoftShadowMap;
      this.scene = new T.Scene(); this.scene.background = new T.Color('#182e31');
      this.scene.fog = new T.Fog('#253c37', 16, 35);
      this.camera = new T.PerspectiveCamera(68, 1.6, .055, 60);
      this.camera.rotation.order = 'YXZ'; this.scene.add(this.camera);
      this.raycaster = new T.Raycaster();
      this.buildRoom(); this.buildPeople(); this.buildHands(); this.buildMirror(); this.buildAmbience();
      this.installControls(); this.resize(); this.updateCamera();
      this.resizeObserver = new ResizeObserver(() => this.resize()); this.resizeObserver.observe(canvas);
      document.getElementById('game-world').classList.add('first-person-world');
      this.frame = this.frame.bind(this); requestAnimationFrame(this.frame);
    }
    get active() { return this._active; }
    set active(value) {
      const previous = this._active; this._active = Boolean(value);
      if (!this._active) {
        this.keys?.clear();
        if (document.pointerLockElement === this.canvas) document.exitPointerLock();
      } else {
        this.engaged = null;
        if (!previous && this.wantPointerLock && navigator.userActivation?.isActive) this.lockMouse();
      }
      document.getElementById('first-person-hud')?.classList.toggle('active', this._active);
    }
    material(color, roughness = .8, metalness = 0) {
      const key = [color, roughness, metalness].join('|');
      if (!this.materials.has(key)) this.materials.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }));
      return this.materials.get(key);
    }
    box(w, h, d, x, y, z, color, parent = this.scene) {
      if (!this.unitBox) this.unitBox = new T.BoxGeometry(1, 1, 1);
      const mesh = new T.Mesh(this.unitBox, typeof color === 'string' ? this.material(color) : color);
      mesh.scale.set(w, h, d); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
      parent.add(mesh); return mesh;
    }
    cylinder(radius, height, x, y, z, color, parent = this.scene, segments = 12, topRadius = radius) {
      const key = `c-${radius}-${topRadius}-${height}-${segments}`;
      if (!this.geometries.has(key)) this.geometries.set(key, new T.CylinderGeometry(topRadius, radius, height, segments));
      const mesh = new T.Mesh(this.geometries.get(key), typeof color === 'string' ? this.material(color) : color);
      mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    }
    sphere(radius, x, y, z, color, parent = this.scene, detail = 10) {
      const key = `s-${radius}-${detail}`;
      if (!this.geometries.has(key)) this.geometries.set(key, new T.SphereGeometry(radius, detail, Math.max(6, detail - 2)));
      const mesh = new T.Mesh(this.geometries.get(key), typeof color === 'string' ? this.material(color) : color);
      mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh;
    }
    ring(radius, tube, x, y, z, color, parent = this.scene) {
      const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 6, 18), typeof color === 'string' ? this.material(color, .3, .6) : color);
      mesh.position.set(x, y, z); parent.add(mesh); return mesh;
    }
    at(x, y, height = 0) { return Space.world(x, y, height); }
    place(group, x, y, height = 0) { const p = this.at(x, y, height); group.position.set(p.x, p.y, p.z); return group; }
    interactive(group, id) { group.userData.goalId = id; this.interactables.push(group); return group; }
    labelTexture(lines, options = {}) {
      const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = options.background || '#e9dfc0'; ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = options.line || '#a58d56'; ctx.lineWidth = 8; ctx.strokeRect(20, 20, 472, 472);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = options.ink || '#284535';
      lines.forEach((line, index) => {
        ctx.font = `${index === 0 ? 'bold 42px Georgia' : '29px Georgia'}`;
        ctx.fillText(line, 256, 112 + index * 70, 445);
      });
      const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy()); return texture;
    }
    sign(x, y, width, height, lines, id, background = '#e9dfc0') {
      const group = new T.Group(); this.place(group, x, y, 1.55);
      this.box(width + .1, height + .1, .065, 0, 0, -.045, '#a07b45', group);
      const mesh = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map: this.labelTexture(lines, { background, ink: background === '#254638' ? '#eadab5' : '#284535' }), roughness: .9 }));
      mesh.position.z = .004; group.add(mesh); this.scene.add(group); if (id) this.interactive(group, id);
      return { group, mesh };
    }
    buildRoom() {
      this.scene.add(new T.HemisphereLight('#dce6d6', '#65503b', 1.6));
      const key = new T.DirectionalLight('#ffe2ad', 2.0); key.position.set(-3, 6, 3); key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -10; key.shadow.camera.right = 10;
      key.shadow.camera.top = 8; key.shadow.camera.bottom = -8; key.shadow.camera.near = .2; key.shadow.camera.far = 25;
      key.shadow.bias = -.00035; key.shadow.normalBias = .025; this.scene.add(key);
      this.box(14.55, .13, 8.7, 0, -.09, -1.25, '#a38560');
      const plankGeo = new T.BoxGeometry(.72, .032, 1.65);
      const planks = new T.InstancedMesh(plankGeo, this.material('#b39a73'), 150);
      const matrix = new T.Matrix4(), color = new T.Color(); let count = 0;
      for (let row = 0; row < 7; row++) for (let column = 0; column < 21; column++) {
        const x = -7.2 + column * .723 + (row % 2 ? .07 : 0), z = -5.1 + row * 1.46;
        matrix.makeTranslation(x, -.012, z); planks.setMatrixAt(count, matrix);
        color.setHSL(.102, .28, .51 + .055 * Math.sin(column * 3.1 + row * 1.7)); planks.setColorAt(count, color); count++;
      }
      planks.count = count; planks.receiveShadow = true; this.scene.add(planks);
      const wall = '#315447', dark = '#1b392f', trim = this.material('#ac8750', .4, .35);
      this.box(14.6, 3.5, .16, 0, 1.72, -5.48, wall);
      this.box(.16, 3.5, 8.7, 7.28, 1.72, -1.2, wall);
      this.box(14.6, 3.5, .16, 0, 1.72, 3.18, wall);
      this.box(.16, 3.5, 2.9, -7.28, 1.72, -4.0, wall);
      this.box(.16, 3.5, 4.0, -7.28, 1.72, 1.15, wall);
      this.box(.16, .8, 2.1, -7.28, .4, -1.9, dark);
      this.box(.16, .8, 2.1, -7.28, 3.1, -1.9, wall);
      // Wainscoting and brass rails make perspective and scale visible.
      this.box(.2, .84, 8.7, 7.18, .42, -1.2, dark);
      this.box(.22, .055, 8.7, 7.16, .86, -1.2, trim);
      this.box(14.5, .84, .2, 0, .42, 3.08, dark);
      this.box(14.5, .055, .23, 0, .86, 3.04, trim);
      this.box(14.65, .1, 8.8, 0, 3.47, -1.2, '#c8baa0');
      for (const z of [-4.5, -2.3, -.1, 2.1]) this.box(14.5, .12, .12, 0, 3.36, z, '#6a503a');
      for (let z = -4.8; z < 3; z += 1.15) this.box(.035, .65, .045, 7.06, .43, z, '#476653');
      // A real opening in the side wall looks out onto a small 3D night street.
      const glass = new T.MeshStandardMaterial({ color: '#aac2c0', transparent: true, opacity: .17, roughness: .22, metalness: .25 });
      this.box(.025, 1.9, 2.1, -7.23, 1.74, -1.9, glass);
      for (const z of [-2.94, -1.9, -.86]) this.box(.12, 1.98, .065, -7.12, 1.73, z, '#b18a4c');
      for (const y of [.8, 1.72, 2.7]) this.box(.12, .065, 2.15, -7.12, y, -1.9, '#b18a4c');
      const windowFill = new T.PointLight('#8eb9cb', 5, 6, 2); windowFill.position.set(-6.2, 2.3, -1.9); this.scene.add(windowFill);
      // Back-of-house partition: the mirror, roster, memo, and phone hang on a
      // real wall instead of floating in front of the far kitchen wall.
      this.box(9.4, 3.5, .1, 2.5, 1.72, -3.47, wall);
      this.box(.1, 3.5, 2.0, -2.2, 1.72, -4.47, wall);
      this.box(8.1, .84, .06, 3.15, .42, -3.4, dark);
      this.box(8.1, .05, .08, 3.15, .86, -3.39, trim);
      for (let x = -.3; x < 7; x += 1.15) this.box(.65, .5, .012, x, .43, -3.367, '#24443a');
      // Swinging kitchen door with a porthole, beside the pass.
      this.box(1.02, 2.18, .07, -1.42, 1.09, -3.385, '#6e5236');
      this.box(.92, 2.08, .03, -1.42, 1.09, -3.34, '#8d6b40');
      const port = this.ring(.15, .022, -1.42, 1.62, -3.34, '#c39a58'); port.position.z = -3.318;
      const portGlass = new T.Mesh(new T.CircleGeometry(.14, 24), new T.MeshBasicMaterial({ color: '#e9d7a4' }));
      portGlass.position.set(-1.42, 1.62, -3.322); this.scene.add(portGlass);
      this.box(.5, .1, .02, -1.42, .95, -3.318, this.material('#c6a462', .3, .6));
      // Tonight's chalkboard and two brass sconces on the side wall.
      const board = new T.Mesh(new T.PlaneGeometry(1.55, 1.02), new T.MeshStandardMaterial({ map: this.labelTexture(['TONIGHT', 'Tomato soup + bread', 'Nut-free pasta', 'Tea + toast'], { background: '#22352d', ink: '#eadab5', line: '#8e7a50' }), roughness: .95 }));
      board.position.set(7.14, 1.98, -.85); board.rotation.y = -Math.PI / 2; this.scene.add(board);
      this.box(.06, 1.12, 1.65, 7.17, 1.98, -.85, '#6a4d33');
      for (const z of [-2.45, .75]) {
        this.box(.08, .22, .1, 7.15, 2.0, z, this.material('#b08c4f', .3, .6));
        const shade = this.cylinder(.09, .16, 7.02, 2.12, z, this.material('#e8d4a6', .7, 0), this.scene, 14, .06); shade.castShadow = false;
        const glow = this.sphere(.04, 7.02, 2.08, z, new T.MeshBasicMaterial({ color: '#ffe3a0' })); glow.castShadow = false;
      }
      // Coat hooks by the entrance: the staff came in from the same street.
      this.box(1.2, .07, .04, 1.55, 1.78, 3.07, this.material('#b08c4f', .3, .6));
      const coat = new T.CapsuleGeometry(.15, .55, 4, 10);
      for (const [x, color] of [[1.25, '#7a4b3a'], [1.75, '#3c5560']]) {
        const mesh = new T.Mesh(coat, this.material(color, .9)); mesh.position.set(x, 1.32, 2.98); mesh.scale.set(1, 1, .45);
        mesh.castShadow = true; mesh.receiveShadow = true; this.scene.add(mesh);
        this.box(.1, .1, .05, x, 1.74, 3.02, color);
      }
      this.box(.3, .04, .3, 2.35, .02, 2.85, '#2d3a35');
      this.cylinder(.13, .5, 2.35, .27, 2.85, this.material('#5d6b55', .5, .2), this.scene, 14, .15);
      // Entrance behind the player, including glazed door and a welcome mat.
      this.box(1.3, 2.5, .12, -.45, 1.25, 3.03, '#8d6b40');
      this.box(1.08, 2.3, .04, -.45, 1.25, 2.955, '#213c37');
      this.box(.89, 1.45, .02, -.45, 1.68, 2.925, this.material('#3d5960', .3, .3));
      this.box(.06, .3, .075, .01, 1.15, 2.88, trim);
      this.box(2.05, .015, .64, -.45, .015, 2.67, '#486451');
      // Kitchen pass and its own tile backsplash.
      this.box(5.2, 2.9, .12, -4.8, 1.5, -4.98, '#c7c6ad');
      for (let x = -7.2; x < -2.4; x += .42) this.box(.008, 2.3, .025, x, 1.5, -4.90, '#9da794');
      for (let y = .5; y < 2.9; y += .32) this.box(4.95, .008, .025, -4.8, y, -4.89, '#9da794');
      const pass = new T.Group();
      this.box(4.85, .95, .66, -4.64, .475, -3.62, '#5d4432', pass);
      this.box(4.94, .075, .8, -4.64, .99, -3.62, '#b28a57', pass);
      for (let x = -6.7; x < -2.5; x += .55) this.box(.035, .74, .03, x, .45, -3.266, '#896843', pass);
      this.scene.add(pass); this.interactive(pass, 'kitchen');
      this.box(.8, 1.9, .6, -6.55, .95, -4.5, '#c6cfbf'); this.box(.045, .55, .07, -6.27, 1.0, -4.17, '#6a7a71');
      this.box(1.4, .85, .6, -3.9, .43, -4.5, '#535f59');
      for (const x of [-4.2, -3.65]) {
        this.cylinder(.19, .17, x, .97, -4.47, this.material('#78847a', .3, .6));
        this.cylinder(.205, .025, x, 1.065, -4.47, '#b3b9a4');
      }
      this.sign(190, 151, 2.3, .48, ['KITCHEN PASS', 'Fresh orders / one tray at a time'], 'kitchen');
      this.memo = this.sign(842, 148, 1.35, 1.3, ['FRONT OF HOUSE', 'Polished and welcoming', 'Whose standard?', 'Read the staff memo'], 'board');
      this.roster = this.sign(615, 148, 1.8, 1.25, ['STAFF COVER', 'Floor / kitchen', 'No cover assigned', 'Inspect the roster'], 'roster', '#254638');
      this.lastMemo = ''; this.lastRoster = null;
      // Wall phone: a mesh receiver, keypad, and cable.
      const phone = new T.Group(); this.place(phone, 522, 148, 1.4);
      this.box(.34, .49, .12, 0, 0, 0, '#80553b', phone);
      this.box(.07, .38, .1, -.14, .1, .1, '#d0af70', phone); this.box(.07, .38, .1, .14, .1, .1, '#d0af70', phone);
      this.box(.3, .07, .1, 0, .25, .1, '#d0af70', phone);
      for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) this.box(.045, .037, .018, -.065 + x * .065, -.01 - y * .065, .075, '#283f36', phone);
      const cable = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.15, -.1, .04), new T.Vector3(-.23, -.4, .03), new T.Vector3(.08, -.51, .02), new T.Vector3(.1, -.2, .03)]), 14, .009, 5, false), this.material('#252e2c'));
      phone.add(cable); this.scene.add(phone); this.interactive(phone, 'phone');
      this.makeTable(210, 270, 'window'); this.makeTable(736, 262, 'booth'); this.makeTable(736, 442, 'regular');
      this.makeChair(184, 237); this.makeChair(260, 237); this.makeChair(735, 410);
      // Booth seating is a real upholstered bench, not a backdrop image.
      const booth = this.at(736, 217);
      this.box(2.55, .48, .48, booth.x, .24, booth.z, '#7c4d38');
      this.box(2.45, .15, .53, booth.x, .56, booth.z, '#a15c46');
      this.box(2.55, .85, .15, booth.x, .95, booth.z - .26, '#a15c46');
      for (let i = -1; i <= 1; i++) this.box(.018, .65, .018, booth.x + i * .7, 1.0, booth.z - .17, '#b77654');
      const bench = new T.Group(); this.place(bench, 172, 506);
      this.box(2.14, .12, .45, 0, .49, 0, '#9e754a', bench);
      this.box(2.14, .32, .075, 0, .8, .19, '#80603f', bench);
      this.box(.12, .47, .36, -.85, .235, 0, '#4e4432', bench); this.box(.12, .47, .36, .85, .235, 0, '#4e4432', bench);
      this.scene.add(bench); this.interactive(bench, 'bench');
      this.plant(64, 396); this.plant(896, 495);
      for (const [x, y] of [[350, 265], [735, 265], [735, 438]]) this.pendant(x, y);
      this.goalRing = new T.Mesh(new T.RingGeometry(.17, .205, 32), new T.MeshBasicMaterial({ color: '#edc774', transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false }));
      this.goalRing.rotation.x = -Math.PI / 2; this.scene.add(this.goalRing);
    }
    pendant(x, y) {
      // Each lamp hangs from a pivot at the ceiling so it can sway on its cord.
      const p = this.at(x, y), lamp = new T.Group(); lamp.position.set(p.x, 3.42, p.z); this.scene.add(lamp);
      this.cylinder(.012, .9, 0, -.42, 0, '#313d31', lamp);
      const shade = new T.Mesh(new T.ConeGeometry(.31, .24, 16, 1, true), this.material('#ad8649', .35, .55));
      shade.position.y = -.95; lamp.add(shade);
      this.cylinder(.31, .035, 0, -1.07, 0, '#d4ad67', lamp);
      this.sphere(.075, 0, -1.06, 0, new T.MeshBasicMaterial({ color: '#ffe3a0' }), lamp);
      const light = new T.PointLight('#ffd29a', 16, 7, 2); light.position.y = -1.16; lamp.add(light);
      this.pendants.push(lamp);
    }
    plant(x, y) {
      const p = this.at(x, y);
      this.cylinder(.23, .37, p.x, .185, p.z, '#a26140', this.scene, 12, .29);
      this.cylinder(.025, 1, p.x, .85, p.z, '#4d6541');
      for (let i = 0; i < 9; i++) {
        const a = i * 2.39, h = .6 + i * .075;
        const leaf = this.sphere(.19, p.x + Math.cos(a) * .17, h, p.z + Math.sin(a) * .17, i % 2 ? '#6c8552' : '#40654b', this.scene, 7);
        leaf.scale.set(1.6, .35, .6); leaf.rotation.set(.2, -a, .3);
      }
    }
    makeChair(x, y) {
      const p = this.at(x, y);
      for (const dx of [-.19, .19]) for (const dz of [-.18, .18]) this.box(.045, .48, .045, p.x + dx, .24, p.z + dz, '#4d4534');
      this.box(.51, .1, .48, p.x, .52, p.z, '#426052');
      this.box(.5, .55, .075, p.x, .85, p.z - .22, '#426052');
    }
    makeTable(x, y, id) {
      const p = this.at(x, y), group = new T.Group(); group.position.set(p.x, 0, p.z);
      this.box(2.45, .10, .94, 0, .87, 0, '#9c643e', group);
      this.box(2.5, .045, .99, 0, .82, 0, '#674631', group);
      for (const dx of [-.99, .99]) for (const dz of [-.31, .31]) this.box(.08, .80, .08, dx, .4, dz, '#483c2e', group);
      for (const dx of [-.61, .61]) {
        this.box(.65, .008, .42, dx, .928, -.03, '#d7c7a0', group);
        this.cylinder(.19, .016, dx, .94, -.03, '#f1e9d5', group, 24);
        const rim = this.ring(.16, .008, dx, .951, -.03, '#bdac89', group); rim.rotation.x = Math.PI / 2;
        this.box(.018, .012, .27, dx + .27, .94, -.03, this.material('#bbc2ae', .2, .65), group);
        this.cylinder(.055, .15, dx - .2, 1.0, -.27, '#a4b6aa', group, 12);
      }
      this.cylinder(.045, .17, 0, 1.015, 0, '#bd9b62', group);
      this.cylinder(.009, .27, 0, 1.17, 0, '#557547', group);
      this.sphere(.035, 0, 1.31, 0, '#ce9570', group);
      const food = this.food(id); food.position.set(-.61, .95, -.03); food.visible = false; group.add(food);
      this.foodGroups.set(id, food); this.scene.add(group); this.interactive(group, id);
    }
    food(id) {
      const group = new T.Group();
      if (id === 'window') {
        this.cylinder(.13, .09, 0, .045, 0, '#d7b87f', group, 18, .16);
        this.cylinder(.148, .009, 0, .095, 0, '#a94428', group, 24);
        this.sphere(.02, .025, .107, -.015, '#748b49', group, 7);
        this.box(.2, .06, .11, .24, .035, .01, '#bb8c4c', group);
      } else if (id === 'regular') {
        this.cylinder(.075, .16, -.03, .08, 0, '#eadcc1', group, 16);
        this.cylinder(.065, .006, -.03, .164, 0, '#765239', group, 20);
        const handle = this.ring(.052, .012, .064, .10, 0, '#e4d3b0', group); handle.rotation.y = Math.PI / 2;
        this.box(.16, .025, .15, .21, .02, .01, '#c3985a', group);
      } else {
        this.cylinder(.16, .012, 0, .01, 0, '#efe4c8', group, 24);
        for (let i = 0; i < 6; i++) {
          const loop = this.ring(.058 + i * .008, .015, 0, .035 + i * .003, 0, '#d4b45d', group);
          loop.rotation.set(Math.PI / 2 + i * .05, .1, i * .55); loop.scale.y = .7;
        }
        this.sphere(.024, .07, .075, .015, '#66864b', group, 7);
      }
      return group;
    }
    castKit() {
      return this._castKit || (this._castKit = { T, material: (c, r, m) => this.material(c, r, m), geometries: this.geometries, materials: this.materials });
    }
    character(type, seated = false) { return Cast.create(this.castKit(), type, { seated }); }
    buildPeople() {
      const add = (type, x, y, seated, id) => {
        const model = this.character(type, seated); this.place(model, x, y);
        this.scene.add(model); this.npcs.push(model); if (id) this.interactive(model, id);
        model.userData.goal = id; model.userData.homeYaw = 0;
        if (id) this.byGoal.set(id, [...(this.byGoal.get(id) || []), model]);
        return model;
      };
      const pair = (a, b, seed) => { a.userData.partner = b; b.userData.partner = a; a.userData.pairIndex = 0; b.userData.pairIndex = 1; a.userData.pairSeed = b.userData.pairSeed = seed; };
      pair(add('guest1', 184, 237, true, 'window'), add('guest2', 260, 237, true, 'window'), 0);
      pair(add('guest2', 700, 232, true, 'booth'), add('guest1', 776, 232, true, 'booth'), 1.7);
      add('regular', 735, 410, true, 'regular'); add('chef', 156, 95, false, 'kitchen');
      this.mayaModel = add('maya', 354, 417, false, 'maya'); this.mayaModel.userData.homeYaw = .5;
      this.managerModel = add('manager', 852, 365, false, 'rosa'); this.managerModel.userData.homeYaw = -Math.PI / 2;
      this.managerModel.rotation.y = -Math.PI / 2; this.mayaModel.rotation.y = .5;
      this.playerBody = this.character('rosa'); this.playerBody.visible = false; this.scene.add(this.playerBody);
      this.reflectedTray = new T.Group(); this.cylinder(.38, .025, 0, 1.02, .35, '#8f9d8b', this.reflectedTray, 24);
      this.playerBody.add(this.reflectedTray); this.reflectedTray.visible = false;
    }
    buildHands() {
      // Rosa's forearms reach up from below the frame; thumbs hook over the rim.
      this.hands = new T.Group(); this.camera.add(this.hands);
      this.hands.position.set(0, -.39, -.77);
      const forearm = new T.CapsuleGeometry(.046, .38, 4, 10), thumb = new T.CapsuleGeometry(.017, .05, 3, 6);
      for (const side of [-1, 1]) {
        const arm = new T.Mesh(forearm, this.material(colors.rosa.skin)); arm.position.set(side * .42, -.15, .22); arm.rotation.set(2.0, 0, side * .1); this.hands.add(arm);
        const cuff = this.cylinder(.066, .1, side * .44, -.24, .4, colors.rosa.shirt, this.hands, 12); cuff.rotation.x = 2.0;
        const palm = this.sphere(.06, side * .4, -.035, .0, colors.rosa.skin, this.hands, 12); palm.scale.set(.85, .5, 1.25);
        const tip = new T.Mesh(thumb, this.material(colors.rosa.skin)); tip.position.set(side * .385, .055, .06); tip.rotation.set(Math.PI / 2, 0, side * .5); this.hands.add(tip);
        // Fingers curl under and around the rim; only their tips show above it.
        for (const dz of [-.05, -.015, .02]) {
          const finger = new T.Mesh(thumb, this.material(colors.rosa.skin)); finger.position.set(side * .425, .035, dz); finger.rotation.set(0, 0, side * -.35); this.hands.add(finger);
        }
      }
      this.hands.traverse(mesh => { mesh.castShadow = false; });
      this.cylinder(.43, .025, 0, .025, 0, this.material('#a4b19a', .3, .6), this.hands, 32);
      const edge = this.ring(.42, .014, 0, .045, 0, '#d8d7bd', this.hands); edge.rotation.x = Math.PI / 2;
      this.heldFood = new Map();
      for (const id of ['window', 'booth', 'regular']) { const food = this.food(id); food.position.y = .045; food.visible = false; this.hands.add(food); this.heldFood.set(id, food); }
      this.hands.visible = false;
    }
    buildAmbience() {
      this.ambience = Ambience ? new Ambience(this) : null;
      if (!this.ambience) return;
      const steam = (parent, x, y, z, options) => this.ambience.steamOver(parent, x, y, z, options);
      steam(this.foodGroups.get('window'), 0, .14, 0, { count: 4 });
      steam(this.foodGroups.get('regular'), -.03, .2, 0, { count: 3, size: .08 });
      steam(this.foodGroups.get('booth'), 0, .08, 0, { count: 2, size: .09, height: .22 });
      steam(this.heldFood.get('window'), 0, .14, 0, { count: 3, height: .22 });
      steam(this.heldFood.get('regular'), -.03, .2, 0, { count: 2, size: .07, height: .2 });
      for (const x of [-4.2, -3.65]) steam(this.scene, x, 1.12, -4.47, { count: 4, size: .2, height: .7, speed: .22 });
    }
    buildMirror() {
      const p = this.at(458, 149, 1.54);
      for (const x of [-.58, .58]) this.box(.065, 1.80, .075, p.x + x, p.y, p.z, this.material('#b08c4f', .3, .6));
      for (const y of [-.87, .87]) this.box(1.22, .065, .075, p.x, p.y + y, p.z, this.material('#b08c4f', .3, .6));
      this.mirror = new T.Reflector(new T.PlaneGeometry(1.1, 1.70), { color: 0xb3c3bb, textureWidth: 512, textureHeight: 512, clipBias: .003, multisample: 0 });
      this.mirror.position.copy(p); this.scene.add(this.mirror); this.interactive(this.mirror, 'mirror');
      const reflect = this.mirror.onBeforeRender, self = this;
      this.mirrorReady = false;
      this.mirror.onBeforeRender = function (renderer, scene, camera) {
        const close = camera.position.distanceTo(this.position) < 5;
        if (self.mirrorReady && !close) return;
        const oldHands = self.hands.visible;
        self.playerBody.visible = true; self.hands.visible = false;
        reflect.call(this, renderer, scene, camera);
        self.playerBody.visible = false; self.hands.visible = oldHands; self.mirrorReady = true;
      };
    }
    installControls() {
      this.canvas.style.touchAction = 'none';
      document.addEventListener('keydown', event => {
        if (!this.active || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
        const key = event.key.toLowerCase();
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright', 'pageup', 'pagedown'].includes(key)) {
          event.preventDefault(); this.keys.add(key); this.path = []; this.autoInteract = false;
        }
        if (key === 'e' && !event.repeat) { event.preventDefault(); this.interact(); }
      });
      document.addEventListener('keyup', event => this.keys.delete(event.key.toLowerCase()));
      window.addEventListener('blur', () => { this.keys.clear(); this.lookDrag = null; });
      document.addEventListener('pointerlockchange', () => {
        if (document.pointerLockElement !== this.canvas && this.active) this.wantPointerLock = false;
        document.getElementById('mouse-look-button')?.setAttribute('aria-pressed', String(document.pointerLockElement === this.canvas));
      });
      document.addEventListener('mousemove', event => {
        if (this.active && document.pointerLockElement === this.canvas) this.look(event.movementX, event.movementY);
      });
      this.canvas.addEventListener('pointerdown', event => {
        if (!this.active) return;
        this.canvas.focus({ preventScroll: true });
        if (event.pointerType === 'touch' || event.button === 2) {
          this.lookDrag = { id: event.pointerId, x: event.clientX, y: event.clientY }; this.canvas.setPointerCapture(event.pointerId);
        } else this.lockMouse();
      });
      this.canvas.addEventListener('contextmenu', event => event.preventDefault());
      this.canvas.addEventListener('pointermove', event => {
        if (!this.active || !this.lookDrag || this.lookDrag.id !== event.pointerId) return;
        this.look(event.clientX - this.lookDrag.x, event.clientY - this.lookDrag.y);
        this.lookDrag.x = event.clientX; this.lookDrag.y = event.clientY;
      });
      const release = () => { this.lookDrag = null; };
      this.canvas.addEventListener('pointerup', release); this.canvas.addEventListener('pointercancel', release);
      document.getElementById('walk-button').addEventListener('click', () => this.walkToGoal(true));
      document.getElementById('interact-button').addEventListener('click', () => this.interact());
      document.getElementById('mouse-look-button')?.addEventListener('click', () => this.lockMouse());
      document.querySelectorAll('[data-move]').forEach(button => {
        const key = button.dataset.move;
        button.addEventListener('pointerdown', event => { event.preventDefault(); if (this.active) { this.keys.add(key); this.path = []; button.setPointerCapture(event.pointerId); } });
        for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(name, () => this.keys.delete(key));
      });
      document.getElementById('sound-button').addEventListener('click', event => {
        this.soundEnabled = !this.soundEnabled;
        if (this.soundEnabled && !this.audio) this.audio = new (window.AudioContext || window.webkitAudioContext)();
        if (this.audio?.state === 'suspended') this.audio.resume();
        event.currentTarget.textContent = this.soundEnabled ? 'Sound on' : 'Sound off';
        event.currentTarget.setAttribute('aria-pressed', String(this.soundEnabled)); if (this.soundEnabled) this.sound('pickup');
      });
    }
    lockMouse() {
      if (!this.active || matchMedia('(pointer: coarse)').matches) return;
      this.wantPointerLock = true;
      if (document.pointerLockElement !== this.canvas) {
        try { const result = this.canvas.requestPointerLock(); result?.catch(() => { this.wantPointerLock = false; }); }
        catch { this.wantPointerLock = false; }
      }
    }
    look(dx, dy) {
      this.yaw -= dx * .0024; this.pitch = Math.max(-1.18, Math.min(1.18, this.pitch - dy * .0024));
      this.path = []; this.autoInteract = false;
    }
    resize() {
      const r = this.canvas.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return;
      this.renderer.setSize(Math.round(r.width), Math.round(r.height), false);
      this.camera.aspect = r.width / r.height; this.camera.updateProjectionMatrix();
    }
    setRole(role, reset = false) {
      const previous = this.role; this.role = role;
      // Authority is examined in the meeting, but the camera never leaves Rosa.
      if (reset && (role === 'rosa' || previous === role)) {
        this.actor.x = 455; this.actor.y = 497; this.yaw = 0; this.pitch = -.035;
      }
      if (previous !== role || reset) { this.path = []; this.keys.clear(); this.autoInteract = false; this.tray = false; }
    }
    setObjective(id, text) {
      this.objective = id && Space.goals[id] ? { ...Space.goals[id], id } : null;
      this.path = []; this.autoInteract = false;
      document.getElementById('world-objective').textContent = text || 'The shift is complete.';
      const walk = document.getElementById('walk-button'), interact = document.getElementById('interact-button');
      walk.hidden = interact.hidden = !this.objective;
      if (this.objective) { walk.textContent = 'Walk to ' + this.objective.name; interact.textContent = 'Interact · E'; }
    }
    setDestinations(ids, primary, text) { this.destinations = ids.filter(id => Space.goals[id]).map(id => ({ ...Space.goals[id], id })); this.setObjective(primary || ids[0] || null, text); }
    free(x, y, radius = 13) { return Space.free(x, y, radius); }
    walkTo(x, y) { if (!this.active) return; this.path = Space.route(this.actor, { x, y }); this.autoInteract = false; this.keys.clear(); }
    walkToGoal(interact = false) { if (!this.active || !this.objective) return; this.walkTo(this.objective.x, this.objective.y); this.autoInteract = interact; }
    go(id) { const target = this.destinations.find(goal => goal.id === id); if (target) { this.objective = target; this.walkToGoal(true); } }
    lookAtGoal(goal) {
      if (!goal) return;
      const aim = this.at(...goal.aim), p = this.at(this.actor.x, this.actor.y, this.eyeHeight);
      this.yaw = Space.angleTo(aim.x - p.x, aim.z - p.z);
      this.pitch = Math.atan2(aim.y - p.y, Math.hypot(aim.x - p.x, aim.z - p.z));
      this.updateCamera();
    }
    focusTarget() {
      this.camera.updateMatrixWorld(); this.raycaster.setFromCamera({ x: 0, y: 0 }, this.camera);
      const hit = this.raycaster.intersectObjects(this.interactables, true).find(hit => hit.distance < 3.4 && hit.object.visible);
      if (!hit) return null;
      let object = hit.object;
      while (object && !object.userData.goalId) object = object.parent;
      const goal = object && this.destinations.find(goal => goal.id === object.userData.goalId);
      return goal ? { goal, distance: hit.distance } : null;
    }
    interact() {
      if (!this.active) return;
      const focus = this.focusTarget();
      const nearby = this.destinations.filter(goal => Math.hypot(this.actor.x - goal.x, this.actor.y - goal.y) <= 55).sort((a, b) => Math.hypot(this.actor.x - a.x, this.actor.y - a.y) - Math.hypot(this.actor.x - b.x, this.actor.y - b.y))[0];
      const target = focus?.goal || nearby;
      if (!target) { this.say('Look at a nearby person or object and press E. The task list can guide you there.'); return; }
      this.objective = target; this.lookAtGoal(target); this.path = []; this.keys.clear();
      this.engaged = this.byGoal.get(target.id) || null; this.onInteract(target.id);
    }
    say(text, duration = 4800) { const element = document.getElementById('world-speech'); element.textContent = text; element.hidden = false; this.speechTimer = duration / 1000; }
    sound(kind) {
      if (!this.soundEnabled || !this.audio) return;
      const start = this.audio.currentTime, notes = kind === 'step' ? [105] : kind === 'tip' ? [660, 880] : kind === 'serve' ? [440, 550] : [580];
      notes.forEach((frequency, index) => {
        const oscillator = this.audio.createOscillator(), gain = this.audio.createGain(), at = start + index * .09;
        oscillator.type = kind === 'step' ? 'sine' : 'triangle'; oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(kind === 'step' ? .02 : .035, at); gain.gain.exponentialRampToValueAtTime(.0001, at + .12);
        oscillator.connect(gain); gain.connect(this.audio.destination); oscillator.start(at); oscillator.stop(at + .13);
      });
    }
    tip(cents) { this.sound('tip'); this.say(`Table settled · $${(cents / 100).toFixed(2)} tip recorded.`, 2600); (this.engaged || []).forEach(model => this.nods.add(model)); }
    resetTables() { this.served.clear(); this.tray = false; }
    updateCamera() {
      const p = this.at(this.actor.x, this.actor.y, this.eyeHeight);
      // Stride-synced bob (two dips per stride) with a slight side roll.
      const bob = Math.sin(this.stepPhase * 2) * .012 * this.bobAmount, roll = Math.sin(this.stepPhase) * .004 * this.bobAmount;
      this.camera.position.set(p.x, p.y + bob, p.z); this.camera.rotation.set(this.pitch, this.yaw, roll, 'YXZ'); this.camera.updateMatrixWorld();
      this.playerBody.position.set(p.x, 0, p.z); this.playerBody.rotation.y = this.yaw + Math.PI;
    }
    update(dt) {
      this.time += dt;
      if (this.speechTimer > 0 && (this.speechTimer -= dt) <= 0) document.getElementById('world-speech').hidden = true;
      let dx = 0, dy = 0;
      if (this.active) {
        this.yaw += (Number(this.keys.has('arrowleft')) - Number(this.keys.has('arrowright'))) * dt * 1.7;
        this.pitch = Math.max(-1.18, Math.min(1.18, this.pitch + (Number(this.keys.has('pageup')) - Number(this.keys.has('pagedown'))) * dt));
        const forward = Number(this.keys.has('w') || this.keys.has('arrowup')) - Number(this.keys.has('s') || this.keys.has('arrowdown'));
        const right = Number(this.keys.has('d')) - Number(this.keys.has('a'));
        if (forward || right) { const movement = Space.movement(this.yaw, forward, right); dx = movement.x; dy = movement.y; }
        else if (this.path.length) {
          const point = this.path[0], distance = Math.hypot(point.x - this.actor.x, point.y - this.actor.y);
          if (distance < 4) { this.actor.x = point.x; this.actor.y = point.y; this.path.shift(); }
          else {
            dx = (point.x - this.actor.x) / distance; dy = (point.y - this.actor.y) / distance;
            this.yaw += Space.shortestAngle(this.yaw, Space.angleTo(dx, dy)) * Math.min(1, dt * 9);
            this.pitch += (-.025 - this.pitch) * Math.min(1, dt * 5);
          }
        }
      }
      this.actor.moving = Boolean(dx || dy);
      const speed = this.path.length ? 195 * (this.assistScale || 1) : 140;
      if (this.free(this.actor.x + dx * speed * dt, this.actor.y)) this.actor.x += dx * speed * dt;
      if (this.free(this.actor.x, this.actor.y + dy * speed * dt)) this.actor.y += dy * speed * dt;
      if (this.actor.moving) this.stepPhase += dt * (this.path.length ? 11 : 9);
      this.bobAmount += ((this.actor.moving && !this.reduced ? 1 : 0) - this.bobAmount) * (1 - Math.exp(-10 * dt));
      const step = Math.floor(this.stepPhase / Math.PI);
      if (step !== this.lastStep) { this.lastStep = step; if (this.actor.moving) this.sound('step'); }
      this.updateCamera();
      if (this.autoInteract && !this.path.length) { this.autoInteract = false; this.lookAtGoal(this.objective); this.interact(); }
      this.moveManager(dt);
      this.animatePeople(dt);
      this.updateTray(dt);
      this.updateServed(dt);
      if (!this.reduced) this.pendants.forEach((lamp, i) => { lamp.rotation.z = Math.sin(this.time * .55 + i * 1.7) * .012; lamp.rotation.x = Math.sin(this.time * .41 + i) * .008; });
      this.ambience?.update(dt, this.reduced);
      const label = this.planLabel || 'LOOK POLISHED';
      if (label !== this.lastMemo) {
        const old = this.memo.mesh.material.map;
        this.memo.mesh.material.map = this.labelTexture(label === 'MAKEUP OPTIONAL' ? ['MAKEUP IS OPTIONAL', 'Your work is what counts', 'A workplace commitment', 'Read the staff memo'] : ['FRONT OF HOUSE', label === 'LOOK POLISHED' ? 'Polished and welcoming' : label, 'What can staff rely on?', 'Read the staff memo']);
        this.memo.mesh.material.needsUpdate = true; old.dispose();
        if (this.lastMemo) this.signPulses.set(this.memo.mesh.material, 1); this.lastMemo = label;
      }
      if (this.coverScheduled !== this.lastRoster) {
        const old = this.roster.mesh.material.map;
        this.roster.mesh.material.map = this.labelTexture(['STAFF COVER', this.coverScheduled ? 'Manager on the floor' : 'No cover assigned', this.coverScheduled ? 'Availability scheduled' : 'Ask what is missing', 'Inspect the roster'], { background: '#254638', ink: '#eadab5' });
        this.roster.mesh.material.needsUpdate = true; old.dispose();
        if (this.lastRoster !== null) this.signPulses.set(this.roster.mesh.material, 1); this.lastRoster = this.coverScheduled;
      }
      // A changed policy or roster glows briefly so the posted change is noticed.
      for (const [material, pulse] of this.signPulses) {
        const next = pulse - dt / 1.8;
        material.emissive.set('#e1bc77'); material.emissiveIntensity = Math.max(0, next) * .55 * (.75 + .25 * Math.cos(this.time * 6));
        if (next <= 0) { material.emissiveIntensity = 0; this.signPulses.delete(material); } else this.signPulses.set(material, next);
      }
      this.goalRing.visible = Boolean(this.active && this.objective);
      if (this.objective) {
        const p = this.at(this.objective.x, this.objective.y, .012), pulse = this.reduced ? 0 : Math.sin(this.time * 3.2);
        this.goalRing.position.set(p.x, p.y, p.z); this.goalRing.scale.setScalar(1 + pulse * .12); this.goalRing.material.opacity = .72 + pulse * .2;
      }
      const focus = this.active ? this.focusTarget() : null;
      const hint = document.getElementById('aim-hint'), reticle = document.getElementById('reticle');
      const message = focus ? `E · ${focus.goal.label}` : this.active ? 'Look around · E to interact nearby' : '';
      if (hint && hint.textContent !== message) hint.textContent = message;
      reticle?.classList.toggle('focused', Boolean(focus));
    }
    moveManager(dt) {
      const target = this.managerSupport ? (this.supportTarget || { x: 615, y: 355 }) : { x: 852, y: 365 };
      const distance = Math.hypot(target.x - this.managerNPC.x, target.y - this.managerNPC.y);
      this.managerWalking = distance > 1;
      if (this.managerWalking) {
        this.managerNPC.x += (target.x - this.managerNPC.x) / distance * Math.min(distance, dt * 105);
        this.managerNPC.y += (target.y - this.managerNPC.y) / distance * Math.min(distance, dt * 105);
        this.managerPhase += dt * 8.5;
        const heading = Math.atan2(target.x - this.managerNPC.x, target.y - this.managerNPC.y), model = this.managerModel;
        model.rotation.y += Space.shortestAngle(model.rotation.y, heading) * (1 - Math.exp(-9 * dt));
      }
      this.place(this.managerModel, this.managerNPC.x, this.managerNPC.y);
    }
    nearestOfType(type) {
      let best = null, bestDistance = 6;
      for (const model of this.npcs) {
        if (model.userData.type !== type) continue;
        const distance = model.position.distanceTo(this.camera.position);
        if (distance < bestDistance) { best = model; bestDistance = distance; }
      }
      return best;
    }
    animatePeople(dt) {
      const time = this.time, still = this.reduced, cam = this.camera.position, ease = rate => 1 - Math.exp(-rate * dt);
      const speaking = this.speech && time < this.speech.until ? this.speech : null;
      const speaker = speaking ? this.nearestOfType(speaking.type) : null;
      const engaged = this.active ? null : (this.engaged || (this.role === 'manager' ? [this.managerModel] : null));
      for (const model of this.npcs) {
        const d = model.userData, headY = d.seated ? 1.26 : 1.56;
        const dx = cam.x - model.position.x, dz = cam.z - model.position.z, flat = Math.hypot(dx, dz);
        const withRosa = Boolean(engaged?.includes(model)) || model === speaker;
        const walking = model === this.managerModel && this.managerWalking;
        // Standing staff turn their whole body toward Rosa when she is close.
        if (!d.seated && d.type !== 'chef' && !walking) {
          const face = withRosa || flat < 3.2 ? Math.atan2(dx, dz) : d.homeYaw;
          model.rotation.y += Space.shortestAngle(model.rotation.y, face) * ease(withRosa ? 4 : 2);
        }
        let look = null;
        if (withRosa || flat < 2.4) look = cam;
        else if (d.partner) look = { x: d.partner.position.x, y: 1.26, z: d.partner.position.z };
        let lookYaw = 0, lookPitch = d.type === 'chef' ? .38 : d.type === 'regular' && !this.served.has('regular') ? .28 : 0;
        if (look) {
          const tx = look.x - model.position.x, tz = look.z - model.position.z;
          lookYaw = Space.shortestAngle(model.rotation.y, Math.atan2(tx, tz));
          lookPitch = Math.atan2(headY - look.y, Math.hypot(tx, tz));
        }
        // Diners chat with each other in turns until Rosa joins the conversation.
        let talk = model === speaker;
        if (!talk && !withRosa && d.partner && !speaker) {
          const beat = (time + d.pairSeed * 3) % 7.2;
          talk = (beat < 3.6 ? 0 : 1) === d.pairIndex && beat % 3.6 < 2.6;
        }
        let gesture = null;
        if (talk) gesture = 'talk';
        else if (d.seated && this.served.has(d.goal) && !withRosa) gesture = 'eat';
        else if (d.type === 'chef') gesture = 'chop';
        else if (d.type === 'manager' && !walking) gesture = 'ready';
        Cast.animate(model, dt, time, { still, walk: walking, phase: this.managerPhase, talk, gesture, lookYaw, lookPitch, nod: this.nods.has(model) });
      }
      this.nods.clear();
      const body = this.playerBody;
      body.userData.lip.material.color.set(this.makeup ? '#a84749' : '#9c6752');
      Cast.animate(body, dt, time, { still, walk: this.actor.moving, phase: this.stepPhase, talk: speaking?.type === 'rosa',
        gesture: this.trayLift > .5 ? 'tray' : null, lookYaw: 0, lookPitch: clamp(-this.pitch * .6, -.35, .4) });
    }
    updateTray(dt) {
      const ease = rate => this.reduced ? 1 : 1 - Math.exp(-rate * dt);
      this.trayLift += ((this.tray ? 1 : 0) - this.trayLift) * ease(11);
      const lift = 1 - Math.pow(1 - this.trayLift, 3), yawSpeed = Space.shortestAngle(this.prevYaw, this.yaw) / Math.max(dt, .001);
      this.prevYaw = this.yaw;
      this.trayTilt += ((this.reduced ? 0 : clamp(-yawSpeed * .03, -.09, .09)) - this.trayTilt) * ease(8);
      this.hands.visible = this.trayLift > .02; this.reflectedTray.visible = Boolean(this.tray);
      const swayX = Math.sin(this.stepPhase) * .008 * this.bobAmount, swayY = Math.sin(this.stepPhase * 2) * .01 * this.bobAmount;
      this.hands.position.set(swayX, -.39 - (1 - lift) * .34 + swayY, -.77);
      this.hands.rotation.set((1 - lift) * .4, 0, this.trayTilt);
      for (const [id, food] of this.heldFood) food.visible = this.trayId === id;
    }
    updateServed(dt) {
      for (const id of this.served) if (!this.prevServed.has(id)) {
        this.serveTimers.set(id, 0); (this.byGoal.get(id) || []).forEach(model => this.nods.add(model));
      }
      this.prevServed = new Set(this.served);
      for (const [id, food] of this.foodGroups) {
        food.visible = this.served.has(id);
        if (!this.serveTimers.has(id)) continue;
        const t = this.serveTimers.get(id) + dt, e = this.reduced ? 1 : 1 - Math.pow(1 - Math.min(1, t / .45), 3);
        food.position.y = .95 + (1 - e) * .07; food.scale.setScalar(.92 + .08 * e);
        if (e >= 1) this.serveTimers.delete(id); else this.serveTimers.set(id, t);
      }
    }
    draw() { this.renderer.render(this.scene, this.camera); this.draws++; }
    frame(now) {
      const dt = Math.min((now - this.last) / 1000, .05); this.last = now;
      if (document.visibilityState === 'visible') {
        this.update(dt);
        if (now - this.lastDraw >= 30) { this.draw(); this.lastDraw = now; }
      }
      requestAnimationFrame(this.frame);
    }
    portrait(canvas, type = 'rosa') {
      type = colors[type] ? type : 'rosa';
      // Each rendered dialogue names its speaker; that character speaks in the room.
      if (type !== this.speech?.type || this.time - this.speech.at > .5) this.speech = { type, at: this.time, until: this.time + 2.8 };
      const key = type + (type === 'rosa' && this.makeup ? '-makeup' : '');
      if (!this.portraits.has(key)) {
        const scene = new T.Scene(); scene.background = new T.Color('#d8dfc8');
        scene.add(new T.HemisphereLight('#fff0d2', '#79816c', 2.4));
        const light = new T.DirectionalLight('#ffe7c3', 2); light.position.set(-2, 3, 4); scene.add(light);
        const person = this.character(type); if (this.makeup && type === 'rosa') person.userData.lip.material.color.set('#a84749'); scene.add(person);
        const camera = new T.OrthographicCamera(-.48, .48, .52, -.44, .1, 10); camera.position.set(0, 1.48, 3); camera.lookAt(0, 1.38, 0);
        const target = new T.WebGLRenderTarget(192, 192), pixels = new Uint8Array(192 * 192 * 4), previous = this.renderer.getRenderTarget();
        target.texture.colorSpace = T.SRGBColorSpace;
        this.renderer.setRenderTarget(target); this.renderer.render(scene, camera); this.renderer.readRenderTargetPixels(target, 0, 0, 192, 192, pixels); this.renderer.setRenderTarget(previous);
        const image = document.createElement('canvas'); image.width = image.height = 192; const ctx = image.getContext('2d'), data = ctx.createImageData(192, 192);
        for (let y = 0; y < 192; y++) data.data.set(pixels.subarray((191 - y) * 768, (192 - y) * 768), y * 768);
        ctx.putImageData(data, 0, 0); target.dispose(); this.portraits.set(key, image);
      }
      const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(this.portraits.get(key), 0, 0, canvas.width, canvas.height);
    }
    snapshot() {
      return { role: this.role, perspective: 'rosa', renderer: 'webgl-3d', is3D: true, x: this.actor.x, y: this.actor.y,
        eyeHeight: this.eyeHeight, yaw: this.yaw, pitch: this.pitch, camera: { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z },
        cameraMatrix: this.camera.matrixWorld.toArray(), viewMatrix: this.camera.matrixWorldInverse.toArray(),
        manager: { x: this.managerNPC.x, y: this.managerNPC.y, world: this.managerModel.position.toArray() },
        objective: this.objective?.name || null, tray: this.tray, served: [...this.served], moving: this.actor.moving,
        pointerLocked: document.pointerLockElement === this.canvas, triangles: this.renderer.info.render.triangles, draws: this.draws,
        animationTime: this.time, lastFrame: this.last, lastDraw: this.lastDraw };
    }
  }
  window.RestaurantGame = class {
    constructor(canvas, onInteract) {
      try { return new FirstPersonRestaurant(canvas, onInteract); }
      catch (error) {
        console.warn('First-person WebGL could not initialize; the accessible classic renderer remains available.', error);
        const replacement = canvas.cloneNode(false); canvas.replaceWith(replacement);
        const fallback = new Classic(replacement, onInteract);
        document.getElementById('camera-fallback').hidden = false;
        return fallback;
      }
    }
  };
})();
