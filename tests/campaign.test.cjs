const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../campaign.js');
const act = (state, type, values = {}) => C.transition(state, { type, ...values });

function firstShift(appearance = false, breakChoice = 'together', responses = {}, route = ['regular', 'window', 'booth']) {
  let s = act(C.initial(), 'START');
  s = act(s, 'VISIT', { id: 'maya' }); s = act(s, 'MAYA', { value: 'record' }); s = act(s, 'CONTINUE');
  s = act(s, 'VISIT', { id: 'mirror' }); s = act(s, 'APPEARANCE', { value: appearance });
  s = act(s, 'MOTIVE', { value: 'pleasure' }); s = act(s, 'CONTINUE');
  for (const id of route) {
    s = act(s, 'VISIT', { id: 'kitchen' }); s = act(s, 'DISH', { value: id });
    s = act(s, 'VISIT', { id }); s = act(s, 'RESPONSE', { value: responses[id] || (id === 'regular' ? 'collective' : 'backup') });
    s = act(s, 'FINISH_TABLE');
    if (s.stage === 'break') {
      s = act(s, 'BREAK', { value: breakChoice }); s = act(s, 'VISIT', { id: breakChoice === 'rest' ? 'bench' : 'maya' }); s = act(s, 'CONTINUE');
    }
  }
  return s;
}
function manager(first, plan = {}, funding = 'hold', voice = 'listen') {
  let s = act(first, 'MANAGER'); s = act(s, 'CONTINUE');
  s = act(s, 'VISIT', { id: 'rosa' }); s = act(s, 'HEAR', { value: voice }); s = act(s, 'CONTINUE');
  s = act(s, 'VISIT', { id: 'board' }); s = act(s, 'READ_RULE'); s = act(s, 'CONTINUE');
  s = act(s, 'VISIT', { id: 'roster' }); s = act(s, 'STAFFING', { value: Boolean(plan.coverage) }); s = act(s, 'CONTINUE');
  if (funding === 'reallocate') { s = act(s, 'VISIT', { id: 'phone' }); s = act(s, 'FUNDING', { value: funding }); s = act(s, 'CONTINUE'); }
  s = act(s, 'VISIT', { id: 'board' });
  for (const [key, value] of Object.entries(plan)) s = act(s, 'PLAN', { key, value });
  return s;
}
function replay(s) {
  s = act(s, 'PUBLISH'); s = act(s, 'CONTINUE');
  for (const id of s.first.route) {
    s = act(s, 'VISIT', { id: 'kitchen' }); s = act(s, 'DISH', { value: id }); s = act(s, 'VISIT', { id });
    s = act(s, 'RESPONSE', { value: 'a-different-choice-must-not-be-used' }); s = act(s, 'FINISH_TABLE');
    if (s.stage === 'break') {
      s = act(s, 'BREAK', { value: 'a-different-choice-must-not-be-used' });
      s = act(s, 'VISIT', { id: s.first.breakChoice === 'rest' ? 'bench' : 'maya' }); s = act(s, 'CONTINUE');
    }
  }
  s = act(s, 'VISIT', { id: 'mirror' }); return act(s, 'REFLECT', { value: 'conditions' });
}

test('three different original service routes are possible, and the replay locks the chosen route and responses', () => {
  for (const route of [['regular', 'window', 'booth'], ['booth', 'regular', 'window'], ['window', 'booth', 'regular']]) {
    const first = firstShift(false, 'cover', { window: 'perform', booth: 'boundary' }, route);
    const original = structuredClone(first.first);
    const end = replay(manager(first, { optional: true }));
    assert.deepEqual(end.first, original);
    assert.deepEqual(end.replay.route, route);
    assert.deepEqual(end.replay.responses, original.responses);
    assert.equal(end.replay.breakChoice, original.breakChoice);
    assert.equal(C.result(end).sameChoices, true);
  }
});

test('a wrong dish can be corrected without consuming a table, changing the appearance, or awarding a tip', () => {
  let s = act(C.initial(), 'START'); s = act(s, 'VISIT', { id: 'mirror' }); s = act(s, 'APPEARANCE', { value: true }); s = act(s, 'MOTIVE', { value: 'income' }); s = act(s, 'CONTINUE');
  s = act(s, 'VISIT', { id: 'kitchen' }); s = act(s, 'DISH', { value: 'window' }); s = act(s, 'VISIT', { id: 'booth' });
  assert.equal(s.dialog, 'wrong-order'); assert.equal(s.tray, 'window'); assert.deepEqual(s.first.served, []);
  assert.throws(() => act(s, 'FINISH_TABLE'));
  s = act(s, 'CONTINUE'); s = act(s, 'VISIT', { id: 'kitchen' }); s = act(s, 'RETURN_TRAY');
  s = act(s, 'VISIT', { id: 'kitchen' }); s = act(s, 'DISH', { value: 'booth' }); s = act(s, 'VISIT', { id: 'booth' });
  s = act(s, 'RESPONSE', { value: 'boundary' }); s = act(s, 'FINISH_TABLE');
  assert.deepEqual(s.first.served, ['booth']); assert.equal(s.appearance, true);
  assert.throws(() => act(s, 'FINISH_TABLE'));
});

test('posted support, funded-but-unscheduled support, and enforced support have different practical outcomes', () => {
  const first = firstShift();
  for (const [support, coverage, managerHandled] of [['promise', true, 0], ['funded', false, 0], ['funded', true, 2]]) {
    const end = replay(manager(first, { support, coverage }));
    const outcome = C.result(end);
    assert.equal(outcome.managerHandled, managerHandled);
    assert.equal(outcome.supportAvailable, support === 'funded' && coverage);
    assert.equal(outcome.takeHome, 9000);
  }
});

test('available backup does not override Rosa’s original decision to handle an encounter herself', () => {
  const end = replay(manager(firstShift(false, 'rest', { window: 'redirect', booth: 'boundary' }), { support: 'funded', coverage: true }));
  assert.equal(C.result(end).managerHandled, 0);
  assert.equal(C.result(end).supportAvailable, true);
  assert.deepEqual(end.first.responses, end.replay.responses);
});

test('the budget blocks an unfunded combined plan, and reallocating a real fictional reserve makes it feasible', () => {
  let s = manager(firstShift(), { support: 'funded', guarantee: true, optional: true, coverage: true, breaks: true });
  assert.equal(C.cost(s.plan), 2800); assert.equal(C.budget(s), 2400); assert.equal(C.canPublish(s), false);
  assert.throws(() => act(s, 'PUBLISH'));
  s = act(s, 'LEAVE_PLAN'); s = act(s, 'VISIT', { id: 'phone' }); s = act(s, 'FUNDING', { value: 'reallocate' }); s = act(s, 'CONTINUE'); s = act(s, 'VISIT', { id: 'board' });
  assert.equal(C.budget(s), 3200); assert.equal(C.canPublish(s), true);
  const end = replay(s);
  assert.equal(C.result(end).managerHandled, 2);
  assert.equal(C.result(end).takeHome, 11000);
  assert.equal(C.result(end).rosaBreak, 5); assert.equal(C.result(end).mayaBreak, 5);
});

test('money, staff recognition, break cover, and internalized monitoring are independent dimensions', () => {
  const end = replay(manager(firstShift(), { guarantee: true }, 'hold', 'dismiss'));
  const before = C.result(end, 'first'), after = C.result(end);
  assert.equal(after.takeHome, 11000); assert.equal(before.takeHome, 9000);
  assert.equal(after.concernsHeard, false); assert.equal(after.managerHandled, 0);
  assert.equal(after.rosaBreak, 0); assert.equal(after.mayaBreak, 0);
  assert.equal(after.monitoringPersists, true); assert.equal(after.makeupOptional, false);
});

test('the three break decisions preserve agency while coverage changes their consequences', () => {
  for (const [choice, rosa, maya] of [['rest', 5, 0], ['cover', 0, 5], ['together', 0, 0]]) {
    const first = firstShift(false, choice);
    assert.deepEqual([C.result(first, 'first').rosaBreak, C.result(first, 'first').mayaBreak], [rosa, maya]);
    const end = replay(manager(first, { breaks: true, coverage: true }));
    assert.deepEqual([C.result(end).rosaBreak, C.result(end).mayaBreak], [5, 5]);
    assert.equal(end.first.breakChoice, end.replay.breakChoice);
  }
});

test('both appearance decisions, all motives, and all personal responses remain possible without a moral score', () => {
  for (const appearance of [false, true]) {
    const first = firstShift(appearance);
    const end = replay(manager(first, { guarantee: true }));
    const result = C.result(end);
    assert.equal(result.employerTopUp, appearance ? 600 : 2000);
    assert.equal(result.preparationMinutes, appearance ? 10 : 0);
    assert.equal(result.takeHome, 11000);
    assert.equal('virtue' in result, false); assert.equal('confidence' in result, false);
  }
  for (const window of ['perform', 'redirect', 'backup']) for (const booth of ['deflect', 'boundary', 'backup']) {
    assert.equal(firstShift(false, 'rest', { window, booth }).stage, 'receipt');
  }
});

test('checkpoint validation rejects malformed or obsolete state and preserves an ongoing tray and decision', () => {
  let s = act(C.initial(), 'START'); s = act(s, 'VISIT', { id: 'mirror' }); s = act(s, 'APPEARANCE', { value: false }); s = act(s, 'MOTIVE', { value: 'comfort' }); s = act(s, 'CONTINUE');
  s = act(s, 'VISIT', { id: 'kitchen' }); s = act(s, 'DISH', { value: 'booth' });
  assert.deepEqual(C.restore(JSON.stringify(s)), s);
  for (const bad of [null, '{', {}, { ...s, version: 1 }, { ...s, stage: 'anything' }, { ...s, tray: 'unknown' }, { ...s, plan: { ...s.plan, support: 'magic' } }]) assert.equal(C.restore(bad), null);
});

test('flow guards prevent premature management, fake evidence completion, and an altered replay route', () => {
  assert.throws(() => act(C.initial(), 'MANAGER'));
  assert.throws(() => act(C.initial(), 'PUBLISH'));
  let s = manager(firstShift(), { optional: true }); s = act(s, 'PUBLISH'); s = act(s, 'CONTINUE'); s = act(s, 'VISIT', { id: 'kitchen' });
  assert.throws(() => act(s, 'DISH', { value: 'window' }));
  assert.equal(s.first.route[0], 'regular');
});

test('new plans preserve the original shift, and restart clears all previous decisions', () => {
  const end = replay(manager(firstShift(), { optional: true }));
  const original = structuredClone(end.first);
  let s = act(end, 'REPLAN'); s = act(s, 'PLAN', { key: 'guarantee', value: true });
  s = replay(s);
  assert.deepEqual(s.first, original); assert.equal(s.history.length, 2);
  assert.deepEqual(act(s, 'RESET'), C.initial());
});
