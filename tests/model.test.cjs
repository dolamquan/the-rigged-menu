const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../model.js');

function runShift(state) {
  for (let i = 0; i < 3; i++) state = M.transition(state, { type: 'NEXT_TABLE' });
  return state;
}

test('fictional receipts itemize exactly, without counting tip subtotal twice', () => {
  const bare = M.calculate(false);
  assert.deepEqual([bare.wages, bare.tips, bare.appearanceCost, bare.employerTopUp, bare.takeHome], [6000, 3000, 0, 0, 9000]);
  const makeup = M.calculate(true);
  assert.deepEqual([makeup.wages, makeup.tips, makeup.appearanceCost, makeup.takeHome], [6000, 4800, 400, 10400]);
  assert.equal(M.money(bare.takeHome), '$90.00');
});

for (const wearsMakeup of [false, true]) {
  test(`${wearsMakeup ? 'makeup' : 'no makeup'}: each policy changes only its specified condition`, () => {
    const base = M.calculate(wearsMakeup);
    const optional = M.calculate(wearsMakeup, 'optional');
    const support = M.calculate(wearsMakeup, 'support');
    const guarantee = M.calculate(wearsMakeup, 'guarantee');
    for (const outcome of [optional, support, guarantee]) {
      assert.deepEqual(outcome.tables, base.tables);
      assert.equal(outcome.wearsMakeup, base.wearsMakeup);
      assert.equal(outcome.hours, base.hours);
      assert.equal(outcome.wages, base.wages);
      assert.equal(outcome.tips, base.tips);
      assert.equal(outcome.appearanceCost, base.appearanceCost);
      assert.equal(outcome.mirrorCheckPersists, true);
      assert.deepEqual(outcome, M.calculate(wearsMakeup, outcome.policyId));
    }
    assert.equal(optional.makeupOptional, true);
    assert.equal(optional.incidentAddressed, false);
    assert.equal(optional.takeHome, base.takeHome);
    assert.equal(support.incidentAddressed, true);
    assert.equal(support.makeupOptional, false);
    assert.equal(support.takeHome, base.takeHome);
    assert.equal(guarantee.makeupOptional, false);
    assert.equal(guarantee.incidentAddressed, false);
    assert.equal(guarantee.takeHome, 11000);
    assert.equal(guarantee.employerTopUp, wearsMakeup ? 600 : 2000);
  });

  test(`${wearsMakeup ? 'makeup' : 'no makeup'}: all complete paths, source detour, policy switching, and reset`, () => {
    let state = M.transition(M.initialState(), { type: 'START' });
    state = M.transition(state, { type: 'HIDE_COMMENT', value: true });
    state = M.transition(state, { type: 'CHOOSE_APPEARANCE', value: wearsMakeup });
    state = M.transition(state, { type: 'NEXT_TABLE' });
    state = M.transition(state, { type: 'SOURCES' });
    state = M.transition(state, { type: 'SOURCES' }); // second open must not overwrite return destination
    state = M.transition(state, { type: 'RETURN' });
    assert.equal(state.screen, 'baseline-shift');
    assert.equal(state.eventIndex, 1);
    state = M.transition(state, { type: 'NEXT_TABLE' });
    state = M.transition(state, { type: 'NEXT_TABLE' });
    assert.equal(state.screen, 'baseline-receipt');
    for (const policy of ['guarantee', 'optional', 'support', 'guarantee']) {
      state = M.transition(state, { type: 'MANAGER' });
      assert.equal(state.policyId, null);
      state = M.transition(state, { type: 'CHOOSE_POLICY', value: policy });
      state = runShift(state);
      assert.equal(state.screen, 'comparison');
      assert.equal(state.wearsMakeup, wearsMakeup);
      assert.equal(state.policyId, policy);
      state = M.transition(state, { type: 'DEBRIEF' });
      assert.equal(state.screen, 'debrief');
      state = M.transition(state, { type: 'COMPARE' });
    }
    assert.deepEqual(state.visited, ['guarantee', 'optional', 'support']);
    assert.equal(state.hideComment, true);
    assert.deepEqual(M.transition(state, { type: 'RESET' }), M.initialState());
  });
}

test('pay guarantee handles a floor below, equal to, and one cent above earnings', () => {
  for (const appearance of [false, true]) {
    const earnings = M.calculate(appearance).beforeTopUp;
    for (const floor of [0, earnings - 1, earnings, earnings + 1, 20000]) {
      const result = M.calculate(appearance, 'guarantee', floor);
      assert.equal(result.employerTopUp, Math.max(0, floor - earnings));
      assert.equal(result.takeHome, Math.max(earnings, floor));
      assert.equal(result.takeHome, result.wages + result.tips - result.appearanceCost + result.employerTopUp);
    }
  }
});

test('invalid choices and out-of-order transitions do not silently fabricate a result', () => {
  assert.throws(() => M.calculate(null), TypeError);
  assert.throws(() => M.calculate(true, 'unknown'), RangeError);
  for (const floor of [-1, 1.5, NaN, Infinity]) assert.throws(() => M.calculate(true, 'guarantee', floor), RangeError);
  assert.throws(() => M.transition(M.initialState(), { type: 'CHOOSE_POLICY', value: 'support' }));
  assert.throws(() => M.transition(M.initialState(), { type: 'NEXT_TABLE' }));
  assert.throws(() => M.transition(M.initialState(), { type: 'MANAGER' }));
});

test('reading tables and calculating outcomes never mutate the scenario', () => {
  const original = JSON.stringify(M.scenario);
  const result = M.calculate(false, 'support');
  result.tables[0].tipCents = 999999;
  assert.equal(M.calculate(false).tables[0].tipCents, 800);
  assert.equal(JSON.stringify(M.scenario), original);
});
