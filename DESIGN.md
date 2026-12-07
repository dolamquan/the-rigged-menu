---
name: The Rigged Menu
description: Rosa’s first-person 3D restaurant with menu, docket, and field-notebook materials.
colors:
  pine: '#203d34'
  pine-hover: '#315747'
  game-night: '#142c26'
  game-brass: '#e1bc77'
  brass-hover: '#f0d298'
  vermilion: '#a63d25'
  paper: '#f4f0e6'
  game-parchment: '#fff6df'
  receipt: '#fffdf7'
  ink: '#24392f'
  muted: '#586158'
  line: '#c3c7b8'
  soft: '#e6e9df'
  game-line: '#486354'
  status-pine: '#233e33'
  title-pine: '#17382f'
  title-ink: '#fff2d7'
  control-paper: '#e9e4d5'
  choice-paper: '#f3ebd5'
  choice-hover: '#e0e6ce'
  plan-summary: '#e3e6ce'
  warning-paper: '#f0dcc0'
  warning-ink: '#7b3a26'
  reticle-paper: '#fff7df'
  reticle-focus: '#f1c777'
  touch-line: '#b49d66'
  touch-active: '#46664c'
typography:
  display:
    fontFamily: Georgia, 'Times New Roman', serif
    fontSize: clamp(2.4rem,5.8vw,4.8rem)
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: -.035em
  title:
    fontFamily: Georgia, 'Times New Roman', serif
    fontSize: 1.65rem
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: -.02em
  headline:
    fontFamily: Georgia, 'Times New Roman', serif
    fontSize: 2rem
    fontWeight: 400
    lineHeight: 1.16
    letterSpacing: -.035em
  body:
    fontFamily: '''Segoe UI'', Arial, sans-serif'
    fontSize: 1rem
    lineHeight: 1.7
  dialogue:
    fontFamily: Georgia, 'Times New Roman', serif
    fontSize: 1.2rem
    lineHeight: 1.5
  label:
    fontFamily: '''Segoe UI'', Arial, sans-serif'
    fontSize: .8rem
    fontWeight: 700
  receipt:
    fontFamily: Consolas, 'Courier New', monospace
    fontSize: .85rem
  button:
    fontFamily: '''Segoe UI'', Arial, sans-serif'
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1.3
rounded:
  button: 3px
  keycap: 2px
  touch: 5px
spacing:
  compact: 8px
  control: 12px
  action: 18px
  panel: 20px
  section: 24px
  touch-gap: 4px
components:
  button-primary:
    backgroundColor: '{colors.pine}'
    textColor: '{colors.receipt}'
    typography: '{typography.button}'
    rounded: '{rounded.button}'
    padding: 14px 22px
  button-primary-hover:
    backgroundColor: '{colors.pine-hover}'
    textColor: '{colors.receipt}'
  button-secondary:
    backgroundColor: transparent
    textColor: '{colors.pine}'
    rounded: '{rounded.button}'
    padding: 14px 22px
  button-secondary-hover:
    backgroundColor: '{colors.soft}'
  button-title:
    backgroundColor: '{colors.game-brass}'
    textColor: '#21392f'
    rounded: '{rounded.button}'
    padding: 14px 22px
  button-title-hover:
    backgroundColor: '{colors.brass-hover}'
  conversation:
    backgroundColor: '{colors.game-parchment}'
    textColor: '{colors.ink}'
    padding: 22px 26px
    width: min(920px,100%)
  dialogue-option:
    backgroundColor: '{colors.choice-paper}'
    textColor: '{colors.ink}'
    padding: 13px 15px
  dialogue-option-hover:
    backgroundColor: '{colors.choice-hover}'
  planning-panel:
    backgroundColor: '{colors.game-parchment}'
    textColor: '{colors.ink}'
    padding: 24px 28px
    width: min(960px,100%)
  notebook:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    padding: 26px 32px
    width: min(960px,92vw)
  aim-hint:
    backgroundColor: '{colors.title-pine}'
    textColor: '{colors.title-ink}'
    rounded: '{rounded.button}'
    padding: 9px 15px
  touch-direction:
    backgroundColor: '{colors.title-pine}'
    textColor: '{colors.title-ink}'
    rounded: '{rounded.touch}'
    padding: 8px
    width: 40px
    height: 40px
  touch-direction-active:
    backgroundColor: '{colors.touch-active}'
---

# Design System: The Rigged Menu

## Overview

**Creative North Star: "A neighborhood restaurant’s evening menu and shift docket"**

The incumbent pine, brass, and paper world now extends into a true first-person 3D restaurant seen through Rosa’s eyes. Warm light, physical furniture, an occupied cast, a reflecting mirror, and a carried tray establish a place to work and investigate. Readable paper tools carry conversations, commitments, and records. The restaurant/menu/receipt metaphor remains the visual authority from PRODUCT.md; campaign strategy and teaching requirements live in `.impeccable/surfaces/restaurant-campaign.md`.

Georgia supplies the menu’s literary voice, the local sans serif handles operation and sustained reading, and monospace distinguishes quantities and controls. This is a code-led extension using original mesh geometry, generated Canvas label textures, and locally vendored Three.js, without an approved comp or new sourced/generated raster artwork. Desktop paper tools sit over the room; mobile paper tools follow it in document flow. The classic Canvas restaurant remains a labeled initialization fallback.

**Key Characteristics:**

- An occupied, warm-lit 3D restaurant stays in Rosa’s first-person perspective, including the staff meeting.
- Dark pine framing and restrained brass details connect the room to lighter paper tools.
- Mesh speaker portraits, contextual choices, and a field notebook connect encounters to interpretation.
- Direct walking and looking coexist with collision-aware assisted navigation and readable DOM controls.
- Optional sound, reduced ambient animation, visible focus, and local story checkpoints support classroom play.

## Colors

The palette pairs deep restaurant greens with warm printed materials. Frontmatter owns the normative values; this section describes their use.

**Primary.** Pine anchors controls and room framing. Pine hover marks primary action hover. Game night surrounds the game; status pine and title pine distinguish the status strip, title panel, aiming hint, and touch controls.

**Secondary.** Game brass highlights start/continue actions and the italic subtitle; brass hover responds to pointer hover. Reticle focus is the warm aiming accent, while touch line outlines direction controls against the room.

**Tertiary.** Vermilion marks reading links, the selected notebook tab, and general visible focus. Warning ink combines with warning paper to describe a planning gap in words as well as color. Touch active distinguishes a pressed direction button.

**Neutral.** Paper is the field notebook; game parchment carries conversation, planning, and reports; receipt is light button text and speech material. Ink and muted carry text. Line and game line separate paper content and dark controls. Control paper forms the movement bar. Choice paper and choice hover separate available responses. Plan summary is the quiet confirmation field. Title ink serves dark title/HUD surfaces; reticle paper remains visible against room geometry.

**The Material Rule.** Preserve the relationship between the dark restaurant frame and lighter reading/action surfaces. Mesh skin, hair, iris, clothing, wood, upholstery, food, street, and lighting colors remain scene materials in `cast.js`, `ambience.js`, and `first-person.js`, rather than a second interface-token scale. The detector's advisory color findings in those files are expected under this rule.

## Typography

The frontmatter stacks are local fonts; no remote font is loaded. The CSS root is (16px), and ordinary body paragraphs use a maximum measure of (72ch). Georgia introduces the title, encounter headings, spoken opening line, and interpretation. The system sans serif carries actions, explanations, and navigation. Monospace identifies budgets, prices, key hints, and receipts.

The display role belongs to the title panel, with a mobile size of (3.2rem). Conversation titles use the title role, changing to (1.35rem) at the intermediate breakpoint and (1.55rem) on mobile. Planning/report headings use the headline role, changing to (1.65rem) and then (1.9rem). The world-status heading is operational sans serif (600, 1rem/1.4), becoming (.9rem) on mobile. Dialogue paragraphs use (1rem, 1.65 line-height), capped at (77ch), while the leading spoken line uses the dialogue role. Choice explanations use (.875rem, 1.5 line-height). The aiming hint is (.875rem, 1.5), becoming (.8rem) on mobile/coarse pointers.

**The Two Voices Rule.** Literary type introduces speakers, questions, and interpretations; sans serif supports action and sustained reading; monospace identifies quantities and controls. Painted room labels never carry the only copy of an essential task.

## Layout

One centered game surface leads, capped at (1240px) with (22px 3.5% 12px) main padding. A status bar precedes the room, and a paper movement bar follows it. At (1500px), the main container cap becomes (1320px). The title sits centrally over the room; desktop conversations occupy its lower edge. The overlay has (20px) insets, ignores pointer events itself, and restores them on its paper panels.

Desktop conversations are capped at (88%) of overlay height and scroll internally; plans and reports use (96%) and two-column plan lists/receipt groups. Up to (900px), shell/panels become denser, conversations use (95%), and plans/reports use (98%). The first-person movement bar stacks up to (1000px). Up to (600px), the masthead stacks, the scene spans the width, and title/conversation/planning/report panels enter normal document flow below it. Their height caps and shadows disappear. Plans and receipts become single columns; budgets move below headings; actions fill rows; report tables wrap long content. Movement-bar insets remain (12px 18px) on desktop and (12px 4%) on mobile.

The main room has width (100%). At widths of at least (950px), its height is `calc(100svh - 255px)`, capped at (740px). Up to (600px), the first-person canvas uses `clamp(310px,48svh,480px)`, no minimum height, and an automatic aspect ratio. Between these regimes, the campaign aspect ratio is (960/576). WebGL resizes its drawing buffer and perspective to the canvas’s actual CSS box, with device-pixel ratio capped at (1.5); the HTML (960 × 576) dimensions are initial attributes, not a fixed first-person rendering buffer.

The HUD overlays the room at (z-index:2), beneath paper panels (z-index:3). The centered reticle and aiming hint ignore pointer events. The touch pad restores pointer events, sits (14px) from the left and (16px) from the bottom, and uses three columns by two rows of the touch-direction size with touch-gap spacing. Forward occupies the upper middle; left/back/right fill the lower row. It appears on coarse pointers or up to (600px). The hint moves to the lower right on those devices. Transient speech ignores pointer events and moves to (bottom:112px) on mobile/coarse pointers, clearing the full pad. New overlays must preserve that separation.

The notebook is a native modal dialog, capped at (90svh), with wrapping tabs; mobile uses (96vw) and (94svh). Its print stylesheet shows reading content without game chrome.

**The Canvas Boundary Rule.** Main-room sizing stays scoped to `canvas#restaurant`; conversation portrait canvases retain independent square dimensions. Portraits display at (76px) by default, (55px) up to (900px), and (60px) up to (600px). First-person portraits render the mesh cast to a separate (192 × 192) offscreen target and copy into their own (96 × 96) DOM buffers. Both scene and portraits use automatic image rendering in 3D; the classic fallback keeps its pixel treatment.

## Elevation & Depth

The room’s depth comes from actual WebGL meshes, perspective, lighting, occlusion, and cast/received shadows. Boxes, cylinders, spheres, rings, and tubes form the restaurant, cast, food, and objects; instanced floorboards, wall rails, table settings, pendants, and a window opening make scale readable. A perspective camera (68° field of view, near .055, far 60) remains Rosa’s, with a base eye height of (1.64m). A small walking bob can vary that height until reduced ambient animation is enabled. Examining the manager’s authority does not move the camera into the manager’s body.

Warm directional/pendant light and a cool window fill provide the room atmosphere. The renderer uses sRGB output, ACES filmic tone mapping, and soft shadow maps. A planar reflecting surface (1.1m × 1.70m) uses a separate (512 × 512) reflection target; it shows Rosa’s mesh body and reflected tray. Once initialized, distant reflections may reuse the last image; nearby views refresh. The carried tray and hands attach to the camera, with food matching the selected order. Dialogue portraits render the same cast independently of the room camera.

DOM elevation remains structural: game frame (`0 18px 46px rgb(0 0 0 / .16)`), title (`0 12px 32px rgb(0 0 0 / .18)`), conversation (`0 10px 25px rgb(19 35 26 / .22)`), plan/report (`0 12px 32px rgb(0 0 0 / .2)`), and notebook (`0 20px 60px rgb(0 0 0 / .3)`). The notebook has a dark translucent backdrop. Smaller task-navigation, speech, receipt, and reticle shadows are recorded in the sidecar. Mobile paper tools are flat in document flow.

**The Rosa View Rule.** Keep first-person play, the mirror body, and staff-meeting framing consistent with Rosa’s viewpoint. Institutional choices change available support and authority under examination, not the person whose eyes frame the room.

**The Structural Shadow Rule.** Shadows separate an active paper tool from the restaurant or notebook backdrop. Buttons use border and fill changes without an invented lift effect.

## Shapes

Paper tools, title, conversations, and the game frame retain square silhouettes. Buttons and hints use the small button radius; keycaps use the keycap radius; touch direction controls use the slightly softer touch radius. Thin solid rules divide dialogue, commitments, notes, and report tables; dashed rules divide receipts. Native checkboxes and radio inputs use pine accents. The 3D cast (`cast.js`) uses rounded skulls with a softer jaw, flattened eye whites with dark irises and catchlights, lash lines, brows, a two-lip mouth, light cheek warmth, tapered oval torsos, and capsule limbs jointed at shoulder/elbow and hip/knee. Each person has a distinct hairstyle built from a hairline cap and silhouette (Rosa's low bun, Maya's ponytail, the manager's side part and brass badge, curls, a bob, the regular's grey band with glasses, the chef's toque); a flat block across the forehead is never used. Preserve dimensional silhouettes rather than imposing pixelated scaling on WebGL output.

**The Setting.** A back-of-house partition carries the mirror, memo, roster, and phone, with a porthole kitchen door beside the pass. The side wall holds a TONIGHT chalkboard and brass sconces kept clear of the staff-meeting framing; staff coats hang by the entrance. Beyond the window (`ambience.js`) a night street with a sky gradient, lamp pool, apartment windows, an occasional car, and a pedestrian gives the restaurant a world outside it. None of this carries story information.

## Components

**Buttons.** Pine primary and transparent secondary actions share a (1px) pine border, (50px) default minimum height, and frontmatter padding/radius. Title actions use brass and a (48px) minimum height; secondary title actions are transparent with light text. Contextual controls have their implemented compact sizes. Disabled actions retain native disabled behavior and reduced opacity. Hover changes fill. General visible focus is a (3px) vermilion outline offset (5px), with light-outline overrides in dark contexts. The focused room outlines the enclosing game surface.

**Conversation and numbered choice.** A mesh portrait/speaker header, serif opening, explanation, source note, and native action list form one paper tool. Full-width response rows use a mono numbered column (28px desktop; 22px mobile), warm paper, a border, and descriptive text. Number keys (1–3) activate available responses outside the notebook/form fields. Continuation actions align right on desktop and fill width on mobile. Source and fiction labels stay readable DOM text.

**Tasks, walking, and aiming.** A native top-right disclosure lists reachable destinations and a suggested task. Selecting a destination or the Walk action routes Rosa around physical obstacles and can interact on arrival. WASD walks/strafe relative to the camera; up/down arrows walk and left/right arrows turn; Page Up/Down changes vertical look. Pointer lock, right-button drag, and touch drag provide looking; touch direction buttons provide walking. A centered raycast identifies nearby interactables, and E/Interact also permits nearby-target assistance. The reticle warms on focus, while a DOM hint names the available action. First-person scene clicks request mouse look; click-to-walk belongs to the classic fallback. Opening the notebook pauses active navigation and releases pointer lock; stage changes focus a heading or the room, while plan edits preserve field focus.

**Tray, mirror, and room state.** One matching food tray is carried at a time; wrong orders can be corrected. Delivered food appears on the table. Memo and roster textures update with commitments and scheduled availability. The manager can visibly move to provide support. The live mirror reveals Rosa’s appearance and carried tray. These scene states reinforce story changes; readable choices and explanations remain in the DOM.

**Speech and touch controls.** Speech is readable status text, ordinarily lasting (4.8s), rather than an action surface. It remains noninteractive and clears all four direction buttons on mobile/coarse pointers. Touch directions use inline SVG arrows, accessible names, pressed fill, and native visible focus. They occupy the lower left while the interaction hint occupies the lower right.

**Resource plan.** Native checkboxes and a radio group combine commitments. A mono readout pairs reserved/available resources. Summary text explains budget, funding, and scheduling gaps, adding a warning fill when needed. Publish uses a native disabled state when the plan cannot be implemented. Desktop rows form two columns; mobile rows/actions stack. The quantities are fictional planning resources, not character scores.

**Reports, receipts, and notebook.** Receipts pair itemized money with work/time and an interpretation. The native notebook dialog contains observations, concepts, source notes, and help. Wrapping tabs mark the current page with `aria-current` and a vermilion underline. Observations accumulate through events. Help includes comment hiding, reduced ambient animation, checkpoint controls, and the labeled prepared presentation route. Story checkpoints use best-effort browser-local storage.

**Motion and sound.** `requestAnimationFrame` updates the visible 3D scene, with draws spaced at least (30ms) apart; this is a scheduling rule, not a measured frame-rate guarantee. Motion explains who is speaking and what changed. Each rendered dialogue portrait cues that character to speak in the room (irregular mouth syllables, brow lift, talking hand) for about (2.8s); people in a conversation with Rosa turn toward her, while the head leads and the body follows. Diners talk with each other in turns, nod when food arrives or a table settles, and eat once served; the chef chops; the manager stands ready and walks with a full opposite arm/leg cycle when scheduled support sends them to the floor. Everyone blinks. The camera bob follows the stride (with footsteps on each step and a slight roll); the tray rises into view on pickup ((~300ms) ease-out), tilts against fast turns, and lowers when set down; delivered food settles onto the table ((450ms)). A changed memo or roster glows brass for (1.8s) so posted policy changes are noticed. The goal ring pulses; pendants sway slightly; steam rises from hot food and kitchen pots. Reduced motion initializes from `prefers-reduced-motion` and can be changed in Help; it removes camera bob/roll, tray sway and tilt, idle breathing, weight shift, head drift, ponytail and pendant sway, steam, the street traffic, and the ring pulse. It keeps state feedback: who is speaking, nods, blinks, the sign glow, and functional manager movement. Tray and food transitions become instant. CSS removes animations/transitions and smooth scrolling for the preference. Sound starts off; an explicit pressed-state toggle enables locally synthesized Web Audio cues. No countdown or moral timer constrains reading or choices.

**Fallback.** If WebGL construction fails, the labeled classic Canvas view retains the same campaign and uses its original movement/pixel renderer. Its fixed room buffer and click-to-walk controls do not define the 3D camera or resizing contract. Three.js (0.160.1), Reflector, and the MIT notice are vendored locally; no account, server, remote font, or network asset is required.

## Do's and Don'ts

- **Do** preserve Rosa’s first-person viewpoint, the restaurant cast, pine/brass/paper materials, and menu/docket/receipt voice.
- **Do** keep essential reading and choices in DOM text with native controls and visible focus.
- **Do** preserve mobile document flow, separate portrait sizing, and clearance between speech, touch controls, and interaction hints.
- **Do** retain direct and assisted navigation, reduced ambient motion, optional sound, and locally resumable reading access.
- **Don't** add morality, confidence, solidarity, or oppression scores, or use dexterity to explain the modeled appearance gap.
- **Don't** treat fictional money, minutes, dialogue, or effects as empirical claims, or let one financial total represent every outcome.
- **Don't** make the staff meeting switch the player into the manager’s viewpoint.
- **Don't** introduce network-dependent fonts or visual assets into this self-contained local experience.
