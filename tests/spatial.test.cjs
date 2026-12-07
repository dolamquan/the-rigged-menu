const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../spatial.js');

test('logical story locations map to true 3D floor coordinates and back', () => {
  for (const [x, y] of [[455, 497], [458, 184], [610, 466], [812, 365]]) {
    const p = S.world(x, y, 1.64), back = S.logical(p.x, p.z);
    assert.equal(p.y, 1.64); assert.equal(back.x, x); assert.equal(back.y, y);
  }
});
test('first-person walking follows the camera and diagonal movement is normalized', () => {
  assert.deepEqual(S.movement(0, 1, 0), { x: 0, y: -1 });
  const east = S.movement(-Math.PI / 2, 1, 0);
  assert.ok(Math.abs(east.x - 1) < 1e-9 && Math.abs(east.y) < 1e-9);
  const diagonal = S.movement(.7, 1, 1);
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 1e-9);
});
test('walls, tables, chairs, and standing people are physical movement barriers', () => {
  for (const [x, y] of [[0, 300], [950, 300], [450, 150], [450, 560], [210, 270], [736, 262], [736, 442], [354, 417], [852, 365]]) assert.equal(S.free(x, y), false);
  assert.equal(S.free(455, 497), true);
});
test('every interaction has a reachable, unobstructed assisted walking route', () => {
  for (const [id, goal] of Object.entries(S.goals)) {
    assert.ok(S.free(goal.x, goal.y), id + ' must have a clear standing position');
    let previous = { x: 455, y: 497 };
    const route = S.route(previous, goal);
    assert.ok(route.length > 0, id);
    for (const point of route) {
      for (let step = 1; step <= 8; step++) assert.ok(S.free(previous.x + (point.x - previous.x) * step / 8, previous.y + (point.y - previous.y) * step / 8), id + ' route crosses a physical barrier');
      previous = point;
    }
    assert.ok(Math.hypot(previous.x - goal.x, previous.y - goal.y) < 2, id + ' must reach its destination');
  }
});
test('the staff meeting is with the manager while the viewpoint remains Rosa’s', () => {
  assert.equal(S.goals.rosa.name, 'the manager');
  assert.ok(Math.hypot(S.goals.rosa.x - 852, S.goals.rosa.y - 365) < 55);
});
test('camera turns use the short rotation across the wrap boundary', () => {
  assert.ok(Math.abs(S.shortestAngle(Math.PI - .1, -Math.PI + .1) - .2) < 1e-9);
});
