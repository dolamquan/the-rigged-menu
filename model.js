(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RiggedMenu = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const scenario = Object.freeze({
    id: 'rosa-evening-01', hours: 4, hourlyCents: 1500, makeupCostCents: 400,
    tables: Object.freeze([
      Object.freeze({ id: 'window', name: 'The window table', time: '6:15 PM', billCents: 8000, makeupTipCents: 1600, bareTipCents: 800, hasComment: false,
        service: 'You confirm the order, bring the food on time, and refill the water.',
        observation: 'The meal goes smoothly. The guests settle their bill and leave.' }),
      Object.freeze({ id: 'booth', name: 'The corner booth', time: '7:10 PM', billCents: 10000, makeupTipCents: 2000, bareTipCents: 1000, hasComment: true,
        service: 'You check an allergy with the kitchen and bring the correct meals on time.',
        observation: 'The food and service are the same. A guest makes an unsolicited comment about your appearance.' }),
      Object.freeze({ id: 'regular', name: 'The regular', time: '8:30 PM', billCents: 6000, makeupTipCents: 1200, bareTipCents: 1200, hasComment: false,
        service: 'You bring the usual order, check back, and close the bill without a delay.',
        observation: 'This guest leaves the same tip either way. Appearance does not affect every customer in this fiction.' })
    ])
  });
  const policies = Object.freeze({
    baseline: Object.freeze({ id: 'baseline', title: 'The current rules', optional: false, support: false, floorCents: 0 }),
    optional: Object.freeze({ id: 'optional', title: 'Make makeup explicitly optional', optional: true, support: false, floorCents: 0 }),
    support: Object.freeze({ id: 'support', title: 'Back staff when comments happen', optional: false, support: true, floorCents: 0 }),
    guarantee: Object.freeze({ id: 'guarantee', title: 'Guarantee $110 per shift', optional: false, support: false, floorCents: 11000 })
  });
  function calculate(wearsMakeup, policyId = 'baseline', customFloorCents) {
    if (typeof wearsMakeup !== 'boolean') throw new TypeError('Choose an appearance before calculating a shift.');
    const policy = policies[policyId];
    if (!policy) throw new RangeError('Unknown policy.');
    const floor = customFloorCents === undefined ? policy.floorCents : customFloorCents;
    if (!Number.isSafeInteger(floor) || floor < 0) throw new RangeError('The pay floor must be a nonnegative integer in cents.');
    const wages = scenario.hours * scenario.hourlyCents;
    const appearanceCost = wearsMakeup ? scenario.makeupCostCents : 0;
    const tables = scenario.tables.map(table => ({ ...table, tipCents: wearsMakeup ? table.makeupTipCents : table.bareTipCents }));
    const tips = tables.reduce((sum, table) => sum + table.tipCents, 0);
    const beforeTopUp = wages + tips - appearanceCost;
    const employerTopUp = Math.max(0, floor - beforeTopUp);
    return { scenarioId: scenario.id, wearsMakeup, policyId, hours: scenario.hours, wages, tips, appearanceCost,
      beforeTopUp, employerTopUp, takeHome: beforeTopUp + employerTopUp, tables,
      makeupOptional: policy.optional, incidentAddressed: policy.support,
      serviceQuality: 'Same attentive service', mirrorCheckPersists: true };
  }
  function initialState() { return { screen: 'welcome', wearsMakeup: null, policyId: null, eventIndex: 0, hideComment: false, visited: [], returnScreen: null }; }
  function transition(state, action) {
    const next = { ...state, visited: [...state.visited] };
    switch (action.type) {
      case 'START': return { ...initialState(), screen: 'choice', hideComment: state.hideComment };
      case 'CHOOSE_APPEARANCE':
        if (state.screen !== 'choice' || typeof action.value !== 'boolean') throw new Error('Appearance can only be chosen before the shift.');
        return { ...next, wearsMakeup: action.value, screen: 'baseline-shift', eventIndex: 0 };
      case 'NEXT_TABLE':
        if (!['baseline-shift', 'replay-shift'].includes(state.screen)) throw new Error('There is no active table.');
        if (state.eventIndex < scenario.tables.length - 1) return { ...next, eventIndex: state.eventIndex + 1 };
        return { ...next, eventIndex: 0, screen: state.screen === 'baseline-shift' ? 'baseline-receipt' : 'comparison',
          visited: state.screen === 'replay-shift' ? [...new Set([...state.visited, state.policyId])] : state.visited };
      case 'MANAGER':
        if (state.wearsMakeup === null) throw new Error('Complete a shift first.');
        return { ...next, screen: 'manager', policyId: null, eventIndex: 0 };
      case 'CHOOSE_POLICY':
        if (state.screen !== 'manager' || !['optional', 'support', 'guarantee'].includes(action.value)) throw new Error('Select one of the three policy options.');
        return { ...next, policyId: action.value, screen: 'replay-shift', eventIndex: 0 };
      case 'DEBRIEF':
        if (!state.policyId || !['comparison', 'debrief'].includes(state.screen)) throw new Error('Compare a replay before the debrief.');
        return { ...next, screen: 'debrief' };
      case 'COMPARE':
        if (!state.policyId) throw new Error('No policy to compare yet.');
        return { ...next, screen: 'comparison' };
      case 'SOURCES': return state.screen === 'sources' ? next : { ...next, returnScreen: state.screen, screen: 'sources' };
      case 'RETURN': return { ...next, screen: state.returnScreen || 'welcome', returnScreen: null };
      case 'HIDE_COMMENT': return { ...next, hideComment: Boolean(action.value) };
      case 'RESET': return initialState();
      default: throw new Error('Unknown action.');
    }
  }
  function money(cents) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100); }
  return { scenario, policies, calculate, initialState, transition, money };
});
