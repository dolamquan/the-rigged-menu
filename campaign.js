(function (root, factory) {
  const api = factory(typeof module === 'object' && module.exports ? require('./model.js') : root.RiggedMenu);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MenuCampaign = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (M) {
  'use strict';
  const tables = [
    { id: 'window', title: 'Window table', guest: 'The window guest', dish: 'Tomato soup + bread', short: 'Soup + bread', description: 'A guest expects a cheerful performance as well as a meal.', order: 'Tomato soup with bread on the side.', responses: ['perform', 'redirect', 'backup'] },
    { id: 'booth', title: 'Corner booth', guest: 'The booth guest', dish: 'Nut-free pasta + water', short: 'Nut-free pasta', description: 'An appearance comment makes an ordinary task harder.', order: 'Pasta, checked with the kitchen for a nut allergy, and water.', responses: ['deflect', 'boundary', 'backup'] },
    { id: 'regular', title: 'The regular', guest: 'The regular', dish: 'Tea + toast', short: 'Tea + toast', description: 'A familiar customer thinks refusal should be simple.', order: 'Tea and toast, the usual order.', responses: ['individual', 'conditions', 'collective'] }
  ];
  const ids = tables.map(t => t.id);
  const motiveIds = ['pleasure', 'income', 'comfort'];
  const breakIds = ['rest', 'cover', 'together'];
  const freshWork = () => ({ served: [], route: [], responses: {}, breakChoice: null, breakDone: false, maya: null });
  const freshPlan = () => ({ optional: false, guarantee: false, support: 'none', breaks: false, coverage: false });
  function initial() {
    return { version: 2, chapter: 'title', stage: 'arrival', appearance: null, motive: null, tray: null, table: null,
      first: freshWork(), replay: freshWork(), inquiry: { voice: null, rule: false, rota: false },
      plan: freshPlan(), funding: 'hold', notes: [], history: [], dialog: null, reflection: null,
      hideComment: false, demo: false };
  }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function addNote(state, id) { if (!state.notes.includes(id)) state.notes.push(id); }
  function budget(state) { return state.funding === 'reallocate' ? 3200 : 2400; }
  function cost(plan) { return (plan.guarantee ? 2000 : 0) + (plan.support === 'funded' ? 800 : 0); }
  function canPublish(state) { return cost(state.plan) <= budget(state) && (state.plan.optional || state.plan.guarantee || state.plan.support !== 'none' || state.plan.breaks); }
  function inquiriesComplete(state) { return Boolean(state.inquiry.voice && state.inquiry.rule && state.inquiry.rota); }
  function result(state, kind = 'replay') {
    if (typeof state.appearance !== 'boolean') throw new Error('An appearance decision is required.');
    const work = kind === 'first' ? state.first : state.replay;
    const plan = kind === 'first' ? freshPlan() : state.plan;
    const base = M.calculate(state.appearance);
    const supportAvailable = plan.support === 'funded' && plan.coverage;
    const breaksProtected = plan.breaks && plan.coverage;
    const handlers = {};
    for (const id of ['window', 'booth']) {
      const response = state.first.responses[id];
      handlers[id] = response === 'backup' && supportAvailable ? 'manager' : response === 'backup' ? 'requested-but-unavailable' : 'rosa';
    }
    const managerHandled = Object.values(handlers).filter(value => value === 'manager').length;
    const choice = state.first.breakChoice;
    const rosaBreak = choice === 'rest' || breaksProtected ? 5 : 0;
    const mayaBreak = choice === 'cover' || breaksProtected ? 5 : 0;
    const topUp = plan.guarantee ? Math.max(0, 11000 - base.beforeTopUp) : 0;
    return { ...base, employerTopUp: topUp, takeHome: base.beforeTopUp + topUp, handlers, managerHandled,
      soloIncidents: 2 - managerHandled, supportAvailable, breaksProtected, rosaBreak, mayaBreak,
      makeupOptional: plan.optional, preparationMinutes: state.appearance ? 10 : 0,
      concernsHeard: kind !== 'first' && ['listen', 'investigate'].includes(state.inquiry.voice),
      sharedAccount: state.first.maya === 'record', monitoringPersists: true,
      supportPromised: plan.support !== 'none', reserve: kind === 'first' ? 0 : cost(plan),
      served: [...work.served], route: [...work.route], sameChoices: kind === 'first' || JSON.stringify(state.first.responses) === JSON.stringify(work.responses) };
  }
  function transition(current, action) {
    const s = clone(current), replaying = s.chapter === 'replay';
    const work = replaying ? s.replay : s.first;
    const requireThat = (value, message) => { if (!value) throw new Error(message); };
    switch (action.type) {
      case 'START': {
        const next = initial(); next.hideComment = s.hideComment; next.chapter = 'first';
        addNote(next, 'agency'); return next;
      }
      case 'DEMO': {
        const next = initial(); next.chapter = 'manager'; next.stage = 'planning'; next.demo = true;
        next.appearance = false; next.motive = 'comfort';
        next.first = { served: [...ids], route: [...ids], responses: { window: 'backup', booth: 'backup', regular: 'collective' }, breakChoice: 'together', breakDone: true, maya: 'record' };
        next.inquiry = { voice: 'listen', rule: true, rota: true };
        next.notes = ['agency', 'discipline', 'display', 'boundary', 'solidarity', 'cage', 'voice', 'enforcement'];
        return next;
      }
      case 'HIDE_COMMENT': s.hideComment = Boolean(action.value); return s;
      case 'VISIT': {
        const id = action.id;
        requireThat(s.chapter !== 'title' && s.chapter !== 'ending', 'Start the campaign before interacting.');
        if (s.chapter === 'manager') {
          requireThat(['rosa', 'board', 'roster', 'phone', 'maya'].includes(id), 'That is not a management task.');
          s.dialog = id === 'rosa' ? 'hearing' : id === 'board' ? (inquiriesComplete(s) ? 'plan' : 'rule') : id === 'roster' ? 'roster' : id === 'phone' ? 'funding' : 'collective-manager';
          if (s.dialog === 'plan') s.stage = 'planning';
          return s;
        }
        if (s.stage === 'reflection' && id === 'mirror') { s.dialog = 'reflection'; return s; }
        if (s.stage === 'break-action') {
          requireThat(id === (work.breakChoice === 'rest' ? 'bench' : 'maya'), 'Go to the marked break task.');
          work.breakDone = true; s.dialog = 'break-result'; addNote(s, 'solidarity'); return s;
        }
        if (id === 'maya') { s.dialog = 'maya'; return s; }
        if (id === 'board') { s.dialog = 'handbook'; addNote(s, 'discipline'); return s; }
        if (id === 'mirror' && s.appearance === null) { s.stage = 'appearance'; s.dialog = 'appearance'; return s; }
        if (id === 'mirror') { s.dialog = 'mirror-later'; return s; }
        requireThat(s.stage === 'work', 'Finish the current conversation first.');
        if (id === 'kitchen') { s.dialog = s.tray ? 'return-tray' : 'kitchen'; return s; }
        requireThat(ids.includes(id), 'Unknown table.');
        if (work.served.includes(id)) { s.dialog = 'table-finished'; s.table = id; return s; }
        s.table = id;
        if (!s.tray) { s.dialog = 'order'; return s; }
        if (s.tray !== id) { s.dialog = 'wrong-order'; return s; }
        s.tray = null; s.stage = 'encounter'; s.dialog = 'encounter';
        addNote(s, id === 'window' ? 'display' : id === 'booth' ? 'boundary' : 'cage');
        return s;
      }
      case 'APPEARANCE':
        requireThat(s.chapter === 'first' && s.stage === 'appearance' && typeof action.value === 'boolean', 'Choose an appearance at the mirror.');
        s.appearance = action.value; s.stage = 'motive'; s.dialog = 'motive'; addNote(s, 'discipline'); return s;
      case 'MOTIVE':
        requireThat(s.stage === 'motive' && motiveIds.includes(action.value), 'Choose one of the offered reasons.');
        s.motive = action.value; s.stage = 'work'; s.dialog = 'motive-result'; return s;
      case 'MAYA':
        requireThat(s.dialog === 'maya' && ['listen', 'record', 'defer'].includes(action.value), 'Choose how to respond to Maya.');
        if (!replaying && s.first.maya !== 'record') s.first.maya = action.value;
        s.dialog = 'maya-result'; addNote(s, 'voice'); return s;
      case 'DISH':
        requireThat(s.stage === 'work' && s.dialog === 'kitchen' && !s.tray && ids.includes(action.value) && !work.served.includes(action.value), 'Choose an outstanding order at the kitchen.');
        if (replaying) requireThat(action.value === s.first.route[work.served.length], 'The comparison preserves your original table order.');
        s.tray = action.value; s.dialog = null; return s;
      case 'RETURN_TRAY': requireThat(s.dialog === 'return-tray', 'Return the tray at the kitchen pass.'); s.tray = null; s.dialog = null; return s;
      case 'RESPONSE': {
        requireThat(s.stage === 'encounter' && s.dialog === 'encounter', 'Serve the table before choosing a response.');
        const table = tables.find(t => t.id === s.table);
        const value = replaying ? s.first.responses[s.table] : action.value;
        requireThat(table.responses.includes(value), 'Unknown response.');
        work.responses[s.table] = value; s.stage = 'response'; s.dialog = 'response'; return s;
      }
      case 'FINISH_TABLE':
        requireThat(s.stage === 'response' && s.dialog === 'response' && !work.served.includes(s.table), 'Resolve this table once before collecting its tip.');
        work.served.push(s.table); work.route.push(s.table); s.dialog = null; s.table = null;
        if (work.served.length === 2 && !work.breakDone) { s.stage = 'break'; s.dialog = 'break'; }
        else if (work.served.length === 3) { s.stage = replaying ? 'reflection' : 'receipt'; addNote(s, 'judgment'); }
        else s.stage = 'work';
        return s;
      case 'BREAK': {
        requireThat(s.stage === 'break', 'The break decision comes between the second and third table.');
        const value = replaying ? s.first.breakChoice : action.value;
        requireThat(breakIds.includes(value), 'Unknown break decision.');
        work.breakChoice = value; s.stage = 'break-action'; s.dialog = null; return s;
      }
      case 'CONTINUE':
        requireThat(s.dialog && !['appearance', 'motive', 'encounter', 'response', 'break', 'reflection', 'plan'].includes(s.dialog), 'Make the current decision first.');
        if (s.dialog === 'break-result') s.stage = 'work';
        s.dialog = null; return s;
      case 'MANAGER':
        requireThat(s.chapter === 'first' && s.stage === 'receipt', 'Complete Rosa’s first shift.');
        s.chapter = 'manager'; s.stage = 'hearing'; s.dialog = 'manager-intro'; return s;
      case 'HEAR':
        requireThat(s.chapter === 'manager' && ['listen', 'investigate', 'dismiss'].includes(action.value) && ['hearing', 'collective-manager'].includes(s.dialog), 'Hear the workers in the manager chapter.');
        s.inquiry.voice = action.value; s.dialog = 'hearing-result'; addNote(s, 'voice'); return s;
      case 'READ_RULE':
        requireThat(s.chapter === 'manager' && s.dialog === 'rule', 'Inspect the appearance rule first.');
        s.inquiry.rule = true; s.dialog = 'rule-result'; addNote(s, 'discipline'); return s;
      case 'STAFFING':
        requireThat(s.chapter === 'manager' && s.dialog === 'roster' && typeof action.value === 'boolean', 'Inspect the staffing roster first.');
        s.inquiry.rota = true; s.plan.coverage = action.value; s.dialog = 'roster-result'; addNote(s, 'enforcement'); return s;
      case 'FUNDING':
        requireThat(s.chapter === 'manager' && s.dialog === 'funding' && ['hold', 'reallocate'].includes(action.value), 'Use the owner’s phone to discuss resources.');
        s.funding = action.value; s.dialog = 'funding-result'; return s;
      case 'PLAN':
        requireThat(s.chapter === 'manager' && s.stage === 'planning' && ['optional', 'guarantee', 'support', 'breaks', 'coverage'].includes(action.key), 'Open the policy board after hearing the evidence.');
        requireThat(action.key === 'support' ? ['none', 'promise', 'funded'].includes(action.value) : typeof action.value === 'boolean', 'Invalid policy value.');
        s.plan[action.key] = action.value; return s;
      case 'LEAVE_PLAN':
        requireThat(s.chapter === 'manager', 'Only the manager can leave the policy board.');
        s.stage = 'hearing'; s.dialog = null; return s;
      case 'PUBLISH':
        requireThat(s.chapter === 'manager' && s.stage === 'planning' && inquiriesComplete(s) && canPublish(s), 'Your plan needs a change, enough funds, and the three inspections.');
        s.chapter = 'replay'; s.stage = 'work'; s.replay = freshWork(); s.tray = null; s.table = null; s.dialog = 'replay-intro'; return s;
      case 'REFLECT':
        requireThat(s.chapter === 'replay' && s.stage === 'reflection' && s.dialog === 'reflection' && ['choice', 'conditions', 'money'].includes(action.value), 'Finish the replay and return to the mirror.');
        s.reflection = action.value; s.chapter = 'ending'; s.stage = 'ending'; s.dialog = null;
        s.history.push({ plan: clone(s.plan), funding: s.funding, result: result(s) });
        s.history = s.history.slice(-6); addNote(s, 'cage'); return s;
      case 'REPLAN':
        requireThat(s.chapter === 'ending', 'Finish the comparison before trying a new plan.');
        s.chapter = 'manager'; s.stage = 'planning'; s.dialog = 'plan'; s.tray = null; s.table = null; return s;
      case 'RESET': return initial();
      default: throw new Error('Unknown campaign action.');
    }
  }
  function restore(value) {
    try {
      const s = typeof value === 'string' ? JSON.parse(value) : clone(value);
      if (!s || s.version !== 2 || !['title', 'first', 'manager', 'replay', 'ending'].includes(s.chapter)) return null;
      if (!['arrival', 'appearance', 'motive', 'work', 'encounter', 'response', 'break', 'break-action', 'receipt', 'reflection', 'hearing', 'planning', 'ending'].includes(s.stage)) return null;
      if (s.appearance !== null && typeof s.appearance !== 'boolean') return null;
      if (s.motive !== null && !motiveIds.includes(s.motive)) return null;
      if (![null, ...ids].includes(s.tray) || ![null, ...ids].includes(s.table)) return null;
      for (const work of [s.first, s.replay]) {
        if (!work || !Array.isArray(work.served) || !Array.isArray(work.route) || new Set(work.served).size !== work.served.length || new Set(work.route).size !== work.route.length) return null;
        if (![...work.served, ...work.route].every(id => ids.includes(id)) || ![null, ...breakIds].includes(work.breakChoice)) return null;
        for (const [id, response] of Object.entries(work.responses)) if (!ids.includes(id) || !tables.find(t => t.id === id).responses.includes(response)) return null;
      }
      if (!s.plan || !['none', 'promise', 'funded'].includes(s.plan.support)) return null;
      for (const key of ['optional', 'guarantee', 'breaks', 'coverage']) if (typeof s.plan[key] !== 'boolean') return null;
      if (!['hold', 'reallocate'].includes(s.funding) || !s.inquiry || ![null, 'listen', 'investigate', 'dismiss'].includes(s.inquiry.voice)) return null;
      const noteIds = ['agency', 'discipline', 'display', 'boundary', 'solidarity', 'cage', 'voice', 'enforcement', 'judgment'];
      if (!Array.isArray(s.notes) || !s.notes.every(id => noteIds.includes(id)) || !Array.isArray(s.history)) return null;
      if (['manager', 'replay', 'ending'].includes(s.chapter) && (s.appearance === null || s.first.served.length !== 3 || !s.first.breakDone)) return null;
      return s;
    } catch { return null; }
  }
  return { initial, transition, tables, ids, budget, cost, canPublish, inquiriesComplete, result, restore, money: M.money };
});
