/* Autoplay: plays the story hands-free for presentations, following the demo guide.
   It only uses the actions a player has (walking to a task, clicking a choice), so the
   campaign rules, checkpoints and replay guarantees stay exactly the same. A talking-point
   panel explains each key screen so the demo doubles as a guided presentation. */
(function () {
  'use strict';
  const A = window.MenuApp, C = window.MenuCampaign;
  if (!A || !C) return;

  /* One coherent demo path through the argument: no makeup for comfort, keep a shared
     account with Maya, ask for backup, ask for shared cover, then a fully funded plan. */
  const SCRIPT = {
    appearance: 'no', motive: 'comfort', maya: 'record',
    route: ['window', 'booth', 'regular'],
    responses: { window: 'backup', booth: 'backup', regular: 'collective' },
    breakChoice: 'together', hear: 'listen', staffing: 'yes', funding: 'reallocate', reflect: 'conditions'
  };
  /* The policy board is built step by step. The posted promise comes first on purpose,
     so the warning about an unfunded promise is visible before it is replaced. */
  const PLAN_STEPS = [
    { key: 'optional', value: true, talk: 'Making makeup optional removes the workplace rule. It cannot change what customers reward with tips, so the rule alone is not enough.' },
    { key: 'guarantee', value: true, talk: 'The $110 guarantee moves the $20 gap from Rosa onto the employer, the party with the power to absorb it.' },
    { key: 'support', value: 'promise', talk: 'First, only a posted support promise. Read the warning: a promise with no person scheduled to act on it is a policy on paper.', hold: 9000, show: '.plan-summary' },
    { key: 'support', value: 'funded', talk: 'Now the support is funded with training and cover, so someone can actually step in when Rosa asks.' },
    { key: 'breaks', value: true, talk: 'Protecting the shared break means neither worker has to give up her rest to cover the other: the double bind is removed.' },
    { key: 'coverage', value: true, talk: 'The manager is scheduled on the floor. Responsibility follows power: these are changes only the manager can make.' }
  ];
  const ENDING_STEPS = [
    { find: '.epilogue', talk: 'Same choices, same customers. Only the conditions changed, so every difference on this page comes from the rules, not from Rosa.' },
    { find: '.report-ledgers', talk: 'Before: $90. After: $110. The employer covers the gap instead of Rosa paying a “beauty and harassment tax” (Khader).' },
    { find: '.work-ledger', talk: 'Backup, breaks and whose account counts all changed. Internalized monitoring did not. Frye’s birdcage: each wire looks small alone, and fixing one leaves the others in place.', hold: 13000 },
    { find: '.report-thesis', talk: 'Thesis: feminists should challenge norms that reinforce inequality, but what we expect of someone should depend on what they can change and what resisting would cost them.', hold: 13000 },
    { find: '.quiz', open: true, click: '[data-action=quiz][data-value$=":politics"]', talk: 'Check your reading: Bartky criticizes a political position, a feminism that accepts conventional beauty standards, not individual women who wear makeup.' },
    { find: 'details:not(.quiz)', open: true, talk: 'Objection: does this make Rosa powerless? No. Her choices stayed hers. Support makes her agency usable instead of costly.' },
    { find: null, talk: 'Additional reading: Bartky’s full chapter, on how these pressures are spread across ordinary interactions. Thank you.', hold: 8000 }
  ];
  const SPEEDS = [1, 1.5, 2, 3];
  const WALK_TIMEOUT_MS = 20000, CLICK_PREVIEW_MS = 1100, POLL_MS = 400, QUIZ_CLICK_MS = 2500;
  const TALK_BASE_MS = 2600, TALK_MS_PER_CHAR = 52, TALK_MAX_MS = 18000;

  let running = false, paused = false, speedIndex = 0, timer = null, clickTimer = null;
  let lastKey = '', walkStartedAt = 0, planStep = 0, endingStep = 0, visitedBoard = false;
  const speed = () => SPEEDS[speedIndex];

  /* ---------- talking points, keyed to what is on screen ---------- */
  function encounterTalk(t, replay) {
    if (t === 'window') return replay ? 'Same guest, same comment, same request for backup.' : 'He wants a smile with his soup. Bartky treats smiling and deference as part of feminine display: unpaid emotional work.';
    if (replay) return '';
    if (t === 'booth') return 'An appearance comment. Again Rosa asks for help.';
    return '“Nobody is forcing you.” This is the judgment myth: Khader argues that stopping at “it’s her choice” hides the conditions that make some choices cost more.';
  }
  function responseTalk(t, replay) {
    if (t === 'regular') return replay ? '' : 'Rosa’s answer points to the argument: changing a shared rule protects more people than one person refusing alone.';
    if (replay) return 'This time the manager steps in. Rosa did not change; the conditions did.';
    return t === 'window' ? 'She asked for backup, but nobody is available. Asking does not create a person who can help. Watch this moment in the replay.' : '';
  }
  function talkFor(s) {
    const replay = s.chapter === 'replay', d = s.dialog;
    if (s.stage === 'receipt' && !d) return 'Rosa took home $90. Beyond serving food, she handled two comments alone and lost her break. Khader calls this a “beauty and harassment tax.”';
    if (d === 'encounter') return encounterTalk(s.table, replay);
    if (d === 'response') return responseTalk(s.table, replay);
    const hearing = 'Alison Bailey describes “pushback” that keeps injustice from being recognized. Dismissing the staff as “sensitive” would be that move. The manager listens instead.';
    const talks = {
      maya: replay ? '' : 'Maya was told she was “bringing negativity” for naming the comments. Sara Ahmed: naming sexism can make you look like the problem.',
      handbook: 'The memo only says “polished,” but everyone knows it means makeup. Normative femininity: social standards for how women should look. Bartky shows they work without being written down.',
      appearance: 'Rosa checks herself in the mirror, watching how she will be seen. Bartky calls this self-discipline: we become our own supervisors. Neither choice is graded.',
      motive: 'Her reasons are her own. The game does not treat a woman who enjoys makeup as brainwashed, or one who skips it as more feminist.',
      'motive-result': 'Rosa’s rent is due, so tips matter. The cost of a choice depends on the conditions around it.',
      break: replay ? '' : 'With nobody covering the floor, Rosa’s break costs Maya hers. Marilyn Frye calls this a double bind: every option carries a penalty.',
      'break-result': replay ? 'Now both workers get five minutes. Scheduled cover replaced the double bind.' : 'Rosa asked for cover; nobody came, so both workers got zero minutes.',
      'manager-intro': 'This is the argument. Rosa cannot change these rules; the manager can. Responsibility should follow power and the cost of resisting.',
      hearing, 'collective-manager': hearing,
      roster: 'A sign saying “ask for help” does not put anyone on the floor. Support needs an actual person.',
      funding: (s.demo ? 'Prepared checkpoint: in Act 1 Rosa went without makeup, asked for backup twice and asked for shared break cover. ' : '') + 'Even the budget is someone’s decision: the owner can redirect $8.',
      'replay-intro': 'Same customers, same choices, same service. Only the rules are different, so any difference comes from the rules, not from Rosa.',
      reflection: 'Even under the new rules Rosa still checks herself. A policy cannot erase internalized discipline in one evening: Bartky’s point about how deep these standards go.'
    };
    return talks[d] || '';
  }
  const talkHold = (talk, hold) => talk ? Math.min(TALK_MAX_MS, hold || TALK_BASE_MS + talk.length * TALK_MS_PER_CHAR) : 0;

  /* ---------- control bar ---------- */
  const bar = document.createElement('div');
  bar.id = 'autoplay-bar'; bar.hidden = true; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Autoplay controls');
  bar.innerHTML = '<div class="autoplay-row"><span class="autoplay-badge">▶ Autoplay</span><span id="autoplay-caption" aria-live="polite"></span>'
    + '<button type="button" data-auto="pause">Pause</button><button type="button" data-auto="speed">Speed 1×</button><button type="button" data-auto="stop">Stop</button></div>'
    + '<p id="autoplay-talk" aria-live="polite" hidden></p>';
  document.getElementById('game-viewport').appendChild(bar);
  const caption = bar.querySelector('#autoplay-caption'), talkBox = bar.querySelector('#autoplay-talk');
  const pauseButton = bar.querySelector('[data-auto=pause]'), speedButton = bar.querySelector('[data-auto=speed]');
  const worldButton = document.getElementById('autoplay-button');
  /* Keep story panels clear of the bar: publish its height for the layout to reserve. */
  const BAR_GAP_PX = 22;
  new ResizeObserver(() => document.body.style.setProperty('--autoplay-space', `${bar.offsetHeight + BAR_GAP_PX}px`)).observe(bar);

  function syncWorldButton() {
    if (!worldButton) return;
    worldButton.textContent = running ? 'Stop autoplay' : 'Autoplay';
    worldButton.setAttribute('aria-pressed', String(running));
  }
  function setCaption() {
    const heading = A.ui.querySelector('h2');
    caption.textContent = paused ? 'Paused' : heading ? heading.textContent : A.goals().task || '';
  }
  /* The last talking point stays up while Rosa walks, giving the presenter time to finish it. */
  function setTalk(text) {
    talkBox.textContent = text || ''; talkBox.hidden = !text;
  }
  /* Assisted walking follows the autoplay speed; manual walking is never changed. */
  function applyWalkSpeed() { A.game.assistScale = running ? speed() : 1; }
  function schedule(ms) { clearTimeout(timer); if (running) timer = setTimeout(tick, ms / speed()); }

  function start(mode) {
    stop(false);
    if (mode === 'full') A.act('start');
    if (mode === 'demo') A.act('demo');
    running = true; paused = false; lastKey = ''; planStep = 0; endingStep = 0; visitedBoard = false;
    talkBox.hidden = true; talkBox.textContent = '';
    applyWalkSpeed(); bar.hidden = false; document.body.classList.add('autoplaying'); pauseButton.textContent = 'Pause'; syncWorldButton();
    A.notify('Autoplay is on. Talking points appear under the bar at the top left. Pause or stop at any time.');
    schedule(1500);
  }
  function hideBar() {
    running = false; clearTimeout(timer); clearTimeout(clickTimer); applyWalkSpeed();
    bar.hidden = true; document.body.classList.remove('autoplaying'); syncWorldButton();
    document.querySelectorAll('.auto-pick').forEach(element => element.classList.remove('auto-pick'));
  }
  function stop(announce = true) {
    hideBar();
    if (announce) A.notify('Autoplay stopped. You have control again.');
  }
  function finish() {
    hideBar();
    A.notify('Autoplay finished. Scroll the comparison, or choose “Try a different plan.”');
  }
  function togglePause() {
    paused = !paused; pauseButton.textContent = paused ? 'Resume' : 'Pause'; setCaption();
    if (!paused) schedule(300);
  }

  /* ---------- deciding what to do ---------- */
  const q = selector => A.ui.querySelector(selector);
  const pickFor = {
    appearance: () => q(`[data-action=appearance][data-value=${SCRIPT.appearance}]`),
    motive: () => q(`[data-action=motive][data-value=${SCRIPT.motive}]`),
    maya: () => q(`[data-action=maya][data-value=${SCRIPT.maya}]`) || q('[data-action=continue]'),
    kitchen: s => { const next = SCRIPT.route.find(id => !s.first.served.includes(id)); return q(`[data-action=dish][data-value=${next}]`) || q('[data-action=dish]'); },
    encounter: s => q(`[data-action=response][data-value=${SCRIPT.responses[s.table]}]`) || q('[data-action=response]'),
    break: () => q(`[data-action=break][data-value=${SCRIPT.breakChoice}]`) || q('[data-action=break]'),
    hearing: () => q(`[data-action=hear][data-value=${SCRIPT.hear}]`),
    'collective-manager': () => q(`[data-action=hear][data-value=${SCRIPT.hear}]`),
    rule: () => q('[data-action=read-rule]'),
    roster: () => q(`[data-action=staffing][data-value=${SCRIPT.staffing}]`),
    funding: () => q(`[data-action=funding][data-value=${SCRIPT.funding}]`),
    reflection: () => q(`[data-action=reflect][data-value=${SCRIPT.reflect}]`),
    'return-tray': () => q('[data-action=return-tray]')
  };
  const fallbackPick = () => q('[data-action=continue]') || q('[data-action=finish-table]') || q('.dialogue-actions button');
  const screenKey = s => JSON.stringify([s.chapter, s.stage, s.dialog, s.table, s.tray, s.first.served.length, s.replay.served.length]);

  /* Give viewers time to read: longer text stays on screen longer. */
  function readingTime() {
    const length = (A.ui.textContent || '').length;
    return Math.min(11000, Math.max(2400, 1600 + length * 24));
  }
  /* Wait once per new screen so it can be read and its talking point spoken, then act. */
  function readFirst(s) {
    const key = screenKey(s);
    if (key === lastKey) return false;
    lastKey = key; setCaption();
    if (s.dialog === 'handbook') visitedBoard = true;
    const talk = talkFor(s); if (talk || s.dialog) setTalk(talk);
    schedule(Math.max(readingTime(), talkHold(talk))); return true;
  }
  function choose(element, after = 700) {
    if (!element) { schedule(POLL_MS); return; }
    element.classList.add('auto-pick');
    element.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    clickTimer = setTimeout(() => {
      if (!running) return;
      element.classList.remove('auto-pick'); lastKey = ''; element.click(); schedule(after);
    }, CLICK_PREVIEW_MS / speed());
  }

  function highlightPlanRow(step) {
    A.ui.querySelectorAll('.plan-row.auto-pick').forEach(row => row.classList.remove('auto-pick'));
    const focus = step.key === 'support' ? `support-${step.value}` : step.key;
    const row = q(`[data-focus="${focus}"]`)?.closest('.plan-row');
    row?.classList.add('auto-pick');
    row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function planningStep(s) {
    if (readFirst(s)) return;
    if (C.cost(s.plan) > C.budget(s) || (s.funding === 'hold' && SCRIPT.funding === 'reallocate')) {
      planStep = 0; choose(q('[data-action=owner]'), 900); return;
    }
    if (planStep < PLAN_STEPS.length) {
      const step = PLAN_STEPS[planStep++];
      if (s.plan[step.key] !== step.value) A.dispatch({ type: 'PLAN', key: step.key, value: step.value }, false);
      highlightPlanRow(step); setTalk(step.talk);
      if (step.show) setTimeout(() => q(step.show)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 400);
      lastKey = screenKey(A.state());
      schedule(talkHold(step.talk, step.hold)); return;
    }
    setTalk('Put the plan into practice, then replay the same evening under the new rules.');
    choose(q('[data-action=publish]'), 1200);
  }

  function clickQuizOption(selector) {
    const option = q(selector);
    if (!option) return;
    option.classList.add('auto-pick');
    clickTimer = setTimeout(() => {
      if (!running) return;
      option.click();
      q('.quiz-why')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, QUIZ_CLICK_MS / speed());
  }
  function endingTour() {
    if (endingStep >= ENDING_STEPS.length) { finish(); return; }
    const step = ENDING_STEPS[endingStep++];
    const target = step.find ? q(step.find) : null;
    if (target && step.open) target.open = true;
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTalk(step.talk);
    if (step.click) clickQuizOption(step.click);
    schedule(talkHold(step.talk, step.hold));
  }

  function walkTarget(s) {
    if (s.chapter === 'first' && s.appearance === null) {
      if (s.first.maya === null) return 'maya';
      if (!visitedBoard) return 'board';
    }
    if (s.chapter === 'manager' && C.inquiriesComplete(s) && s.funding === 'hold' && SCRIPT.funding === 'reallocate') return 'phone';
    return A.goals().primary;
  }
  function walkStep(s) {
    const game = A.game, target = walkTarget(s);
    if (!target) { schedule(POLL_MS); return; }
    if (game.path.length > 0 || game.autoInteract) {
      if (Date.now() - walkStartedAt > WALK_TIMEOUT_MS) { game.path = []; game.autoInteract = false; A.visit(target); }
      schedule(POLL_MS); return;
    }
    caption.textContent = A.goals().task || '';
    walkStartedAt = Date.now();
    game.go(target);
    if (!game.path.length && !game.autoInteract) A.visit(target);
    schedule(POLL_MS);
  }

  function tick() {
    if (!running) return;
    if (paused || A.notebookOpen()) { schedule(500); return; }
    const s = A.state();
    if (s.chapter === 'title') { stop(false); return; }
    if (s.chapter === 'ending') { if (!readFirst(s)) endingTour(); return; }
    const planning = s.chapter === 'manager' && s.stage === 'planning' && (!s.dialog || s.dialog === 'plan');
    if (s.stage === 'receipt' && !s.dialog) { if (!readFirst(s)) choose(q('[data-action=manager]'), 1200); return; }
    if (planning) { planningStep(s); return; }
    if (s.dialog) { if (!readFirst(s)) choose((pickFor[s.dialog] || fallbackPick)(s) || fallbackPick()); return; }
    lastKey = '';
    walkStep(s);
  }

  /* ---------- entry points ---------- */
  document.addEventListener('click', event => {
    const launch = event.target.closest('[data-autoplay]');
    if (launch) { start(launch.dataset.autoplay); return; }
    const control = event.target.closest('[data-auto]');
    if (control?.dataset.auto === 'pause') togglePause();
    if (control?.dataset.auto === 'stop') stop();
    if (control?.dataset.auto === 'speed') { speedIndex = (speedIndex + 1) % SPEEDS.length; speedButton.textContent = `Speed ${speed()}×`; applyWalkSpeed(); }
    if (event.target.closest('#autoplay-button')) { if (running) stop(); else start(A.state().chapter === 'title' ? 'full' : 'here'); }
  });
  window.MenuAutoplay = { start, stop, togglePause, running: () => running };
})();
