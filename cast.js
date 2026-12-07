/* The restaurant cast: original articulated mesh characters and their motion.
   Each person has hip/knee and shoulder/elbow joints, blinking eyes, brows,
   a speaking mouth, and a distinct hairstyle. `animate` turns a small state
   description (walking, speaking, gesture, gaze) into joint motion. */
(function () {
  'use strict';
  const palettes = {
    rosa: { skin: '#d6a075', hair: '#3e2926', iris: '#3a271c', shirt: '#eee3c9', apron: '#355e4b', pants: '#293a3a', shoes: '#2b2724', hairStyle: 'bun', sleeves: 'short' },
    manager: { skin: '#ac754f', hair: '#242a2a', iris: '#2a211b', shirt: '#e5e5d4', apron: '#526e7b', pants: '#344044', shoes: '#231f1c', hairStyle: 'part', sleeves: 'long', badge: true },
    maya: { skin: '#b5815d', hair: '#242a29', iris: '#2c1f17', shirt: '#d4aa7e', apron: '#766276', pants: '#3d4146', shoes: '#2a2624', hairStyle: 'ponytail', sleeves: 'short' },
    guest1: { skin: '#e4b78d', hair: '#90704b', iris: '#4a5a3a', shirt: '#a66145', apron: null, pants: '#4d4847', shoes: '#3a2f28', hairStyle: 'curls', sleeves: 'long' },
    guest2: { skin: '#b77e59', hair: '#242a2c', iris: '#2b2019', shirt: '#5d7e84', apron: null, pants: '#384448', shoes: '#262626', hairStyle: 'bob', sleeves: 'long' },
    regular: { skin: '#d4a784', hair: '#bfc1b5', iris: '#4b5560', shirt: '#927151', apron: null, pants: '#4a4c44', shoes: '#3b332b', hairStyle: 'band', sleeves: 'long', glasses: true, mustache: true },
    chef: { skin: '#c48c65', hair: '#35302b', iris: '#2d2119', shirt: '#f3ead7', apron: '#dcd3bc', pants: '#303a36', shoes: '#252523', hairStyle: 'chef', sleeves: 'long' }
  };
  const smooth = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  function create(kit, type, options = {}) {
    const T = kit.T, p = { ...(palettes[type] || palettes.rosa), ...(options.override || {}) };
    const seated = Boolean(options.seated);
    const geo = (key, make) => { if (!kit.geometries.has(key)) kit.geometries.set(key, make()); return kit.geometries.get(key); };
    const mat = (color, roughness = .8) => typeof color === 'string' ? kit.material(color, roughness, 0) : color;
    const add = (geometry, color, parent, pos, scale, rot, shadow = true) => {
      const mesh = new T.Mesh(geometry, mat(color));
      if (pos) mesh.position.set(...pos); if (scale) mesh.scale.set(...scale); if (rot) mesh.rotation.set(...rot);
      mesh.castShadow = shadow; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    };
    const sphere = (r, seg = 14) => geo(`cast-s-${r}-${seg}`, () => new T.SphereGeometry(r, seg, Math.max(8, seg - 4)));
    const capsule = (r, len, seg = 10) => geo(`cast-c-${r}-${len}-${seg}`, () => new T.CapsuleGeometry(r, len, 4, seg));
    const cyl = (rt, rb, h, seg = 16) => geo(`cast-y-${rt}-${rb}-${h}-${seg}`, () => new T.CylinderGeometry(rt, rb, h, seg));
    const cube = () => geo('cast-box', () => new T.BoxGeometry(1, 1, 1));
    const torus = (r, tube) => geo(`cast-t-${r}-${tube}`, () => new T.TorusGeometry(r, tube, 6, 20));
    const shell = (key, make) => geo(`cast-h-${key}`, make);
    const doubleSided = color => {
      const key = `${color}|hair-ds`;
      if (!kit.materials.has(key)) kit.materials.set(key, new T.MeshStandardMaterial({ color, roughness: .62, side: T.DoubleSide }));
      return kit.materials.get(key);
    };
    const basic = color => {
      const key = `${color}|basic`;
      if (!kit.materials.has(key)) kit.materials.set(key, new T.MeshBasicMaterial({ color }));
      return kit.materials.get(key);
    };
    const hair = kit.material(p.hair, .62, 0);
    const blush = '#' + new T.Color(p.skin).lerp(new T.Color('#c9705f'), .12).getHexString();

    const root = new T.Group(), body = new T.Group();
    root.add(body); body.position.y = seated ? -.30 : 0;

    // Legs: hip and knee joints. Seated legs fold at both joints.
    const legs = [];
    for (const side of [-1, 1]) {
      const hip = new T.Group(); hip.position.set(side * .1, .8, 0); body.add(hip);
      add(capsule(.078, .26), p.pants, hip, [0, -.19, 0]);
      const knee = new T.Group(); knee.position.y = -.38; hip.add(knee);
      add(capsule(.066, .28), p.pants, knee, [0, -.18, 0]);
      add(cube(), p.shoes, knee, [0, -.375, .045], [.15, .075, .27]);
      if (seated) { hip.rotation.x = -1.45; knee.rotation.x = 1.45; }
      legs.push({ hip, knee, side });
    }

    // Torso: a tapered oval trunk with rounded shoulders instead of a box.
    add(cyl(.2, .19, .16), p.pants, body, [0, .84, 0], [1, 1, .7]);
    add(cyl(.235, .195, .5), p.shirt, body, [0, 1.08, 0], [1, 1, .62]);
    add(sphere(.235, 16), p.shirt, body, [0, 1.33, 0], [1, .34, .62]);
    for (const side of [-1, 1]) add(sphere(.085), p.shirt, body, [side * .215, 1.27, 0], [1, .9, .9]);
    add(cyl(.085, .1, .05), p.shirt, body, [0, 1.36, 0]);
    add(cyl(.056, .062, .16), p.skin, body, [0, 1.42, 0]);
    if (p.apron) {
      add(cube(), p.apron, body, [0, 1.07, .136], [.3, .32, .02], [-.05, 0, 0]);
      add(cube(), p.apron, body, [0, .74, .142], [.38, .38, .02]);
      add(cyl(.205, .205, .045), p.apron, body, [0, .9, 0], [1, 1, .68]);
      for (const side of [-1, 1]) add(cube(), p.apron, body, [side * .12, 1.28, .09], [.04, .17, .015], [-.62, 0, 0]);
      add(cube(), '#b6c1a4', body, [0, .8, .155], [.22, .085, .012]);
    }
    if (p.badge) add(cube(), kit.material('#d7b56b', .3, .6), body, [.11, 1.16, .15], [.075, .032, .012], null, false);

    // Arms: shoulder and elbow joints so people can gesture, eat, and carry.
    const arms = [];
    for (const side of [-1, 1]) {
      const shoulder = new T.Group(); shoulder.position.set(side * .25, 1.26, 0); shoulder.rotation.z = side * .09; body.add(shoulder);
      add(capsule(.066, .16), p.shirt, shoulder, [0, -.13, 0]);
      const elbow = new T.Group(); elbow.position.y = -.27; shoulder.add(elbow);
      add(capsule(.052, .17), p.sleeves === 'long' ? p.shirt : p.skin, elbow, [0, -.12, 0]);
      if (p.sleeves === 'short') add(cyl(.07, .07, .05), p.shirt, shoulder, [0, -.245, 0]);
      const hand = new T.Group(); hand.position.y = -.26; elbow.add(hand);
      add(sphere(.055, 10), p.skin, hand, [0, -.03, .005], [.75, 1.05, .55]);
      add(capsule(.017, .03, 6), p.skin, hand, [side * -.035, -.01, .03], null, [.5, 0, side * .5], false);
      arms.push({ shoulder, elbow, hand, side });
    }

    // Head: skull plus a softer jaw, so faces read as faces at close range.
    const head = new T.Group(); head.position.y = 1.56; body.add(head);
    add(sphere(.165, 20), p.skin, head, [0, .01, 0], [.92, 1.06, .98]);
    add(sphere(.125, 16), p.skin, head, [0, -.065, .025], [.95, .85, .95]);
    for (const side of [-1, 1]) {
      add(sphere(.034, 8), p.skin, head, [side * .152, -.005, 0], [.45, 1, .75], null, false);
      add(sphere(.026, 8), blush, head, [side * .084, -.038, .122], [1, .6, .4], null, false);
    }
    add(sphere(.024, 10), p.skin, head, [0, -.02, .162], [.8, 1, 1.15], null, false);
    const eyes = [], brows = [];
    for (const side of [-1, 1]) {
      const eye = new T.Group(); eye.position.set(side * .058, .02, 0); head.add(eye);
      add(sphere(.023, 12), '#ece8da', eye, [0, 0, .141], [1, .8, .5], null, false);
      const iris = add(sphere(.0135, 10), p.iris, eye, [0, -.001, .151], [1, 1, .4], null, false);
      add(sphere(.0035, 6), basic('#fffaf0'), iris, [.004, .005, .014], [1, 1, 1], null, false);
      add(cube(), p.hair, eye, [0, .017, .147], [.05, .007, .01], [0, 0, side * -.12], false);
      eyes.push({ group: eye, iris });
      const brow = add(cube(), p.hair, head, [side * .058, .068, .146], [.056, .011, .014], [0, 0, side * -.1], false);
      brows.push(brow);
    }
    const lipMaterial = kit.material('#9c6752').clone();
    const mouth = new T.Group(); mouth.position.set(0, -.085, .141); head.add(mouth);
    const inner = add(cube(), '#4b2622', mouth, [0, -.001, -.004], [.044, .01, .008], null, false);
    const upper = add(cube(), lipMaterial, mouth, [0, .005, 0], [.056, .011, .014], null, false);
    const lower = add(cube(), lipMaterial, mouth, [0, -.006, 0], [.05, .012, .014], null, false);

    // Hairstyles: a hairline cap (never a slab across the forehead) plus a silhouette.
    const capGeo = theta => shell(`cap-${theta}`, () => new T.SphereGeometry(.172, 22, 12, 0, Math.PI * 2, 0, theta));
    const cap = (theta = 1.45, tilt = -.35) => add(capGeo(theta), hair, head, [0, .016, -.006], [.93, 1.03, .99], [tilt, 0, 0]);
    let ponytail = null;
    switch (p.hairStyle) {
      case 'bun':
        cap();
        add(sphere(.072), hair, head, [0, -.03, -.18]);
        add(torus(.04, .011), p.apron || '#355e4b', head, [0, -.03, -.135], [1, 1, 1], [0, 0, 0], false);
        add(sphere(.07), hair, head, [-.055, .118, .1], [1.5, .45, .75], [.3, 0, .35], false);
        add(capsule(.016, .1, 6), hair, head, [.142, -.03, .06], null, [.1, 0, .08], false);
        break;
      case 'ponytail': {
        cap();
        ponytail = new T.Group(); ponytail.position.set(0, .07, -.165); ponytail.rotation.x = .35; head.add(ponytail);
        add(torus(.032, .01), '#b85d3f', ponytail, [0, -.01, 0], null, [Math.PI / 2, 0, 0], false);
        add(capsule(.042, .2), hair, ponytail, [0, -.14, -.01], [1, 1, .8]);
        add(sphere(.06), hair, head, [.05, .12, .1], [1.5, .42, .7], [.3, 0, -.3], false);
        break;
      }
      case 'part':
        cap(1.42, -.3);
        add(sphere(.08), hair, head, [.035, .145, .05], [1.6, .38, 1.3], null, false);
        for (const side of [-1, 1]) add(cube(), hair, head, [side * .146, .025, .02], [.018, .06, .04], null, false);
        break;
      case 'curls':
        cap(1.5, -.3);
        for (let i = 0; i < 11; i++) {
          const a = i / 11 * Math.PI * 2, front = Math.cos(a - Math.PI / 2) > .55;
          add(sphere(.052, 8), hair, head, [Math.cos(a) * .135, (front ? .14 : .08) + (i % 2) * .03, Math.sin(a) * .13 - .02], null, null, false);
        }
        break;
      case 'bob': {
        cap(1.4, -.25);
        const open = .95, bob = shell('bob', () => new T.SphereGeometry(.186, 20, 10, Math.PI / 2 + open, Math.PI * 2 - open * 2, .4, 1.6));
        add(bob, doubleSided(p.hair), head, [0, 0, -.01], [.95, 1.02, .98]);
        add(sphere(.07), hair, head, [0, .115, .11], [2.0, .42, .7], [.25, 0, 0], false);
        break;
      }
      case 'band': {
        const band = shell('band', () => new T.SphereGeometry(.172, 20, 6, Math.PI / 2 + .75, Math.PI * 2 - 1.5, 1.05, .75));
        add(band, doubleSided(p.hair), head, [0, .01, 0], [.95, 1.06, 1]);
        break;
      }
      case 'chef':
        cap(1.3, -.2);
        add(cyl(.155, .155, .045), '#e6dcc6', head, [0, .135, 0]);
        add(cyl(.15, .16, .12), '#eee7d5', head, [0, .2, 0]);
        for (const x of [-.09, 0, .09]) add(sphere(.095, 10), '#f3ecda', head, [x, .29, x === 0 ? .02 : -.02]);
        break;
      default: cap();
    }
    if (p.glasses) {
      for (const side of [-1, 1]) add(torus(.03, .0045), kit.material('#6c735f', .3, .6), head, [side * .058, .02, .168], null, null, false);
      add(cube(), kit.material('#7c826d', .3, .6), head, [0, .024, .17], [.03, .006, .008], null, false);
    }
    if (p.mustache) add(sphere(.04, 10), hair, head, [0, -.062, .148], [1.1, .3, .5], null, false);

    root.userData = { type, seated, body, head, arms, legs, eyes, brows, lip: upper, lips: { upper, lower, inner }, ponytail, baseY: body.position.y };
    return root;
  }

  function armPose(gesture, seated, side, time, seed, still) {
    const right = side > 0, wob = still ? 0 : 1;
    const rest = seated ? { s: -.35, e: -.9, z: 0 } : { s: 0, e: -.12, z: 0 };
    switch (gesture) {
      case 'talk':
        if (!right) return seated ? rest : { s: -.12, e: -.35, z: 0 };
        return seated
          ? { s: -1.2, e: -1.0 + Math.sin(time * 3.1 + seed) * .22 * wob, z: .05 }
          : { s: -.48 + Math.sin(time * 2.3 + seed) * .08 * wob, e: -1.15 + Math.sin(time * 3.1 + seed) * .24 * wob, z: .1 };
      case 'eat': {
        if (!right) return rest;
        const cycle = (time + seed * 3) % 5.5, up = still ? 0 : smooth(cycle, 0, .6) - smooth(cycle, 1.7, 2.3);
        return { s: -1.2 - .05 * up, e: -1.0 - 1.1 * up, z: .04 };
      }
      case 'tray': return { s: -.35, e: -1.25, z: -.05 };
      case 'chop':
        if (!right) return { s: -.45, e: -1.25, z: -.1 };
        return { s: -.55, e: -1.3 - Math.abs(Math.sin(time * 7 + seed)) * .38 * wob, z: .05 };
      case 'ready': return { s: -.28, e: -1.05, z: -.14 };
      default: return rest;
    }
  }

  /* state: { still, walk (0|1), phase, talk, gesture, lookYaw, lookPitch, nod } */
  function animate(model, dt, time, state) {
    const d = model.userData;
    const a = d.anim || (d.anim = {
      seed: Math.random() * 10, blink: 0, nextBlink: .5 + Math.random() * 3, open: 0, yaw: 0, pitch: 0,
      walk: 0, nod: 0, arms: d.arms.map(() => ({ s: 0, e: -.12, z: 0 }))
    });
    const ease = rate => 1 - Math.exp(-rate * dt), still = Boolean(state.still);
    if (state.nod) a.nod = 1;

    // Blink every few seconds, sometimes twice.
    a.nextBlink -= dt;
    if (a.nextBlink <= 0) { a.blink = .15; a.nextBlink = Math.random() < .18 ? .26 : 2.2 + Math.random() * 3.6; }
    let lid = 1;
    if (a.blink > 0) { a.blink -= dt; lid = Math.max(.08, Math.abs(Math.max(0, a.blink) / .075 - 1)); }
    d.eyes.forEach(eye => { eye.group.scale.y = lid; });

    // Speech: irregular syllables rather than a metronome flap.
    const syllable = clamp(Math.sin(time * 13 + a.seed) * .55 + Math.sin(time * 7.3 + a.seed * 2) * .5 + .15, 0, 1);
    a.open += ((state.talk ? syllable : 0) - a.open) * ease(24);
    d.lips.lower.position.y = -.006 - a.open * .016;
    d.lips.inner.scale.y = .01 + a.open * .024; d.lips.inner.position.y = -.001 - a.open * .008;
    const lift = state.talk && !still ? Math.max(0, Math.sin(time * 2.1 + a.seed)) * .005 : 0;
    d.brows.forEach(brow => { brow.position.y = .068 + lift - (lid < .5 ? .002 : 0); });

    // Gaze: the head leads, eyes flick, and idle heads drift.
    const drift = still ? 0 : Math.sin(time * .37 + a.seed) * .06;
    a.yaw += (clamp(wrap(state.lookYaw || 0) + drift, -.75, .75) - a.yaw) * ease(5);
    a.pitch += (clamp(state.lookPitch || 0, -.35, .4) - a.pitch) * ease(5);
    if (a.nod > 0) a.nod = Math.max(0, a.nod - dt * 1.4);
    const nod = Math.sin((1 - a.nod) * Math.PI * 3) * .13 * a.nod;
    d.head.rotation.set(a.pitch + nod, a.yaw, 0);
    const glance = still ? 0 : (Math.floor(time * .7 + a.seed) % 3 === 0 ? .003 : 0);
    d.eyes.forEach(eye => { eye.iris.position.x = clamp(a.yaw * .006, -.005, .005) + glance; });

    // Walk cycle: opposite arm/leg swing, knee lift on the swing leg, stride bob.
    a.walk += ((state.walk ? 1 : 0) - a.walk) * ease(8);
    const w = d.seated ? 0 : a.walk, phase = state.phase || 0;
    d.legs.forEach(leg => {
      if (d.seated) return;
      const ph = phase + (leg.side > 0 ? Math.PI : 0);
      leg.hip.rotation.x = -Math.sin(ph) * .48 * w;
      leg.knee.rotation.x = Math.max(0, Math.cos(ph)) * .85 * w;
    });
    const breathe = still ? 0 : Math.sin(time * 1.6 + a.seed) * .006;
    d.body.position.y = d.baseY + breathe + .022 * w * (Math.abs(Math.cos(phase)) - 1);
    d.body.rotation.z = still || d.seated ? 0 : Math.sin(time * .45 + a.seed) * .012 * (1 - w);

    d.arms.forEach((arm, i) => {
      const target = armPose(state.gesture, d.seated, arm.side, time, a.seed, still), cur = a.arms[i];
      const k = ease(7);
      cur.s += (target.s - cur.s) * k; cur.e += (target.e - cur.e) * k; cur.z += (target.z - cur.z) * k;
      const ph = phase + (arm.side > 0 ? 0 : Math.PI), freeArm = state.gesture ? 0 : 1;
      const sway = still ? 0 : Math.sin(time * .7 + a.seed + i) * .035;
      arm.shoulder.rotation.x = cur.s + Math.sin(ph) * .38 * w * freeArm + sway * (1 - w);
      arm.elbow.rotation.x = cur.e - .25 * w * freeArm;
      arm.shoulder.rotation.z = arm.side * (.09 + cur.z);
    });

    if (d.ponytail) {
      d.ponytail.rotation.x = .35 + (still ? 0 : Math.sin(time * 1.7 + a.seed) * .04 + w * Math.sin(phase * 2) * .14);
      d.ponytail.rotation.z = still ? 0 : Math.sin(time * 1.1 + a.seed) * .06 - a.yaw * .25;
    }
  }

  window.RestaurantCast = { palettes, create, animate };
})();
