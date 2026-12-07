"""Reconcile the narrative, source notes, and demonstration script with campaign v2."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def update_source_notes():
    path = ROOT / 'content.js'
    text = path.read_text(encoding='utf-8')
    text = text.replace(
        'Bartky also discusses collective practices of resistance; the game’s one-policy limit is not a claim that feminism should stop at restaurant management.',
        'The expanded campaign lets you combine policies and separates recognition, funding, and staffing. Bartky’s discussion of collective resistance also challenges the idea that feminist action should stop with one manager or restaurant.')
    text = text.replace(
        'Preparation time is acknowledged in the story but not priced.',
        'Makeup uses ten modeled preparation minutes; this time is recorded separately and is not deducted again from wages.')
    text = text.replace(
        'No tip pool, taxes, scheduling, hiring, or broader labor-market effects are modeled.',
        'The staffing choice represents twelve minutes of manager availability: up to three minutes per comment intervention and five for the shared break window. It is a simplified cover arrangement, not a full rota. There is no tip pool, tax, hiring, or labor-market model. A $24 change budget, an optional $8 promotional reallocation, a $20 guarantee reserve, and $8 of training/cover cost are fictional assumptions. Actual employer top-ups are calculated separately from money reserved in the plan.')
    if 'source-ahmed' not in text:
        marker = '    <section class="reading-section"><h2>What the game invents</h2>'
        additions = '''    <section class="reading-section" id="source-ahmed"><h2>Sara Ahmed · whose happiness makes the atmosphere?</h2><p>“Feminist Killjoys,” in <cite>The Promise of Happiness</cite>. Duke University Press, 2010. The supplied chapter, printed pp. 65–67, examines how a person who names sexism can be treated as the source of bad feeling, while what provoked the complaint goes unnoticed. The smile encounter and Maya’s conversation apply that distinction. They are fictional workplace adaptations, not episodes quoted from Ahmed.</p><p>This is a further connection from the supplied readings. It does not replace the professor-approved full Bartky chapter as the additional reading.</p></section>
    <section class="reading-section" id="source-bailey"><h2>Alison Bailey · when a question protects the status quo</h2><p>“Tracking Privilege-Preserving Epistemic Pushback in Feminist and Critical Race Philosophy Classes,” supplied chapter in <cite>The Weight of Whiteness</cite>, printed pp. 59–61. Bailey distinguishes critical inquiry from resistance that can look like it while protecting privilege and obstructing recognition of injustice. The manager can investigate how support would work without dismissing workers’ accounts; treating those accounts as mere negativity illustrates the contrasting risk.</p><p>The restaurant hearing is an application, not Bailey’s own example. Not all disagreement or budgeting questions are epistemic pushback. Edition details not visible in the supplied extract are not invented.</p></section>
'''
        text = text.replace(marker, additions + marker)
    path.write_text(text, encoding='utf-8')


def update_documents():
    path = ROOT / 'tools/documents.json'
    data = json.loads(path.read_text(encoding='utf-8'))
    narrative = data['narrative']
    sections = narrative['sections']
    sections[2]['paragraphs'] = [
        'Normative femininity means social expectations about how women ought to look and behave. The expanded game connects appearance with emotional display: a guest treats Rosa’s smile as something the service should include. Bartky describes both bodily ornamentation and practices of deference; this broader account prevents the project from reducing the norm to a makeup purchase (Bartky 1990, 68–71).',
        'Self-discipline appears in Rosa’s mirror-check and the continuing sense of being seen. A written policy can change the workplace expectation without instantly removing a learned habit. Rosa also chooses her reason for her appearance: enjoyment, concern about earnings, or comfort. The game does not infer her political commitments from her appearance or diagnose enjoyment as false consciousness (Bartky 1990, 74–77, 80).',
        'The judgment myth becomes visible when the question changes from whether Rosa chose correctly to what her options actually allow. The replay preserves her appearance, motive, service route, personal responses, and break request. A different outcome cannot be explained by requiring her to become a different kind of person. The manager must instead decide what to recognize, fund, and make available (Khader 2024, 119–123).'
    ]
    sections[3]['paragraphs'].append(
        'Two further supplied readings deepen the encounters without replacing that additional-reading choice. Ahmed’s account of the feminist killjoy asks how the person naming sexism can become the supposed cause of a bad atmosphere (Ahmed 2010, 65–67). Maya’s account makes that mechanism visible. Bailey distinguishes critical inquiry from privilege-preserving epistemic pushback: responses that can resemble inquiry while preventing injustice from being recognized (Bailey, supplied chapter, 59–61). The manager can investigate practical support or dismiss staff concerns as sensitivity. The game deliberately separates the legitimacy of a funding question from the act of making workers’ testimony irrelevant.'
    )
    sections[4]['paragraphs'] = [
        'I chose a browser game because it fits my software engineering background and lets the player enact the argument. The revised version is a branching workplace story rather than a sequence of predetermined deliveries. Rosa walks to people and objects, chooses one of three matching trays, and decides which table to serve first. A mistaken order can be corrected; service skill is not made into an explanation for an appearance-based income difference.',
        'At the window table, Rosa can perform the expected smile, redirect attention to the food, or ask for backup. At the booth, she can deflect an appearance comment, state a boundary, or ask someone with authority to take over. These decisions change the account of how the interaction is handled. They are not ranked by feminist virtue and do not change the modeled tip formula. That design holds the financial variable constant across response strategies; it is not a claim that real workers can always speak up without financial risk.',
        'The shared break window gives Rosa a different problem: rest herself, cover Maya, or ask for a manager so both can rest. Without cover, those choices redistribute or expose a burden. They do not create a spare worker. With a protected break window and available management cover, the same original decision can allow both workers five minutes. These invented minutes represent actual usable time, not well-being or solidarity points.',
        'The manager chapter requires hearing staff, inspecting the appearance memo, and checking availability. A policy board then separates making makeup optional, guaranteeing income, posting a support promise, funding support, protecting shared break time, and assigning someone to follow through. A fictional $24 budget cannot reserve $20 for the guarantee and $8 for funded support at once. Calling the owner can redirect an $8 promotional allocation. The constraint is therefore partly within institutional influence; the game does not present the initial budget as a natural fact.',
        'The replay preserves Rosa’s complete original route and responses. Posting a promise without funding or availability does not bring a manager to the table. A guarantee changes the financial floor without automatically changing who handles a comment, who gets time to rest, or whose account enters the record. The final comparison shows those conditions separately. The budget, reserve, cover minutes, and institutional effects are all illustrative assumptions, not estimates of what equality costs.'
    ]
    sections[6]['paragraphs'] = [
        'The project was implemented with Codex assistance using HTML, CSS, JavaScript, and original Canvas pixel art. My proposal, the context packet, rubric, professor feedback, and supplied readings established the direction. I first requested an actual animated game with characters, then asked for a more complex gaming experience whose insights went beyond tips. The resulting revision adds branching conversations, free choice of service route, order matching and correction, coworker support, a management hearing, resource allocation, implementation gaps, and a locally saved checkpoint.',
        'The restaurant is the primary game surface. Characters walk and carry identifiable trays; people and objects are interaction points. Conversations appear inside the game rather than requiring navigation through separate essay screens. Keyboard movement, click-to-walk, numbered dialogue choices, a task list, and a walk-to-task alternative support different ways to play. Optional sound is synthesized locally, and ambient motion can be reduced. Sources and an observation notebook pause player interaction while preserving the current task.',
        'The calculation and campaign state are separated from animation and presentation. Integer cents prevent rounding and double counting. Checks cover policy funding, posted versus enforced support, independent outcomes for money and staff recognition, break decisions, wrong-order correction, immutable replay choices, checkpoint restoration, and flow guards. Browser verification exercises complete desktop and mobile campaigns. These checks are evidence about the implementation, not evidence that a classmate has understood the philosophy. The proposed classmate feedback session has not taken place, and no participant feedback is invented.',
        'The model cannot establish a universal causal relationship between makeup and tips. All restaurant events, characters, dialogue, bills, expenses, budgets, break windows, and policy effects are fictional adaptations. The comment scenes and Maya are not attributed to Rosa’s biography in Khader. The simplified staffing arrangement is not legal guidance or a complete labor model. The original Khader chapter screenshots are absent; the precise locators are retained from the supplied context and should be checked against the course copy.',
        'The project cannot represent all women’s circumstances. Race, class, disability, gender identity, and other structures can shape both exposure to norms and the resources available to resist. I do not turn those identities into penalties. Even a funded, staffed plan does not instantly remove internalized monitoring, determine every customer belief, or change the wider labor market. The limited argument is that respecting someone’s agency and questioning the conditions around it should be pursued together.'
    ]
    if not any(ref.startswith('Ahmed,') for ref in narrative['references']):
        narrative['references'].insert(3, 'Ahmed, Sara. 2010. “Feminist Killjoys.” In The Promise of Happiness. Duke University Press. The discussion of atmosphere, complaint, and attribution is on printed pp. 65–67 of the supplied chapter.')
        narrative['references'].insert(4, 'Bailey, Alison. “Tracking Privilege-Preserving Epistemic Pushback in Feminist and Critical Race Philosophy Classes.” Supplied chapter in The Weight of Whiteness, pp. 59–61. Publication details not visible in the course extract are not invented.')
    data['presentation'] = {
        'title': 'The Rigged Menu',
        'subtitle': 'Presentation script · expanded campaign · target 4–4½ minutes',
        'author': narrative['author'],
        'intro': 'Use the clearly labeled prepared manager checkpoint for this short demonstration. It is not a claim that you played the first chapter during the recording. The full story is longer. Rehearse the movement and clicks, then record a 3–5 minute video in your own voice. Screen directions are not spoken.',
        'sections': [
            {'heading': '0:00–0:35 · Introduce the restaurant', 'cue': 'Show the title with the animated cast. Choose Presentation route. Explain the prepared original decisions shown on the policy board.', 'paragraphs': [
                'My project is The Rigged Menu: Same Shift, Different Rules. It asks who should bear the cost of resisting unequal expectations. In the full game, you play Rosa, choose her appearance and reasons, serve orders, respond to comments, and face a shared break dilemma. For this short presentation, I am using a prepared manager checkpoint. It records no makeup, two requests for backup, a shared account, and a request that both workers get a break.'
            ]},
            {'heading': '0:35–1:25 · Plan what the workplace will back up', 'cue': 'Choose the guarantee and Fund training and cover. Show the over-budget warning. Use Walk to the owner’s phone, redirect the promotional allocation, return to the board, enable the optional rule, shared breaks, and manager availability, then publish.', 'paragraphs': [
                'The manager can write a rule, protect income, or arrange support. But posting a promise is different from making someone available. Here the guarantee and funded support exceed the initial budget. Calling the owner lets me redirect a promotional allocation. These dollars are invented: the point is that a resource constraint can also be something a person with authority can contest. I include the staff accounts, fund the plan, and schedule the manager so the commitments can actually be used.'
            ]},
            {'heading': '1:25–2:20 · Replay the same decisions', 'cue': 'Replay the original table order using the walk controls: kitchen, correct tray, table, original response. Briefly show the manager walking over and the shared break result. Continue through the last table and return to the mirror.', 'paragraphs': [
                'The replay holds Rosa’s appearance, motives, order route, responses, and service constant. At the window, the guest wants a smile as well as a meal. At the booth, the guest comments on appearance. Rosa makes the same request for backup. Now an available manager takes over. At the break window, the same request can make time usable for both workers. None of this awards Rosa virtue points. It asks what the workplace can make possible for the person she already is.'
            ]},
            {'heading': '2:20–3:25 · Connect the encounters to the readings', 'cue': 'Choose the reflection about making choices less costly, show the final table, then open Field notes if useful.', 'paragraphs': [
                'Normative femininity appears in the demand for a polished appearance and a pleasant expression. Self-discipline appears in Rosa’s mirror-check, which can survive a policy change. Khader’s judgment myth warns against ending feminism at respect for individual choices while leaving unequal conditions untouched.',
                'Bartky explains how bodily discipline can bring skill and rewards while reinforcing inequality. Khader helps distinguish a reasonable strategy from a political transformation. My additional reading is the full Bartky chapter, as the professor permitted. Its account of dispersed enforcement explains why one manager is not the whole norm.',
                'Frye helps us see related barriers and the break dilemma. Ahmed asks who is blamed for a bad atmosphere when sexism is named. Bailey helps distinguish practical inquiry from responses that keep workers’ experiences from counting as evidence.'
            ]},
            {'heading': '3:25–4:20 · Defend your perspective and state a limit', 'cue': 'Show the separate outcomes for pay, backup, time, voice, and continuing self-monitoring.', 'paragraphs': [
                'My view is that feminists should challenge unequal norms, but responsibility should reflect influence and the cost of resisting. A server depending on tips and a manager controlling resources have different opportunities to act.',
                'One objection is that this makes Rosa powerless. I disagree: the game preserves her choices. The argument is that she should not have to carry the consequences alone. The final record separates pay from support, rest, and recognition. Even a strong plan does not instantly erase internalized monitoring or wider social expectations. This is a fictional, AI-assisted simulation, not an experiment proving how all customers or workplaces behave.'
            ]}
        ],
        'references': [
            'Short demo route: title → prepared manager checkpoint → choose guarantee plus funded support → owner phone → reallocate $8 → board → makeup optional, protected break, and manager cover → publish → three matching deliveries and original responses → shared break → mirror → final comparison.',
            'The checkpoint is explicitly labeled and contains prefilled original choices. The full campaign is intended for slower exploration; it is not necessary to compress the entire story into the presentation. Rehearse the spoken script and game actions to stay within 3–5 minutes.',
            'The student still needs to record and check the actual video. The rubric gives December 7, 2026, at 11:59 PM PST for the project, narrative, and video; peer comments are due December 9, 2026, at 11:59 PM PST. Comments require viewing classmates’ actual work. Nothing is uploaded or submitted by this script.'
        ]
    }
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    update_source_notes()
    update_documents()
    print('Source notes, narrative, and presentation script now describe campaign v2.')
