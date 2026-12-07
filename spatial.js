(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RestaurantSpace = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const scale = 64;
  const bounds = { minX: 40, maxX: 920, minY: 170, maxY: 542 };
  const obstacles = [
    { x: 128, y: 210, w: 162, h: 107 },
    { x: 650, y: 198, w: 172, h: 119 },
    { x: 666, y: 382, w: 151, h: 112 },
    { x: 38, y: 350, w: 53, h: 64 },
    { x: 864, y: 438, w: 60, h: 66 },
    { x: 100, y: 494, w: 140, h: 32 }
  ];
  const people = [{ x: 354, y: 417, radius: 15 }, { x: 852, y: 365, radius: 15 }];
  const goals = {
    mirror: { x: 458, y: 184, name: 'the mirror', label: 'Get ready', aim: [458, 150, 1.55] },
    kitchen: { x: 350, y: 190, name: 'the kitchen pass', label: 'Collect an order', aim: [245, 139, 1.1] },
    window: { x: 307, y: 342, name: 'the window table', label: 'Window table', aim: [258, 237, 1.28] },
    booth: { x: 610, y: 320, name: 'the corner booth', label: 'Corner booth', aim: [700, 232, 1.28] },
    regular: { x: 610, y: 466, name: 'the regular', label: 'The regular', aim: [735, 410, 1.28] },
    board: { x: 855, y: 188, name: 'the policy board', label: 'Policy board', aim: [842, 150, 1.5] },
    maya: { x: 310, y: 417, name: 'Maya', label: 'Talk to Maya', aim: [354, 417, 1.5] },
    bench: { x: 145, y: 467, name: 'the staff bench', label: 'Staff break', aim: [172, 499, .9] },
    // This analytical chapter now stays in Rosa's eyes. The identifier is retained
    // for campaign/save compatibility; its physical destination is the manager.
    rosa: { x: 812, y: 365, name: 'the manager', label: 'Staff meeting', aim: [852, 365, 1.5] },
    roster: { x: 615, y: 184, name: 'the staffing roster', label: 'Staffing roster', aim: [615, 150, 1.55] },
    phone: { x: 550, y: 184, name: 'the owner’s phone', label: 'Owner’s phone', aim: [522, 148, 1.4] }
  };
  function world(x, y, height = 0) { return { x: (x - 480) / scale, y: height, z: (y - 360) / scale }; }
  function logical(x, z) { return { x: x * scale + 480, y: z * scale + 360 }; }
  function free(x, y, radius = 13) {
    return Number.isFinite(x) && Number.isFinite(y) && x >= bounds.minX && x <= bounds.maxX && y >= bounds.minY && y <= bounds.maxY &&
      !obstacles.some(o => x > o.x - radius && x < o.x + o.w + radius && y > o.y - radius && y < o.y + o.h + radius) &&
      !people.some(p => Math.hypot(x - p.x, y - p.y) < radius + p.radius);
  }
  function route(start, target) {
    const size = 16, cols = 60, rows = 36;
    const cell = (x, y) => [Math.max(0, Math.min(cols - 1, Math.floor(x / size))), Math.max(0, Math.min(rows - 1, Math.floor(y / size)))];
    const [sx, sy] = cell(start.x, start.y), [tx, ty] = cell(target.x, target.y);
    const key = (x, y) => x + ',' + y;
    const queue = [[sx, sy]], prev = new Map([[key(sx, sy), null]]);
    let closest = [sx, sy], best = Infinity;
    for (let i = 0; i < queue.length; i++) {
      const [cx, cy] = queue[i], distance = Math.hypot(cx - tx, cy - ty);
      if (distance < best) { closest = [cx, cy]; best = distance; }
      if (cx === tx && cy === ty) break;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || prev.has(key(nx, ny)) || !free(nx * size + 8, ny * size + 8)) continue;
        prev.set(key(nx, ny), [cx, cy]); queue.push([nx, ny]);
      }
    }
    const path = [];
    let cursor = closest;
    while (cursor) { path.push({ x: cursor[0] * size + 8, y: cursor[1] * size + 8 }); cursor = prev.get(key(...cursor)); }
    path.reverse();
    // Include the current cell center so the first segment cannot cut a corner.
    if (path.length && Math.hypot(path[0].x - start.x, path[0].y - start.y) < 2) path.shift();
    if (free(target.x, target.y) && best <= 1) path.push({ x: target.x, y: target.y });
    return path;
  }
  function movement(yaw, forward, right) {
    const magnitude = Math.hypot(forward, right) || 1;
    return { x: (-Math.sin(yaw) * forward + Math.cos(yaw) * right) / magnitude, y: (-Math.cos(yaw) * forward - Math.sin(yaw) * right) / magnitude };
  }
  function angleTo(dx, dy) { return Math.atan2(-dx, -dy); }
  function shortestAngle(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }
  return { scale, bounds, obstacles, people, goals, world, logical, free, route, movement, angleTo, shortestAngle };
});
