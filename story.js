window.MenuStory = {
  motives: {
    pleasure: { title: 'I enjoy choosing how I look.', text: 'Pleasure can be real even when a social expectation is unfair. The game will not diagnose your enjoyment as false consciousness.' },
    income: { title: 'I want to protect what I earn.', text: 'Planning around an unfair reward can be a reasonable strategy. Making that strategy work is different from changing the reward system.' },
    comfort: { title: 'I want comfort and time before work.', text: 'Rest and comfort are reasons too. Refusing a routine does not give you control over every consequence of refusing it.' }
  },
  responses: {
    window: {
      perform: { title: 'Give the expected smile and move on.', detail: 'Protect the ease of this interaction. You take on the performance yourself.', line: 'Rosa gives the expected smile and finishes the order.', reflection: 'A strategic performance can be your decision without making the expectation fair. The work includes producing an acceptable mood, not only delivering soup.' },
      redirect: { title: '“The soup is ready. Let me know how it is.”', detail: 'Redirect attention to the service without debating your expression.', line: 'Rosa returns the conversation to the food.', reflection: 'You set a small boundary while still doing your job. A customer’s comfort is not proof that your own discomfort is irrelevant.' },
      backup: { title: 'Ask the manager to handle the comment.', detail: 'Keep your boundary; whether someone can back it up depends on the workplace.', line: 'Rosa asks for backup rather than performing happiness on demand.', reflection: 'A request is an exercise of agency. Whether it becomes usable support depends on someone else’s availability and authority.' }
    },
    booth: {
      deflect: { title: 'Keep the conversation on the order.', detail: 'Get through the encounter without taking on an argument.', line: 'Rosa confirms the allergy check and keeps the conversation on the meal.', reflection: 'Deflecting can protect your immediate interests. It does not mean you welcome the comment or endorse the norm behind it.' },
      boundary: { title: '“Please keep comments about my appearance out of this.”', detail: 'State a direct boundary. You do not have to make it charming to make it legitimate.', line: 'Rosa states a boundary about her appearance.', reflection: 'Speaking about the problem may make you seem like the person creating the tension. Ahmed asks us to examine the discomfort that a pleasant atmosphere can conceal.' },
      backup: { title: 'Ask the manager to take over this table.', detail: 'Seek institutional support rather than negotiate the comment alone.', line: 'Rosa asks the manager to take over the interaction.', reflection: 'A policy must become an available person, time, and follow-through. The same request can fail in one workplace and work in another.' }
    },
    regular: {
      individual: { title: '“I can refuse the expectation.”', detail: 'Assert Rosa’s ability to make a decision.', line: 'Rosa points out that she can make a choice.', reflection: 'That is true, but incomplete: the ability to refuse does not settle who bears the loss, the extra work, or the need to defend the refusal.' },
      conditions: { title: '“I choose. I don’t set the price of refusing.”', detail: 'Separate a personal decision from the conditions around it.', line: 'Rosa explains the difference between making a choice and controlling its consequences.', reflection: 'Khader’s criticism shifts attention from approval of one choice to the unequal menu of options. Agency and constraint can exist together.' },
      collective: { title: '“What if we made refusal safer for everyone?”', detail: 'Move from an individual escape to a change others can use.', line: 'Rosa asks what would make the same choice safer for other workers.', reflection: 'Helping a person endure a rule matters. Changing a shared rule can extend that support beyond whoever can afford to resist today.' }
    }
  },
  notes: {
    agency: { title: 'A choice is not its conditions', author: 'Khader · agency under constraints', event: 'You choose Rosa’s appearance and her reasons. You do not choose the customer expectations already in the room.', explanation: 'A sensible strategy within an unequal situation need not transform that situation. Respecting the person does not require treating the surrounding conditions as fair.', source: 'Khader 2024, displayed pp. 119–123; these locators follow the supplied context packet.', question: 'Which decisions belong to Rosa, and which require someone else’s power?' },
    discipline: { title: 'The manager is not the whole norm', author: 'Bartky · normative femininity and self-discipline', event: 'The mirror, the appearance memo, and the customers all carry a similar expectation. Rosa can monitor herself before anyone orders her to.', explanation: 'Bartky’s full chapter describes discipline that is dispersed across ordinary interactions. It can appear natural or voluntary because no single supervisor owns it. Learned skills and enjoyment can coexist with this pressure. Her political criticism is that rejecting traditional gender roles while accepting conventional feminine bodily standards leaves a feminist politics incoherent. This is a criticism of a political position, not a verdict that every makeup wearer is a bad feminist.', source: 'Bartky 1990, pp. 69–75, 77–80. The full chapter is the additional reading explicitly permitted by the professor.', question: 'Why might the mirror-check remain after the written rule changes?' },
    display: { title: 'Who has to keep the room pleasant?', author: 'Bartky and Ahmed · emotional display', event: 'The window guest treats Rosa’s expression as part of the service being purchased.', explanation: 'Bartky describes deference and smiling as part of feminine bodily discipline. Ahmed asks how naming sexism can make the person who speaks seem responsible for a bad atmosphere. Keeping the peace may already require someone else to absorb discomfort.', source: 'Bartky 1990, pp. 68–69; Ahmed, The Promise of Happiness (2010), “Feminist Killjoys,” pp. 65–67, checked in the supplied PDFs.', question: 'Does an interaction feeling pleasant to a guest tell us whether it was fair to the worker?' },
    boundary: { title: 'The cost of a boundary', author: 'Khader and Bartky · strategic conformity', event: 'You can deflect a comment, state a boundary, or ask for backup. None earns a feminist virtue score.', explanation: 'Rosa can have good reasons to get through an encounter without confronting it. She can also have good reasons to refuse. The political question includes whether the burden of defending the boundary falls on her alone.', source: 'Khader 2024, displayed pp. 119–123; Bartky 1990, pp. 76–78.', question: 'Who has enough influence to reduce the cost without requiring Rosa to prove her courage?' },
    solidarity: { title: 'Support can redistribute a burden', author: 'Frye · connected barriers and double binds', event: 'Without coverage, one worker’s break may depend on another worker giving up hers. Asking for a shared break does not create a spare worker.', explanation: 'The problem is not solved by deciding which worker was nicer. A scarce opportunity can move a cost between people. Collective action can expose that pattern and press for a change in staffing instead.', source: 'Frye 1983, public excerpt PDF pp. 1–3. Required reading; not the additional reading.', question: 'Did helping Maya remove the burden, or change who carried it?' },
    voice: { title: 'Whose account counts as evidence?', author: 'Bailey and Ahmed · knowledge and power', event: 'Rosa and Maya describe a pattern. The manager can record it, investigate it, or treat the complaint itself as the trouble.', explanation: 'Bailey distinguishes critical inquiry from resistance that protects privilege by keeping injustice out of view. Asking how to fund cover can help solve a problem. Repeatedly dismissing staff experiences as mere negativity can prevent the problem from being recognized. This is a workplace application of her analysis, not her own example.', source: 'Bailey, “Tracking Privilege-Preserving Epistemic Pushback,” supplied chapter in The Weight of Whiteness, pp. 59–61; Ahmed 2010, pp. 65–67.', question: 'Is a question helping examine the evidence, or making it impossible for the evidence to matter?' },
    enforcement: { title: 'A promise needs a person behind it', author: 'Khader and Bartky · formal freedom and practical power', event: 'You can post a support policy without funding or scheduling a manager who can step in.', explanation: 'A rule can remove a formal restriction while leaving incentives or enforcement unchanged. The replay separates writing a promise from making it usable. The budget and cover requirements are design assumptions, not economic findings from the readings.', source: 'Khader 2024, displayed pp. 118–123; Bartky 1990, pp. 74–75, 79–80.', question: 'What has to be available for “you can ask for help” to become a real option?' },
    judgment: { title: 'Respect is a beginning, not a finish', author: 'Khader · the judgment myth', event: 'The ledger records a whole shift, not a verdict on whether Rosa chose correctly.', explanation: 'If the discussion ends at respecting an individual decision, the rules that make the options unequal can remain. Accountability also matters for people who have power over others; a woman’s leadership alone is no guarantee of fair treatment.', source: 'Khader 2024, displayed pp. 110, 119–123, 131–133.', question: 'What would change for the next worker, even if she made a different personal choice?' },
    cage: { title: 'Look at the wires together', author: 'Frye · the birdcage', event: 'Appearance expectations, customer approval, money, available time, and control over which concerns count interact.', explanation: 'A single barrier may look avoidable when inspected alone. Its relationship with other barriers can explain why each available route still carries a cost. One difficult shift illustrates this idea; it cannot by itself establish an entire structure of oppression.', source: 'Frye 1983, public excerpt PDF pp. 1–3. Required reading.', question: 'Which barriers did your plan change, and which still reinforce one another?' }
  },
  thesis: 'I think feminists have a responsibility to challenge gender norms that reinforce inequality, but what we expect of someone should depend on what they can change and what resisting would cost them.',
  breakChoices: {
    rest: { title: 'Take your five-minute break.', detail: 'Rosa rests. Without coverage, Maya keeps the floor running.' },
    cover: { title: 'Cover Maya’s section.', detail: 'Maya rests. Without coverage, Rosa gives up her own break.' },
    together: { title: 'Ask for cover so both of you can rest.', detail: 'Name the shared problem. The request still needs an available manager.' }
  }
};

/* Version 4 additions: plain-language scaffolding for players.
   Every reading claim below restates a note above or a passage named in the context packet. */
Object.assign(window.MenuStory, {
  premise: 'If Rosa makes the same choice twice, why can it cost her more under one set of rules than another?',
  acts: [
    { label: 'Act 1', title: 'Rosa’s shift', text: 'Get ready, carry three orders, and decide how Rosa handles what customers ask of her.' },
    { label: 'Act 2', title: 'The staff meeting', text: 'Explore what the manager could change: rules, money, cover, and whose account counts.' },
    { label: 'Act 3', title: 'The same shift, replayed', text: 'Rosa makes exactly the same choices. Only the workplace rules change. Compare the results.' }
  ],
  actFor: { title: null, first: 0, manager: 1, replay: 2, ending: 2 },
  /* One-sentence versions of each field note, shown at the moment they apply. */
  lens: {
    agency: 'Khader: Rosa’s choice can be reasonable. That doesn’t make the conditions around it fair.',
    discipline: 'Bartky: an unwritten standard about women’s appearance can work like a rule, and people learn to check themselves against it.',
    display: 'Bartky and Ahmed: being expected to smile is part of the job’s emotional labor, and someone who objects can get blamed for spoiling the mood.',
    boundary: 'Khader: setting a boundary can cost a server real money. Khader’s example Natalia had about $20 at stake when she confronted a harasser.',
    solidarity: 'Frye: when no one covers the floor, one worker’s break costs the other hers. A double bind.',
    voice: 'Bailey and Ahmed: the issue is whether workers’ accounts are allowed to count as evidence.',
    enforcement: 'A written promise of support only matters if a person and time are actually assigned to keep it.',
    judgment: 'Khader’s judgment myth: asking only whether Rosa chose correctly leaves the rules that price her choices unexamined.',
    cage: 'Frye’s birdcage: each pressure looks minor alone. Together they hold Rosa in place.'
  },
  stakes: 'Rosa’s rent is due on Friday. Tonight’s tips matter.',
  khaderTax: 'Khader calls it a “beauty and harassment tax” (2024, p. 122): unpaid costs on top of carrying plates.',
  epilogue: {
    better: 'Rosa clocks out. She made the same choices as last time, but this time the restaurant shared more of their cost. She still checks the mirror on her way out. Khader’s example Marlea describes appearance expectations staying with her long after she left serving (p. 122). Habits change slower than rules.',
    partial: 'Rosa clocks out. Some things changed and some didn’t. The parts of the plan without money or a person behind them left her with the same burden as before. She still checks the mirror on her way out.',
    same: 'Rosa clocks out. The new plan existed mostly on paper. The same choices cost her the same as they did on the first evening. A pressure no one acts on can easily come to seem natural.'
  },
  /* Ungraded concept check. Each answer explains itself; nothing is scored or saved. */
  quiz: [
    { q: 'The memo only says “polished,” yet Rosa knows it includes makeup. Which concept names this?', options: [['normative femininity', 'Normative femininity'], ['negative', 'Negative freedom'], ['judgment', 'The judgment myth']], answer: 'normative femininity',
      why: 'Normative femininity is the set of social standards for how women should look and behave. Bartky shows these can operate without any single written rule.' },
    { q: 'After the new policy, Rosa still glances at the mirror. What does Bartky’s account help explain?', options: [['discipline', 'Self-discipline: internalized monitoring'], ['vanity', 'Personal vanity'], ['fail', 'The policy failed completely']], answer: 'discipline',
      why: 'Bartky, drawing on Foucault, argues that people learn to watch themselves even when no one is enforcing a rule. A new policy doesn’t erase that habit in one evening.' },
    { q: 'Someone says, “Rosa chose to skip makeup, so respect her choice and the matter is settled.” What would Khader say?', options: [['myth', 'That treats respect for her choice as the end goal, which is the judgment myth'], ['agree', 'She agrees: respecting choice is feminism’s goal'], ['blame', 'Rosa chose wrongly']], answer: 'myth',
      why: 'Khader does not tell us to judge Rosa. She argues that stopping at nonjudgment ignores the conditions that make some choices cost more than others.' },
    { q: 'Appearance norms, tips, harassment, and no cover on the floor each seem small on their own. Which image fits them together?', options: [['cage', 'Frye’s birdcage'], ['ladder', 'A ladder to climb'], ['menu', 'A free menu of options']], answer: 'cage',
      why: 'Frye says one wire of a birdcage can’t explain why the bird is trapped. You have to see how the wires work together.' },
    { q: 'Bartky’s political criticism is aimed at…', options: [['politics', 'A feminism that rejects traditional roles but accepts conventional standards of feminine appearance'], ['wearers', 'Every individual woman who wears makeup'], ['pleasure', 'Anyone who enjoys how they look']], answer: 'politics',
      why: 'Bartky criticizes a political position as inconsistent (1990, p. 78). She isn’t judging individual women, and she acknowledges the skill and pleasure involved.' }
  ]
});
