(function () {
  'use strict';
  const C = window.MenuCampaign, S = window.MenuStory, source = window.MenuContent;
  const ui = document.getElementById('game-ui'), world = document.getElementById('game-world');
  const notebook = document.getElementById('notebook'), reading = document.getElementById('reading-content');
  const saveKey = 'rigged-menu-campaign-v2';
  let state = C.initial(), checkpoint = null, readingTab = 'notes', notificationTimer, freshLens = null, quizAnswers = {};
  try { checkpoint = C.restore(localStorage.getItem(saveKey)); } catch { /* Offline play also works without storage. */ }
  const game = new window.RestaurantGame(document.getElementById('restaurant'), visit);
  const money = C.money;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const button = (label, action, value = '', secondary = false, disabled = false) => `<button type="button" class="button${secondary ? ' secondary' : ''}" data-action="${action}" data-value="${esc(value)}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  const option = (title, detail, action, value, index) => `<button type="button" class="dialogue-option" data-action="${action}" data-value="${esc(value)}"><span class="key" aria-hidden="true">${index}</span><span><strong>${title}</strong>${detail ? `<small>${detail}</small>` : ''}</span></button>`;
  const work = () => state.chapter === 'replay' ? state.replay : state.first;
  const table = () => C.tables.find(t => t.id === state.table);
  const isReplay = () => state.chapter === 'replay';
  const chapterName = () => ({ title: 'The Rigged Menu', first: 'Act 1 of 3 · Rosa’s shift', manager: 'Act 2 of 3 · The staff meeting', replay: 'Act 3 of 3 · Same shift, new rules', ending: 'Epilogue · What changed?' })[state.chapter];

  function notify(text) {
    const element = document.getElementById('notification');
    clearTimeout(notificationTimer); element.textContent = text;
    notificationTimer = setTimeout(() => { element.textContent = ''; }, 6500);
  }
  function save() {
    if (state.chapter === 'title') return;
    checkpoint = C.restore(state);
    try { localStorage.setItem(saveKey, JSON.stringify(state)); } catch { /* Storage is optional. */ }
  }
  function dispatch(action, focus = true) {
    const previous = state;
    try { state = C.transition(state, action); }
    catch (error) { notify(error.message); return; }
    const newNotes = state.notes.filter(id => !previous.notes.includes(id));
    freshLens = newNotes.length ? newNotes.at(-1) : null;
    if (action.type === 'START' || action.type === 'RESET' || action.type === 'REPLAN') quizAnswers = {};
    if (action.type === 'START' || action.type === 'RESET') { game.setRole('rosa', true); game.resetTables(); game.managerSupport = false; }
    if (action.type === 'DEMO' || action.type === 'MANAGER' || action.type === 'REPLAN') { game.setRole('manager', true); game.managerSupport = false; }
    if (action.type === 'PUBLISH') { game.setRole('rosa', true); game.resetTables(); game.managerSupport = false; }
    if (action.type === 'DISH') { game.sound('pickup'); game.say(`Chef: ${C.tables.find(t => t.id === action.value).dish}, ready at the pass.`); }
    if (action.type === 'FINISH_TABLE') {
      const row = window.RiggedMenu.calculate(state.appearance).tables.find(t => t.id === previous.table);
      game.tip(row.tipCents); game.managerSupport = false;
    }
    if (action.type === 'RESET') { checkpoint = null; try { localStorage.removeItem(saveKey); } catch {} }
    else save();
    render(focus, action.type === 'PLAN');
    if (newNotes.length) notify(`New field note: “${S.notes[newNotes.at(-1)].title}” (${state.notes.length} of 9 collected).`);
  }

  function goals() {
    if (state.chapter === 'title' || state.chapter === 'ending' || state.dialog || state.stage === 'receipt') return { ids: [], primary: null, task: state.chapter === 'ending' ? 'Compare the whole shift, not only the pay.' : 'Same shift, different rules.' };
    if (state.chapter === 'manager') {
      const primary = !state.inquiry.voice ? 'rosa' : !state.inquiry.rule ? 'board' : !state.inquiry.rota ? 'roster' : 'board';
      return { ids: ['rosa', 'board', 'roster', 'phone', 'maya'], primary,
        task: !C.inquiriesComplete(state) ? 'Meet the manager, examine the rule, and discuss who can provide cover.' : 'Discuss the commitments at the policy board. The owner’s phone can change the budget.' };
    }
    if (state.appearance === null) return { ids: ['mirror', 'maya', 'board'], primary: 'mirror', task: 'Get ready at the mirror. You can talk to Maya or inspect the appearance memo first.' };
    if (state.stage === 'reflection') return { ids: ['mirror'], primary: 'mirror', task: 'Return to the mirror. Has the feeling of being watched disappeared?' };
    if (state.stage === 'break-action') {
      const goal = work().breakChoice === 'rest' ? 'bench' : 'maya';
      return { ids: [goal], primary: goal, task: work().breakChoice === 'rest' ? 'Go to the staff bench for your break.' : 'Go to Maya to carry out your break decision.' };
    }
    if (state.stage === 'planning') return { ids: ['board', 'phone', 'roster', 'rosa'], primary: 'board', task: 'Return to the policy board when you’re ready.' };
    const outstanding = C.tables.filter(t => !work().served.includes(t.id));
    const next = isReplay() ? [state.first.route[work().served.length]].filter(Boolean) : outstanding.map(t => t.id);
    return { ids: ['kitchen', ...next, 'maya', 'mirror', 'board'], primary: state.tray || 'kitchen',
      task: state.tray ? `Carry ${C.tables.find(t => t.id === state.tray).short.toLowerCase()} to the right table.` : isReplay() ? 'Collect the next original order. The replay preserves your route and responses.' : 'Choose an order at the kitchen. You decide which table to serve first.' };
  }
  function visit(id) {
    const wasCarrying = state.tray;
    dispatch({ type: 'VISIT', id });
    if (wasCarrying && !state.tray && state.stage === 'encounter') { game.actor.direction = id === 'window' ? 'left' : 'right'; game.sound('serve'); }
  }

  function titleScreen() {
    const acts = S.acts.map(a => `<li><span>${a.label}</span><strong>${a.title}</strong><small>${a.text}</small></li>`).join('');
    return `<section class="title-panel"><h2>The Rigged Menu</h2><p class="subtitle">Same shift, different rules.</p><p class="premise">${S.premise}</p><ol class="act-map">${acts}</ol><div class="title-actions">${checkpoint ? button('Continue your shift', 'resume') : ''}${button(checkpoint ? 'Start a new story' : 'Begin the story', 'start', '', Boolean(checkpoint))}</div><p class="how-to"><kbd>WASD</kbd> walk · drag or mouse to look · <kbd>E</kbd> talk / use · Short on time? Open <strong>Tasks</strong> (top right) and Rosa walks there for you.</p><div class="autoplay-actions"><button type="button" class="button secondary" data-autoplay="full">▶ Autoplay the whole story</button><button type="button" class="button secondary" data-autoplay="demo">▶ Autoplay from Act 2</button></div><button type="button" class="demo-button" data-action="demo">Presentation route · start at a prepared Act 2 checkpoint</button><p class="title-meta">About 12–18 minutes · no timers, no morality score · fictional workplace, real readings · saves in this browser</p></section>`;
  }
  function conversation(title, speaker, portrait, paragraphs, choices, extra = '') {
    return `<section class="conversation" aria-label="${esc(title)}"><div class="conversation-head"><canvas width="96" height="96" data-portrait="${portrait}" aria-label="${esc(speaker)} portrait"></canvas><div><p class="speaker">${speaker}</p><h2 tabindex="-1">${title}</h2></div></div>${paragraphs.map((p, i) => `<p${i === 0 ? ' class="dialogue-line"' : ''}>${p}</p>`).join('')}${extra}${lensCard()}<div class="dialogue-actions">${choices}</div></section>`;
  }
  const lensCard = () => freshLens && S.lens[freshLens] ? `<aside class="lens-card"><span class="lens-label">Reading lens</span><p>${S.lens[freshLens]}</p><button type="button" class="text-button" data-action="note" data-value="${freshLens}">Read the full note</button></aside>` : '';
  const continueButton = (label = 'Return to the floor') => button(label, 'continue');
  function conversationContent() {
    const id = state.dialog, t = table();
    if (id === 'appearance') return conversation('A choice before the shift.', 'Rosa', 'rosa', [
      '“I can decide how I get ready. I still catch myself checking whether I look like someone who belongs here.”',
      'The restaurant asks staff to look “polished.” It never says precisely what that means. Choose your appearance; the reason for it is yours too.'
    ], option('Wear makeup', '10 minutes of preparation and $4 of allocated product expense in this fiction.', 'appearance', 'yes', 1) + option('Go without makeup', 'Keep that preparation time and product expense. Your service ability is unchanged.', 'appearance', 'no', 2),
    `<label class="check-label"><input type="checkbox" id="hide-comment" ${state.hideComment ? 'checked' : ''}>Hide quoted customer comments. Their context and consequences remain visible.</label>`);
    if (id === 'motive') return conversation('What is going into that decision?', 'Rosa', 'rosa', ['Your appearance does not tell us everything about your reasons.', 'Pick the reason closest to Rosa’s. It changes how she explains her decision. It doesn’t change her tips.'], Object.entries(S.motives).map(([key, value], i) => option(value.title, '', 'motive', key, i + 1)).join(''));
    if (id === 'motive-result') return conversation('Both things can be true.', 'Rosa', 'rosa', [S.motives[state.motive].text, `${S.stakes} Three orders are waiting at the kitchen. Pick one up, carry it to its table, and choose the order you serve them in.`], continueButton('Work the evening shift'), '<p class="dialogue-source">Khader: a choice can be sensible within unequal conditions. Bartky: pleasure, skill, and conformity need not be simple opposites.</p>');
    if (id === 'maya') {
      if (isReplay()) return conversation('The same coworker, the same account.', 'Maya', 'maya', ['“The issue didn’t start with one guest. I keep being told that naming it makes the shift unpleasant.”', 'This is the replay. Your original coworker decision remains part of the comparison; you are changing the workplace plan, not rewriting Rosa’s past choices.'], continueButton());
      return conversation('“Is it only happening to me?”', 'Maya', 'maya', ['“When I mentioned the appearance comments, I was told to stop bringing negativity onto the floor.”', '“I’m not asking you to give up your whole shift fixing it. I just want someone to take the pattern seriously.”'], option('Listen to Maya’s account.', 'Make room for her experience without taking on the whole problem yourself.', 'maya', 'listen', 1) + option('Offer to keep a shared account.', 'With Maya’s agreement, record the pattern for a staff conversation.', 'maya', 'record', 2) + option('Say you need to finish your own work.', 'Acknowledge her without promising support you cannot give right now.', 'maya', 'defer', 3));
    }
    if (id === 'maya-result') return conversation('Naming the pattern.', 'Maya', 'maya', [state.first.maya === 'record' ? '“Yes. Let’s record what happened, without attaching a story about who is too sensitive.”' : state.first.maya === 'listen' ? '“Thank you for hearing me. Listening matters, even before we know how to change this.”' : '“I understand. Being busy doesn’t make the problem disappear, but neither of us has unlimited time.”', 'What changes is whether Rosa and Maya bring a shared account into the staff meeting.'], continueButton(), '<p class="dialogue-source">Ahmed asks who gets blamed for disturbing the atmosphere. Bailey examines responses that keep injustice from becoming recognizable.</p>');
    if (id === 'handbook' || id === 'rule') return conversation('A neutral word can carry a norm.', 'The staff memo', 'manager', ['“All front-of-house staff must maintain a polished and welcoming appearance.”', 'The memo is fictional. The word “polished” is open-ended, but Rosa knows makeup is treated as part of it. A lack of an explicit makeup rule is not the same as a lack of pressure.'], id === 'rule' ? button('Record the implicit expectation', 'read-rule') : continueButton(), '<p class="dialogue-source">Bartky 1990, pp. 69–75: bodily display can become a condition of acceptability, and enforcement can be dispersed.</p>');
    if (id === 'mirror-later') return conversation('The glance comes back.', 'Rosa', 'rosa', ['“Am I ready to be seen?”', 'Nobody asked her to check. The habit comes back on its own. Bartky calls this internalized discipline: you become your own supervisor.'], continueButton());
    if (id === 'kitchen') {
      const remaining = isReplay() ? C.tables.filter(t => t.id === state.first.route[state.replay.served.length]) : C.tables.filter(t => !work().served.includes(t.id));
      return conversation('Which order goes out next?', 'Chef', 'chef', ['“One tray at a time. Every dish is ready; check the order before taking it out.”', isReplay() ? 'Your original table order is held fixed for the replay.' : 'Choose your route. Picking up the wrong tray can be corrected at the pass; a mistake is not turned into a penalty for Rosa’s appearance.'], remaining.map((t, i) => option(t.dish, `For ${t.title.toLowerCase()}.`, 'dish', t.id, i + 1)).join(''));
    }
    if (id === 'return-tray') return conversation('Change the order you’re carrying?', 'Chef', 'chef', [`“That tray is ${C.tables.find(t => t.id === state.tray).short.toLowerCase()}. I can take it back if you need a different order.”`], button('Return the tray to the pass', 'return-tray') + continueButton('Keep this tray'));
    if (id === 'order') return conversation(t.title, t.guest, t.id === 'regular' ? 'regular' : 'guest1', [`“${t.order}”`, 'This is an outstanding order. Collect the matching tray at the kitchen pass.'], continueButton('Return to the kitchen'));
    if (id === 'wrong-order') return conversation('Check the order.', t.guest, 'guest1', [`“We ordered ${t.short.toLowerCase()}.”`, `You’re carrying ${C.tables.find(t => t.id === state.tray).short.toLowerCase()}. Take it to the right table or swap it at the kitchen. There’s no penalty for fixing it.`], continueButton('Keep serving'));
    if (id === 'table-finished') return conversation('This table is settled.', t.guest, t.id === 'regular' ? 'regular' : 'guest1', ['The order was served and the interaction is recorded. The guests remain in the room so the replay can preserve the same cast.'], continueButton());
    if (id === 'encounter') {
      const line = t.id === 'window' ? (state.hideComment ? 'The guest asks Rosa to perform cheerfulness as part of service.' : '“The food looks great. A smile would make it even better.”') : t.id === 'booth' ? (state.hideComment ? 'The guest makes an unsolicited comment about Rosa’s appearance.' : state.appearance ? '“It’s good when staff make an effort with their appearance. Everyone should do that.”' : '“You look tired. You should try a little makeup.”') : '“If you dislike the expectation, why not just refuse it? Nobody is forcing you.”';
      let choices;
      if (isReplay()) {
        const original = S.responses[t.id][state.first.responses[t.id]];
        choices = `<div class="locked-choice"><strong>Your original response:</strong> ${original.title}</div>` + button('Use the same response', 'response', state.first.responses[t.id]);
      } else choices = Object.entries(S.responses[t.id]).map(([key, value], i) => option(value.title, value.detail, 'response', key, i + 1)).join('');
      return conversation(t.id === 'window' ? 'What else is being served?' : t.id === 'booth' ? 'A boundary at the table.' : '“Why not just refuse?”', t.guest, t.id === 'regular' ? 'regular' : t.id === 'booth' ? 'guest2' : 'guest1', [line, 'The meal arrived correctly and on time. How Rosa responds is up to you. No answer is the “right” feminist one.'], choices);
    }
    if (id === 'response') {
      const response = S.responses[t.id][work().responses[t.id]];
      const outcome = C.result(state, isReplay() ? 'replay' : 'first');
      let handling = '';
      if (t.id !== 'regular' && work().responses[t.id] === 'backup') handling = outcome.supportAvailable ? 'The scheduled manager steps in and takes over. Rosa’s request now has an available person and authority behind it.' : outcome.supportPromised ? 'A support promise is posted, but no usable manager cover is available. Rosa is left to finish the interaction.' : 'No backup is available. Rosa’s request does not create someone who can take over.';
      else if (t.id !== 'regular') handling = outcome.supportAvailable ? 'Rosa handles the exchange herself as she originally chose. Manager cover is available if she wants it; the policy does not take away her decision.' : 'Rosa handles the exchange herself. A useful personal tactic does not automatically change the next worker’s situation.';
      return conversation(t.id === 'regular' ? 'More than a private refusal.' : 'Who carried that moment?', 'Rosa', 'rosa', [response.line, response.reflection, handling].filter(Boolean), button('Settle this table', 'finish-table'), '<p class="dialogue-source">The replay holds customer tips fixed across these responses. It isolates the workplace plan; it does not claim that speaking up is financially risk-free in real life.</p>');
    }
    if (id === 'break') {
      const choices = isReplay() ? `<div class="locked-choice"><strong>Your original decision:</strong> ${S.breakChoices[state.first.breakChoice].title}</div>` + button('Make the same break request', 'break', state.first.breakChoice) : Object.entries(S.breakChoices).map(([key, value], i) => option(value.title, value.detail, 'break', key, i + 1)).join('');
      return conversation('One gap in the service.', 'Maya', 'maya', ['“There’s a five-minute break window. Someone still has to cover the floor.”', 'With nobody covering the floor, resting and helping a coworker pull against each other.'], choices);
    }
    if (id === 'break-result') {
      const outcome = C.result(state, isReplay() ? 'replay' : 'first');
      return conversation('A break is time someone can use.', work().breakChoice === 'rest' ? 'Rosa' : 'Maya', work().breakChoice === 'rest' ? 'rosa' : 'maya', [
        outcome.breaksProtected ? 'The manager’s cover makes both breaks usable. Neither worker has to fund the other’s rest by losing her own.' : work().breakChoice === 'together' ? 'You ask for shared cover. No one is available, so neither worker gets this five-minute window. The request identifies a problem; it does not create staffing.' : work().breakChoice === 'cover' ? 'Maya rests for five minutes while Rosa covers. The burden has moved between workers rather than disappeared.' : 'Rosa takes five minutes. Maya keeps the floor running. Rest is not a moral failure; the question includes why it is so scarce.',
        `This window: Rosa ${outcome.rosaBreak} minutes; Maya ${outcome.mayaBreak} minutes. The amounts are invented, tangible time—not well-being or virtue points.`
      ], continueButton('Return for the last order'), '<p class="dialogue-source">Frye helps us see related barriers; the student’s argument asks who can change conditions rather than only redistribute costs.</p>');
    }
    if (id === 'manager-intro') return conversation('Same eyes. Different authority to examine.', 'The manager', 'manager', ['You’re still seeing through Rosa’s eyes, but the decisions in this act are the manager’s. Rosa doesn’t gain the manager’s power by attending the meeting. That gap is the point.', 'Three things to check: <strong>talk to the manager</strong> about the staff account, <strong>inspect the memo</strong>, and <strong>check the roster</strong>. Then build a plan at the policy board. Rosa’s first shift stays exactly as she played it.'], continueButton('Begin the staff meeting'));
    if (id === 'hearing' || id === 'collective-manager') return conversation('What counts as evidence?', id === 'hearing' ? 'Rosa · at the staff meeting' : 'Maya', id === 'hearing' ? 'rosa' : 'maya', [state.first.maya === 'record' ? '“Maya and I kept a shared account. The comments and the pressure to keep things pleasant are connected.”' : '“This isn’t only one guest. We need a way to bring up the expectation without being treated as the problem.”', 'Explore a possible management response while staying in Rosa’s view. A question that helps investigate conditions is different from a question used to make workers’ experience disappear.'], option('The manager records the pattern and includes staff.', 'Treat their accounts as relevant evidence, not proof that every detail is already settled.', 'hear', 'listen', 1) + option('The manager asks where support is missing.', 'Investigate the mechanism while keeping the accounts in view.', 'hear', 'investigate', 2) + option('The manager treats this as personal sensitivity.', 'Keep “attitude” as the explanation; leave the workplace expectation unexamined.', 'hear', 'dismiss', 3));
    if (id === 'hearing-result') return conversation('A management response changes whose story counts.', 'The manager', 'manager', [state.inquiry.voice === 'dismiss' ? 'The complaint is filed as an attitude problem. You can still buy a pay guarantee, but staff concerns are excluded from the account of what needs changing.' : state.inquiry.voice === 'investigate' ? 'The manager asks about specific interactions, available backup, and how the rule is interpreted. The staff accounts stay in the record while you examine practical questions.' : 'The staff account becomes part of the plan. The issue is recognized as a workplace pattern, not reduced to whether Rosa or Maya is pleasant enough.', 'Bailey’s analysis concerns resistance that protects privilege; not every disagreement or practical question is epistemic pushback. The distinction is what the response does to the evidence.'], continueButton('Continue the inspection'), '<p class="dialogue-source">Bailey, supplied chapter, pp. 59–61; Ahmed 2010, pp. 65–67. Workplace application, not an example quoted from either author.</p>');
    if (id === 'rule-result') return conversation('You can change the written expectation.', 'The manager', 'manager', ['The memo’s ambiguity has been recorded. A clear makeup-optional rule can change what staff expect from this restaurant.', 'It cannot by itself decide which appearances customers reward or remove a learned habit of self-monitoring.'], continueButton('Check what it would take to enforce support'));
    if (id === 'roster') return conversation('Who will actually be available?', 'The staffing roster', 'manager', ['The manager is currently assigned to back-office work. A statement saying “ask for help” does not move anyone onto the floor.', 'Explore assigning twelve minutes of manager availability for these encounters and the shared break window. Funded training/cover costs $8 in the policy plan. These are illustrative design parameters.'], option('Schedule the manager on the floor.', 'Make cover available; it still needs a funded support protocol to handle comments.', 'staffing', 'yes', 1) + option('Leave the manager on the back-office task.', 'A policy can be posted, but usable cover will remain unavailable.', 'staffing', 'no', 2));
    if (id === 'roster-result') return conversation('Availability is part of the policy.', 'The manager', 'manager', [state.plan.coverage ? 'Manager availability is scheduled. You still need to decide which commitments and funding go with it.' : 'Manager availability remains unscheduled. The final plan will warn you that support and shared breaks may exist only on paper.', 'Inspecting a rule, recognizing a pattern, and arranging support are separate actions. The game lets them come apart.'], continueButton('Return to the room'));
    if (id === 'funding') return conversation('The budget is also someone’s decision.', 'The owner · on the phone', 'manager', ['“There is $24 reserved for changes this shift. You can also redirect $8 from a promotional allocation.”', 'A guarantee reserves $20 against the worst shortfall in these two appearance paths. Funded support costs $8. The initial budget cannot do both. The extra money is a reallocation, not a reward for choosing a correct moral answer.'], option('Redirect the $8 promotional allocation.', 'Raise the available budget to $32 and disclose the opportunity cost.', 'funding', 'reallocate', 1) + option('Keep the current $24 limit.', 'Make a partial plan and be explicit about what remains exposed.', 'funding', 'hold', 2));
    if (id === 'funding-result') return conversation('A constraint can be contested.', 'The manager', 'manager', [state.funding === 'reallocate' ? 'The budget is now $32. Redirecting the promotional allocation makes combined financial and practical protection feasible in this fiction.' : 'The budget remains $24. You will have to choose a partial combination or return to reconsider the allocation.', 'The budget and costs are invented. They demonstrate institutional choices; they are not estimates of what equality or harassment prevention costs.'], continueButton('Return to the policy board'));
    if (id === 'replay-intro') return conversation('Keep the decisions. Change the conditions.', 'Rosa', 'rosa', ['Same customers, same orders. Rosa’s appearance, reasons, table order, responses, and break decision are locked to what you chose in Act 1.', 'Work the floor again. This time, watch whether the restaurant backs up the same requests.'], continueButton('Replay the evening'));
    if (id === 'reflection') return conversation('The mirror is still here.', 'Rosa', 'rosa', ['“I still catch myself checking how I look. A new rule didn’t erase every habit in one evening.”', 'Before opening the comparison, what do you think the replay asks us to examine? The response changes the final discussion, not a score.'], option('Whether Rosa was free to choose.', 'Consider the importance—and the limits—of respecting an individual decision.', 'reflect', 'choice', 1) + option('Who can make those choices less costly.', 'Consider responsibility, practical support, and changing shared conditions.', 'reflect', 'conditions', 2) + option('Whether the pay total improved.', 'Consider what financial protection can accomplish and what money leaves open.', 'reflect', 'money', 3));
    return '';
  }

  function planEditor() {
    const plan = state.plan, reserve = C.cost(plan), available = C.budget(state), over = reserve > available;
    const check = (key, label, price, description) => `<div class="plan-row"><label><input type="checkbox" data-plan="${key}" data-focus="${key}" ${plan[key] ? 'checked' : ''}><strong>${label}</strong><span class="plan-price">${price}</span></label><p>${description}</p></div>`;
    return `<section class="planning-panel"><div class="planning-head"><div><h2 tabindex="-1">A policy is a commitment.</h2><p>${state.demo ? 'Prepared presentation checkpoint: Rosa went without makeup, asked for backup twice, kept a shared account, and requested a shared break. ' : ''}Explore the manager’s commitments: combine changes, fund them, and decide who will be available. The viewpoint remains Rosa’s. Nothing here grades Rosa’s choices.</p></div><div class="budget-readout${over ? ' over' : ''}">${money(reserve)} / ${money(available)}<span>Reserved / available</span></div></div><div class="plan-list">
      ${check('optional', 'Make makeup explicitly optional', '$0', 'Remove this workplace’s implicit expectation. Customer beliefs and self-monitoring need not change immediately.')}
      ${check('guarantee', 'Guarantee $110 after product expense', '$20 reserve', 'Put the modeled earnings shortfall on the employer. The actual top-up may be smaller than the reserve.')}
      <div class="plan-row"><strong>Respond to appearance and expression comments</strong><p>Separate posting an intention from making someone available to follow through.</p><fieldset><legend>Support commitment</legend>${[['none', 'No new commitment · $0'], ['promise', 'Post a support promise · $0'], ['funded', 'Fund training and cover · $8']].map(([id, title]) => `<label><input type="radio" name="support" value="${id}" data-plan="support" data-focus="support-${id}" ${plan.support === id ? 'checked' : ''}>${title}</label>`).join('')}</fieldset></div>
      ${check('breaks', 'Protect the shared break window', '$0 extra', 'Make both five-minute breaks usable through scheduled cover; do not simply ask coworkers to absorb the gap.')}
      ${check('coverage', 'Assign the manager to the floor', '12 minutes', 'Two comment interventions use 3 minutes each; the break window uses 5. At most 11 of the 12 scheduled minutes are needed.')}
      <div class="plan-row"><strong>Include the staff’s account</strong><p>${state.inquiry.voice === 'dismiss' ? 'The complaint is currently filed as sensitivity. You can reopen the staff conversation before publishing.' : 'Staff accounts remain in the record. Recognition matters even when a particular plan cannot remove every pressure.'}</p></div></div>
      <div class="plan-summary${over || (plan.support !== 'none' && (plan.support !== 'funded' || !plan.coverage)) || (plan.breaks && !plan.coverage) ? ' warning' : ''}">${over ? `This plan needs ${money(reserve - available)} more. Use the owner’s phone to discuss reallocating funds, or revise a commitment.` : plan.support === 'promise' ? 'A promise is selected without funded enforcement. It will not automatically bring a manager to a table.' : plan.support === 'funded' && !plan.coverage ? 'Support is funded, but nobody is scheduled to provide it. The replay will preserve that implementation gap.' : plan.breaks && !plan.coverage ? 'Shared breaks are promised, but the staffing gap remains.' : 'The plan fits its budget. Check what it protects and what it leaves in place.'}</div>
      <div class="plan-actions">${button('Walk to the owner’s phone', 'owner', '', true)}${button('Return to the room', 'leave-plan', '', true)}${button('Put this plan into practice', 'publish', '', false, !C.canPublish(state))}</div><p class="plan-disclaimer">All budgets, minutes, costs, and policy effects are fictional design assumptions. They illustrate resources and enforcement, not empirical effect sizes or legal advice.</p></section>`;
  }
  function miniReceipt(outcome, title) {
    return `<section class="mini-receipt"><h3>${title}</h3><dl><div><dt>Base pay</dt><dd>${money(outcome.wages)}</dd></div><div><dt>Same customer tips</dt><dd>${money(outcome.tips)}</dd></div><div><dt>Product expense</dt><dd>−${money(outcome.appearanceCost)}</dd></div><div><dt>Employer top-up</dt><dd>+${money(outcome.employerTopUp)}</dd></div><div class="total"><dt>Take-home*</dt><dd>${money(outcome.takeHome)}</dd></div></dl></section>`;
  }
  function firstReceipt() {
    const before = C.result(state, 'first');
    return `<section class="report-panel"><div class="report-head"><div><h2 tabindex="-1">What the receipt can’t show.</h2><p>Rosa served every order correctly. Her shift also involved managing expectations, deciding how to respond, and negotiating whose time could be used.</p></div></div><div class="report-ledgers">${miniReceipt(before, 'ROSA · FIRST EVENING')}<div><h3>The work around the work</h3><p style="margin-top:12px">Two unsolicited demands concerned appearance or expression. Backup was unavailable.</p><p>Break window: Rosa ${before.rosaBreak} minutes; Maya ${before.mayaBreak} minutes. Preparation: ${before.preparationMinutes} modeled minutes.</p><p>${before.sharedAccount ? 'The workers kept a shared account.' : 'No shared written account was made. Their experiences still deserve to be heard.'}</p></div></div><p class="report-note">${S.khaderTax}</p><p class="report-thesis">Now the question changes: what can someone with authority do that Rosa can’t do alone?</p><div class="plan-actions">${button('Inspect your field notes', 'notes', '', true)}${button('Meet with the manager', 'manager')}</div><p class="plan-disclaimer">*After the modeled product expense, before taxes. Money and time are illustrative. There is no moral grade.</p></section>`;
  }
  function epilogueKind(before, after) {
    const tangible = [after.takeHome > before.takeHome, after.managerHandled > 0, after.breaksProtected].filter(Boolean).length;
    return tangible >= 2 ? 'better' : tangible === 1 || after.makeupOptional ? 'partial' : 'same';
  }
  function quizSection() {
    const items = S.quiz.map((item, i) => {
      const picked = quizAnswers[i];
      const options = item.options.map(([key, label]) => {
        const status = picked === undefined ? '' : key === item.answer ? ' correct' : key === picked ? ' missed' : '';
        return `<button type="button" class="quiz-option${status}" data-action="quiz" data-value="${i}:${key}" data-focus="quiz-${i}-${key}" ${picked !== undefined ? 'aria-disabled="true"' : ''}>${label}</button>`;
      }).join('');
      const feedback = picked === undefined ? '' : `<p class="quiz-why"><strong>${picked === item.answer ? 'Yes.' : 'Not quite.'}</strong> ${item.why}</p>`;
      return `<li><p class="quiz-q">${item.q}</p><div class="quiz-options">${options}</div>${feedback}</li>`;
    }).join('');
    const done = Object.keys(quizAnswers).length;
    return `<details class="quiz"${done ? ' open' : ''}><summary>Check your reading · ${done}/${S.quiz.length} answered (not graded, not saved)</summary><ol>${items}</ol></details>`;
  }
  function ending() {
    const before = C.result(state, 'first'), after = C.result(state);
    const reflection = state.reflection === 'choice' ? 'Rosa’s agency mattered in both shifts. The replay asks what noninterference leaves untouched when the same decision has unequal costs.' : state.reflection === 'money' ? 'Financial protection matters. The rest of the record asks whether the same improvement also gave Rosa backup, time, and a voice.' : 'Your replay directs attention to who can change shared conditions and what makes support practically usable.';
    const rows = [
      ['Appearance rule', '“Polished” quietly includes makeup.', after.makeupOptional ? 'Makeup explicitly optional at this restaurant.' : 'The implicit expectation remains.'],
      ['Handling the comments', 'No usable manager backup.', after.managerHandled ? `Manager handles ${after.managerHandled} of the same requests.` : after.supportAvailable ? 'Cover is available; Rosa chose to handle these exchanges herself.' : after.supportPromised ? 'A promise exists; usable backup does not.' : 'Rosa still carries the encounters.'],
      ['Break time', `Rosa ${before.rosaBreak} min / Maya ${before.mayaBreak} min.`, `Rosa ${after.rosaBreak} min / Maya ${after.mayaBreak} min.${after.breaksProtected ? ' Covered by the manager.' : ' The staffing constraint remains.'}`],
      ['Whose account counts', before.sharedAccount ? 'Rosa and Maya kept a shared account.' : 'Staff experiences were not recorded together.', after.concernsHeard ? 'Their accounts are included or investigated.' : 'Their concerns are filed as personal sensitivity.'],
      ['Preparation', `${before.preparationMinutes} modeled minutes.`, `${after.preparationMinutes} modeled minutes; the appearance decision is unchanged.`],
      ['Internalized monitoring', 'Rosa checks how she will be seen.', 'The habit can persist. No policy instantly rewrites a self.']
    ];
    return `<article class="report-panel"><div class="report-head"><div><h2 tabindex="-1">Same choices. A wider record.</h2><p class="epilogue">${S.epilogue[epilogueKind(before, after)]}</p><p>${reflection}</p></div></div><div class="report-ledgers">${miniReceipt(before, 'FIRST EVENING')}${miniReceipt(after, 'YOUR POLICY REPLAY')}</div><table class="work-ledger"><caption>Work, time, recognition, and power</caption><thead><tr><th scope="col">Condition</th><th scope="col">Before</th><th scope="col">After your plan</th></tr></thead><tbody>${rows.map(row => `<tr>${row.map((value, i) => `<${i ? 'td' : 'th scope="row"'}>${value}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody></table><p class="report-note"><strong>Held fixed:</strong> appearance, motive, customers, bills, order route, attentive service, personal responses, and break decision. The plan and its implementation changed. No choice was converted into a moral score.</p>
      <p class="report-thesis">${S.thesis}</p><p class="report-note">A server who relies on tips to pay rent faces a different decision from a manager who can change workplace policies. Both have choices; their influence and exposure differ. This is Quan Do’s position, developed from the proposal.</p>
      ${quizSection()}<details><summary>The objection: does this make Rosa powerless?</summary><p>No. Her choices remain intentional. Personal refusal and worker solidarity can matter. The argument is that the person most exposed to a penalty should not automatically have to absorb it alone; institutional support can make her agency more usable.</p></details>
      <details><summary>The authors, and where the additional reading enters</summary><p>Bartky examines how gendered discipline shapes bodies and selves, including skills, rewards, and internalized monitoring. Khader distinguishes a reasonable personal strategy from feminism’s goal of changing unequal conditions. They overlap rather than form opposing sides of a makeup debate.</p><p>The full Bartky chapter is the additional reading, as the professor explicitly permitted. Its analysis of gendered discipline (pp. 63–65), bodily and emotional display (68–71), dispersed enforcement (74–75), and resistance (79–82) shapes the actual encounters. Frye’s birdcage and double binds remain required reading. Ahmed and Bailey supply further connections about atmosphere, testimony, and pushback; they are not substituted for that approved additional reading.</p></details>
      <details><summary>What this model cannot establish</summary><p>This is an authored simulation, not a causal study of tipping, a financial forecast, or legal guidance. Resource costs, available cover, breaks, and reactions are fictional assumptions. Customers might behave differently. Race, class, disability, gender identity, and other structures can alter both the norms people face and the resources available to resist; the game does not turn identities into numerical penalties. One restaurant reform does not abolish sexism, erase social surveillance, or represent all women’s lives.</p></details>
      <div class="plan-actions">${button('Read the field notes', 'notes', '', true)}${button('Try a different plan', 'replan')}${button('Return to the title', 'home', '', true)}</div><p class="plan-disclaimer">You have finished this story. ${state.history.length} plan${state.history.length === 1 ? '' : 's'} explored in this run. Your checkpoint is saved locally when storage is available. The take-home figures are net of modeled product expense and before taxes.</p></article>`;
  }

  function render(focus = false, preserveFocus = false) {
    const previousFocus = preserveFocus ? document.activeElement?.dataset.focus : null;
    world.classList.toggle('title-open', state.chapter === 'title');
    const planning = state.chapter === 'manager' && state.stage === 'planning' && (!state.dialog || state.dialog === 'plan');
    const report = state.stage === 'receipt' || state.chapter === 'ending';
    world.classList.toggle('conversation-open', Boolean(state.dialog || planning));
    world.classList.toggle('report-open', report);
    ui.innerHTML = state.chapter === 'title' ? titleScreen() : state.chapter === 'ending' ? ending() : state.stage === 'receipt' ? firstReceipt() : planning ? planEditor() : state.dialog ? conversationContent() : '';
    const role = state.chapter === 'manager' ? 'manager' : 'rosa';
    game.setRole(role);
    game.makeup = state.appearance === true; game.tray = Boolean(state.tray); game.trayId = state.tray;
    game.served = new Set(work().served);
    if (state.table && ['encounter', 'response'].includes(state.stage)) game.served.add(state.table);
    game.planLabel = ['replay', 'ending'].includes(state.chapter) ? (state.plan.optional ? 'MAKEUP OPTIONAL' : state.plan.guarantee ? 'PAY FLOOR $110' : state.plan.support !== 'none' ? 'STAFF SUPPORT' : 'LOOK POLISHED') : 'LOOK POLISHED';
    game.coverScheduled = state.chapter === 'manager' || isReplay() || state.chapter === 'ending' ? state.plan.coverage : false;
    const currentOutcome = state.appearance !== null ? C.result(state, isReplay() || state.chapter === 'ending' ? 'replay' : 'first') : null;
    game.managerSupport = isReplay() && state.stage === 'response' && ['window', 'booth'].includes(state.table) && currentOutcome.handlers[state.table] === 'manager';
    game.supportTarget = state.table === 'window' ? { x: 345, y: 345 } : { x: 615, y: 355 };
    const goal = goals();
    game.active = state.chapter !== 'title' && state.chapter !== 'ending' && !state.dialog && !planning && !report && !notebook.open;
    game.setDestinations(game.active ? goal.ids : [], goal.primary, goal.task);
    document.getElementById('world-role').textContent = chapterName();
    document.getElementById('note-count').textContent = state.notes.length ? `(${state.notes.length})` : '';
    document.getElementById('shift-status').innerHTML = state.chapter === 'manager' ? `<div><span>${money(C.budget(state))}</span><small>Available budget</small></div><div><span>${[Boolean(state.inquiry.voice), state.inquiry.rule, state.inquiry.rota].filter(Boolean).length}/3</span><small>Conditions inspected</small></div>` : state.chapter === 'title' ? '<div><span>Story + workplace strategy</span><small>No timers or morality score</small></div>' : `<div><span>${work().served.length}/3 orders</span><small>${isReplay() ? 'Original route preserved' : 'Attentive service'}</small></div><div><span>${state.tray ? C.tables.find(t => t.id === state.tray).short : 'Tray empty'}</span><small>${state.appearance === null ? 'Before the shift' : state.appearance ? 'Makeup · your choice' : 'No makeup · your choice'}</small></div>`;
    const missionNames = { mirror: 'Get ready at the mirror', kitchen: state.tray ? 'Return / change your tray' : 'Collect an order', window: 'Window table · soup + bread', booth: 'Corner booth · nut-free pasta', regular: 'The regular · tea + toast', maya: 'Talk to Maya', board: state.chapter === 'manager' && C.inquiriesComplete(state) ? 'Build the workplace plan' : 'Inspect the appearance memo', rosa: 'Meet the manager · discuss the staff account', roster: 'Check the staffing roster', phone: 'Call the owner', bench: 'Take your break' };
    document.getElementById('mission-tray').innerHTML = game.active && goal.ids.length ? `<details><summary>Tasks & people</summary><ul>${goal.ids.map(id => `<li><button type="button" data-go="${id}">${missionNames[id]}${id === goal.primary ? '<small>Suggested next task</small>' : ''}</button></li>`).join('')}</ul></details>` : '';
    ui.querySelectorAll('[data-portrait]').forEach(canvas => game.portrait(canvas, canvas.dataset.portrait));
    if (state.dialog || planning || report) { document.getElementById('world-speech').hidden = true; game.speechTimer = 0; }
    document.title = `The Rigged Menu · ${chapterName()}`;
    if (previousFocus) ui.querySelector(`[data-focus="${previousFocus}"]`)?.focus({ preventScroll: true });
    else if (focus) {
      const heading = ui.querySelector('h2');
      if (heading) heading.focus({ preventScroll: true });
      else document.getElementById('restaurant').focus({ preventScroll: true });
      if (innerWidth < 601 && ui.children.length) ui.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }

  function noteMarkup(id) {
    const note = S.notes[id];
    return `<section class="field-note" id="note-${id}"><h3>${note.title}</h3><p class="author">${note.author}</p><p><strong>In your shift:</strong> ${note.event}</p><p>${note.explanation}</p><p class="note-question">${note.question}</p><p class="citation">${note.source}</p></section>`;
  }
  function renderReading() {
    document.querySelectorAll('[data-reading]').forEach(button => button.setAttribute('aria-current', button.dataset.reading === readingTab ? 'page' : 'false'));
    document.getElementById('notebook-title').textContent = ({ notes: 'Your field notes', concepts: 'The concepts in play', sources: 'Readings & source access', help: 'Pause / how to play' })[readingTab];
    if (readingTab === 'notes') reading.innerHTML = state.notes.length ? `<p class="source-note">Observations are collected through the story, not awarded for choosing a morally preferred response.</p>${state.notes.map(noteMarkup).join('')}` : '<div class="notebook-empty"><h3>The shift is still ahead of you.</h3><p>Notes will connect what happens in the restaurant to the readings. The Concepts tab is available if you want the complete framework first.</p></div>';
    if (readingTab === 'concepts') reading.innerHTML = Object.keys(S.notes).map(noteMarkup).join('');
    if (readingTab === 'sources') reading.innerHTML = source.sourcesHTML;
    if (readingTab === 'help') reading.innerHTML = `<div class="notebook-help"><p>This is a branching workplace story, with order handling and a resource plan. There is no countdown, dexterity grade, or feminist virtue score.</p><h3>Move through the restaurant</h3><p>You see through Rosa’s eyes. WASD walks and strafes; left/right arrows turn; up/down arrows walk; Page Up/Down looks vertically. Click the scene or Mouse look to capture the mouse, or hold the right mouse button and drag to look. Escape releases the mouse and opens help. On touchscreens, drag the scene to look and hold a direction button to walk. Aim at a nearby person or object and press E / Interact. Tasks & people and the Walk button guide Rosa through the room and interact on arrival. If WebGL is unavailable, a labeled classic view offers the same story with click-to-walk controls.</p><h3>Choose and serve an order</h3><p>At the kitchen, choose one tray. Deliver it to its matching table. If you choose the wrong dish, inspect the table or return the tray to the pass. Correcting an order does not change Rosa’s appearance or turn service into an explanation for unequal tips.</p><h3>Work with different kinds of power</h3><p>The camera stays with Rosa, including the staff meeting. Rosa chooses her appearance, responses, route, and break decision. In the meeting you explore commitments that require the manager’s authority: hearing staff, checking rules and cover, negotiating resources, and building a plan. The replay preserves Rosa’s original decisions so changes can be traced to that plan.</p><h3>Save, pause, or present</h3><p>Your checkpoint is saved in this browser when local storage is available. Returning to the title keeps it. The presentation route starts from a clearly labeled, prepared manager checkpoint; it is a shortcut for a 3–5 minute demonstration, not a claim that you played the first chapter.</p><div class="settings"><label><input type="checkbox" id="help-hide-comment" ${state.hideComment ? 'checked' : ''}>Hide quoted customer comments</label><label><input type="checkbox" id="reduced-motion" ${game.reduced ? 'checked' : ''}>Reduce ambient animation</label></div><div class="actions">${button('Return to title, keep checkpoint', 'home', '', true)}${button('Erase checkpoint and start over', 'reset', '', true)}</div><p class="citation">All characters and dialogue are fictional. Numeric money, preparation, break, and budget values are illustrative design assumptions, not research findings or legal guidance.</p></div>`;
  }
  function openReading(tab) {
    readingTab = tab; game.active = false; game.keys.clear(); game.path = [];
    renderReading(); if (!notebook.open) notebook.showModal();
  }
  function closeReading() { if (notebook.open) notebook.close(); }
  notebook.addEventListener('close', () => render(false));
  document.getElementById('close-notebook').addEventListener('click', closeReading);
  document.getElementById('notebook-button').addEventListener('click', () => openReading('notes'));
  document.getElementById('sources-button').addEventListener('click', () => openReading('sources'));
  document.getElementById('pause-button').addEventListener('click', () => openReading('help'));
  document.getElementById('fullscreen-button').addEventListener('click', async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
    catch { notify('Fullscreen is unavailable here. You can still play in this window.'); }
  });
  document.addEventListener('fullscreenchange', () => { const button = document.getElementById('fullscreen-button'); button.textContent = document.fullscreenElement ? 'Windowed' : 'Expand'; button.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement))); });

  function act(action, value) {
    const map = { start: 'START', demo: 'DEMO', appearance: 'APPEARANCE', motive: 'MOTIVE', maya: 'MAYA', dish: 'DISH', response: 'RESPONSE', 'finish-table': 'FINISH_TABLE', break: 'BREAK', continue: 'CONTINUE', manager: 'MANAGER', hear: 'HEAR', 'read-rule': 'READ_RULE', staffing: 'STAFFING', funding: 'FUNDING', 'leave-plan': 'LEAVE_PLAN', publish: 'PUBLISH', reflect: 'REFLECT', replan: 'REPLAN', reset: 'RESET', 'return-tray': 'RETURN_TRAY' };
    if (action === 'notes') { openReading('notes'); return; }
    if (action === 'note') { openReading(state.notes.includes(value) ? 'notes' : 'concepts'); document.getElementById(`note-${value}`)?.scrollIntoView({ block: 'start' }); return; }
    if (action === 'quiz') {
      const [index, key] = value.split(':');
      if (quizAnswers[index] !== undefined) return;
      quizAnswers = { ...quizAnswers, [index]: key };
      const panel = ui.querySelector('.report-panel'), scroll = panel ? panel.scrollTop : 0;
      render(false, true);
      const next = ui.querySelector('.report-panel'); if (next) next.scrollTop = scroll;
      return;
    }
    if (action === 'resume') {
      if (!checkpoint) return;
      state = C.restore(checkpoint); game.setRole(state.chapter === 'manager' ? 'manager' : 'rosa', true); render(true); return;
    }
    if (action === 'home') { closeReading(); save(); state = C.initial(); game.setRole('rosa', true); render(true); return; }
    if (action === 'owner') { dispatch({ type: 'LEAVE_PLAN' }, false); game.go('phone'); return; }
    if (action === 'reset') closeReading();
    if (map[action]) dispatch({ type: map[action], value: ['appearance', 'staffing'].includes(action) ? value === 'yes' : value });
  }
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (target && !target.disabled) act(target.dataset.action, target.dataset.value);
    const destination = event.target.closest('[data-go]');
    if (destination) { document.querySelector('.mission-tray details')?.removeAttribute('open'); game.go(destination.dataset.go); }
    const tab = event.target.closest('[data-reading]');
    if (tab) { readingTab = tab.dataset.reading; renderReading(); }
  });
  document.addEventListener('change', event => {
    const element = event.target;
    if (element.dataset.plan) dispatch({ type: 'PLAN', key: element.dataset.plan, value: element.type === 'checkbox' ? element.checked : element.value }, false);
    if (['hide-comment', 'help-hide-comment'].includes(element.id)) { dispatch({ type: 'HIDE_COMMENT', value: element.checked }, false); if (notebook.open) renderReading(); }
    if (element.id === 'reduced-motion') { game.reduced = element.checked; }
  });
  document.addEventListener('keydown', event => {
    if (notebook.open || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if (event.key === 'Escape') { event.preventDefault(); openReading('help'); }
    if (/^[1-3]$/.test(event.key)) {
      const options = ui.querySelectorAll('.dialogue-option');
      if (options[Number(event.key) - 1]) { event.preventDefault(); options[Number(event.key) - 1].click(); }
    }
  });
  window.addEventListener('beforeunload', save);
  /* Small handle for autoplay.js: read state, take the same actions a player can. */
  window.MenuApp = { state: () => state, goals, act, visit, dispatch, game, ui, notebookOpen: () => notebook.open, notify };
  window.getRestaurantState = () => ({ ...game.snapshot(), chapter: state.chapter, stage: state.stage, dialog: state.dialog, trayId: state.tray, campaign: JSON.parse(JSON.stringify(state)) });
  render();
})();
