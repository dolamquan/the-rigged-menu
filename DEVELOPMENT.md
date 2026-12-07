# Campaign development record

## Version 4: a living cast and setting

The user asked for better animation, characters, and setting design. The cast moved into `cast.js`: articulated characters with shoulder/elbow and hip/knee joints, rounded heads with a jaw, irises with catchlights, brows, a two-lip mouth, and per-character hairstyles that replace the flat hair slab and oversized nose. `animate()` drives blinking, gaze, speech syllables, nods, gestures (talking, eating, chopping, carrying, standing ready), and a walk cycle. Dialogue portrait calls cue the matching character to speak in the room. Seated pairs talk with each other in turns, and served tables eat and nod.

The setting gained a back-of-house partition (the mirror, roster, memo, and phone previously floated about 2m in front of the far wall), a kitchen door, a chalkboard, sconces, and coat hooks. `ambience.js` adds a night street (sky, lamp, apartment windows, a passing car, a pedestrian) and steam. Game feel: stride-synced camera bob and footsteps, an animated tray lift/tilt, a food settle on delivery, a brass glow when a posted policy or roster changes, and a pulsing goal ring. Reduced ambient animation removes the decorative loops and keeps speaker, nod, and sign-change feedback.

The scene API (`portrait`, `say`, `tip`, `setRole`, `setDestinations`, `snapshot`, tray/served/makeup/manager fields) is unchanged. Twenty-five Node checks pass. The full browser campaign passed on desktop and mobile (two complete campaigns, 32 layout checks, zero runtime errors), and the staff-meeting diagnostic passed (8 layout checks). The first diagnostic run produced a blank desktop capture, consistent with the earlier harness compositor timing issue; the rerun rendered correctly. The inspection led to tighter hair caps, softer cheeks, a sconce moved out from behind the manager's head, and tray fingers. No playtest, frame-rate measurement, or classmate feedback is claimed.


## Version 3: Rosa’s first-person 3D restaurant

The user requested an actual 3D game viewed through Rosa’s eyes. `first-person.js` now renders an original geometric restaurant using locally vendored Three.js 0.160.1. Mesh characters breathe, turn, and walk; the room has physical furniture, lighting, shadows, a window onto geometric street scenery, readable memo/roster textures, and a live planar mirror. Rosa’s sleeves, hands, tray, and matching food are attached to the camera while carrying an order. The original Canvas renderer remains as an explicitly labeled fallback for WebGL initialization failure.

The camera stays at Rosa’s 1.64-meter eye level in every chapter. The former manager chapter becomes a staff meeting seen by Rosa: the player explores possible management responses and commitments, with their authority explicitly attributed to the manager. The campaign’s internal `manager` role and legacy `rosa` interaction identifier remain for checkpoint compatibility; they do not switch the 3D viewpoint. Campaign decisions, financial assumptions, philosophy, controlled replay, and source-access disclosures are preserved.

WASD walks and strafes relative to the camera; arrow keys turn/walk and Page Up/Down looks vertically. Captured mouse look, right-button dragging, touch dragging, held direction buttons, raycast interaction, and assisted collision-aware walking provide different navigation methods. Opening conversations or the notebook releases captured input. `spatial.js` separates floor geometry and routing from rendering.

Twenty-five Node checks pass, including six checks for the 3D coordinate mapping, camera-relative movement, collision barriers, every interaction route, staff-meeting location, and rotation wrapping. The final first-person browser report records two complete campaigns, 32 layout checks, and zero runtime errors. It also asserts Rosa’s viewpoint and eye height throughout, and checks keyboard movement/turning/vertical look, mouse dragging, touch look, held movement buttons, and collision boundaries. Desktop and mobile captures show the live mirror, visible carried tray, staff meeting, planning constraints, replay, and comparison.

The headless browser uses SwiftShader to exercise real WebGL. During virtual-clock walking the harness suppresses redundant render calls while retaining every simulation update; screenshots and portrait renders use the actual renderer. Early harness instrumentation lost the renderer’s `this` binding, then paused rendering before the screenshot compositor; both harness issues were corrected. They are not evidence of measured gameplay frame rate. The mobile scene was enlarged after the batched inspection. Final evidence is in `.impeccable/review/first-person-*` and `.verification/campaign-*`; older v2 screenshots/review are historical.

The fresh first-person finish review requested a correction to pickup speech covering mobile direction buttons and a diagnostic capture of the staff meeting. Speech now sits above the complete touch pad and ignores pointer events. A targeted browser check verified movement while that speech remained visible, eight layouts, and zero runtime errors. Dialogue-hidden diagnostic captures (preserving mobile layout) and camera/manager coordinates confirmed a correctly framed manager in Rosa’s view. These diagnostic-only images are evidence, not a shipped dialogue mode.

Word/PDF materials and the portable package were updated for first-person play. Three.js’s MIT license and origin are included in `vendor/`. No assets are fetched from a CDN. Original scene meshes and runtime label textures are authored code; no generated raster artwork or downloaded character models are used. The narrative and script continue to disclose Codex assistance. No actual classmate playtest, video recording, or course submission is claimed.

## Version 2: expanded campaign history

The original proposal established a same-shift comparison using Rosa, a manager, three workplace interventions, Bartky, Khader, Frye, and the student's argument about responsibility and unequal costs. The professor's feedback changed the additional-reading designation: Frye was required; the full Bartky chapter was explicitly permitted as additional.

The first implementation used decision screens, then an animated restaurant. The user's subsequent request was for a more complex, actual gaming experience whose insights extended beyond tips. Campaign v2 expands the decisions and the comparison while preserving the proposal's central argument.

## Implemented changes

- A game screen with contextual conversation and tools inside the restaurant, replacing the essay-and-scene layout.
- An added coworker, Maya, a shared account of workplace pressure, a staff bench, staffing roster, and owner phone.
- Free choice of the original service order, recipe-matched trays, recoverable order mistakes, and recorded routes.
- Separate appearance and motive choices. Motives change Rosa's account without changing the tipping formula or assigning a moral rating.
- Branching responses to a demand for cheerfulness, an appearance comment, and the suggestion that refusal should be simple.
- A break dilemma distinguishing personal rest, covering a coworker, and requesting shared institutional cover.
- A manager chapter with staff testimony, examination of an implicit norm, staffing availability, and resource negotiation.
- A combinable plan with a budget and a meaningful difference among a posted promise, funded support, and scheduled implementation.
- A replay that holds appearance, motive, route, service, responses, and break choice fixed.
- A final record separating money, actual backup, usable time, whose account is recognized, and continuing self-monitoring.
- Source-connected field notes, pause/help settings, local checkpoints, and a prepared presentation route.
- Updated narrative, script, source access notes, and portable package.

## Philosophy and evidence

Bartky and Khader remain the two main positions. Bartky's political criticism of accepting conventional feminine bodily standards is stated alongside her analysis of internalization, skill, reward, and dispersed enforcement. Khader's judgment myth is connected to the limits of treating respect for an individual choice as a sufficient political outcome.

The full Bartky chapter remains the additional reading. Frye's required reading informs related barriers and the break dilemma. Further readings by Ahmed and Bailey connect atmosphere, complaint, testimony, and epistemic resistance to actual decisions. Printed Ahmed pp. 65–67 and Bailey pp. 59–61 were checked directly in the supplied PDFs. The restaurant hearing is an application, not an episode attributed to either writer.

The context packet supplies Khader's exact page locators because the original chapter screenshots are absent. This access limit remains visible. No new claim of independently reading those missing pages is made.

## Verification

Nineteen automated checks cover the financial foundation and expanded campaign. The campaign checks exercise free original routes and fixed replays, wrong-order recovery, posted/funded/scheduled support, independent outcomes, budget reallocation, all three break choices, appearance alternatives, personal responses, save validation, flow guards, and restarting or changing plans without rewriting the original shift.

Browser verification exercises complete desktop and mobile campaigns, including actual movement, order correction, notebook pause/resume with a carried tray, over-budget planning, owner negotiation, visible intervention, shared breaks, the final comparison, a restored checkpoint, the demo route, and keyboard movement. Reports and screenshots are development evidence in `.verification/`; they are not classmate feedback.

An initial browser-test assertion incorrectly required movement when the player was already at the kitchen. The assertion was corrected to accept an existing nearby position while still requiring proximity and actual movement from distant points. This was a verification correction rather than a change in campaign behavior.

The visual pass caught a separate issue: broad canvas viewport styles stretched conversation portraits. Those styles were scoped to the main restaurant canvas, then both desktop and mobile state captures were regenerated. The final browser report records two completed campaigns, 26 layout checks, and zero runtime errors. A fresh Impeccable finish review gave the campaign surface a ship disposition with no substantiated material findings; it did not approve or grade the full course submission. The control-bar padding detector warning was checked against the actual insets and found not to be a visible defect.

## Limits and remaining human work

All characters, dialogue, resource values, and policy effects are original fiction. The model is not an empirical tipping study, a psychological assessment, a labor-market model, or legal guidance. It does not score identity groups or assume a manager can erase social hierarchy in one shift.

Codex assisted with implementation, original Canvas art, source organization, writing, checks, and document preparation. The student should review the materials, follow the course's AI-use rules, verify the missing Khader passages, and record the presentation. No video recording, classmate test, or submission is claimed.

The planned classmate test is still open. Ask someone to play without an introduction and explain what changed for Rosa, which decisions stayed hers, whether a posted promise was usable, and what remained outside one restaurant's control. Record actual feedback and any resulting revisions rather than inventing answers.
