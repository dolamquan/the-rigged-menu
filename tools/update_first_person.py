"""Apply the first-person presentation changes; leave the campaign model intact."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]

def update(name, changes):
    path = ROOT / name
    text = path.read_text(encoding='utf-8')
    for old, new in changes:
        text = text.replace(old, new)
    path.write_text(text, encoding='utf-8')

update('app.js', [
    ('One restaurant. Two kinds of power. Work the floor as Rosa, hear what the job asks of her, then decide what a manager is prepared to change.', 'See the restaurant through Rosa’s eyes. Carry the orders, hear what the job asks of her, and explore what a manager could commit to changing.'),
    ('Take the manager’s role', 'Meet with the manager'),
    ('Hear Rosa’s account', 'Meet the manager · discuss the staff account'),
    ('You ask about specific interactions, available backup, and how the rule is interpreted.', 'The manager asks about specific interactions, available backup, and how the rule is interpreted.'),
    ('You can assign twelve minutes of manager availability', 'Explore assigning twelve minutes of manager availability'),
    ('You can reopen the conversation with Rosa before publishing.', 'You can reopen the staff conversation before publishing.'),
    ('Combine changes, fund them, and decide who will be available.', 'Explore the manager’s commitments: combine changes, fund them, and decide who will be available. The viewpoint remains Rosa’s.'),
    ('Use WASD or arrow keys. Press E near a marked place or person. Click the floor to walk; click a marked task to walk there and interact. The walk button provides an alternative to manual movement. Tasks & people lists everyone you can reach.', 'You see through Rosa’s eyes. WASD walks and strafes; left/right arrows turn; up/down arrows walk; Page Up/Down looks vertically. Click the scene or Mouse look to capture the mouse, or hold the right mouse button and drag to look. Escape releases the mouse and opens help. On touchscreens, drag the scene to look and hold a direction button to walk. Aim at a nearby person or object and press E / Interact. Tasks & people and the Walk button guide Rosa through the room and interact on arrival. If WebGL is unavailable, a labeled classic view offers the same story with click-to-walk controls.'),
    ('Rosa chooses her appearance, responses, route, and break decision. The manager hears staff, checks rules and cover, negotiates resources, and builds a plan.', 'The camera stays with Rosa, including the staff meeting. Rosa chooses her appearance, responses, route, and break decision. In the meeting you explore commitments that require the manager’s authority: hearing staff, checking rules and cover, negotiating resources, and building a plan.'),
])

update('README.md', [
    ('A branching, animated workplace story', 'A first-person 3D workplace story'),
    ('No installation, account, network connection, or game library is needed.', 'No installation, account, or network connection is needed. Three.js is included locally under its MIT license. Use a current browser with WebGL enabled.'),
    ('**As Rosa**, choose', '**Through Rosa’s eyes**, walk around a real 3D restaurant, look at animated characters, see yourself in the mirror, carry visible food trays, and choose'),
    ('**As the manager**, hear the staff, examine the appearance rule, and inspect who can actually provide cover.', '**At the staff meeting**, stay in Rosa’s view while exploring what the manager could commit to. Hear the staff, examine the appearance rule, and inspect who can actually provide cover. These commitments require the manager’s authority; Rosa does not acquire it by entering the meeting.'),
    ('- **WASD / arrows:** move the character.', '- **WASD:** walk and strafe relative to Rosa’s view. **Left/right arrows:** turn; **up/down:** walk; **Page Up/Down:** look vertically.'),
    ('- **Click or tap:** walk on the floor; click a marked destination to walk there and interact.', '- **Mouse:** click the scene / Mouse look to capture the pointer, or hold the right button and drag to look. Escape releases it and opens help.\n- **Touch:** drag the scene to look; hold the on-screen direction buttons to walk.'),
    ('- **E:** interact near an available place or person.', '- **E / Interact:** look at an available nearby person or object and interact.'),
    ('Nineteen', 'Twenty-five'), ('nineteen focused checks', 'twenty-five focused checks'),
    ('`game.js` owns the animated cast, restaurant, movement, routes, and sound.', '`first-person.js` builds the 3D room, mesh characters, live mirror, carried dishes, camera, controls, and sound. `spatial.js` supplies collision and route geometry. `game.js` retains the classic Canvas view as a labeled fallback when WebGL cannot initialize. `vendor/` holds Three.js, its reflector helper, and MIT notice.'),
])

update('PRODUCT.md', [
    ('without installation, accounts, external assets, or a server.', 'without installation, accounts, network assets, or a server. Three.js and its MIT notice are vendored locally; a labeled classic Canvas fallback supports WebGL initialization failure.'),
    ('An animated restaurant with controllable Rosa and manager characters,', 'A true first-person 3D restaurant viewed through Rosa’s eyes, including the staff meeting, with animated mesh characters, a live mirror, camera-relative walking, a visible tray,'),
    ('The manager separately hears staff,', 'From Rosa’s viewpoint, the staff meeting explores commitments requiring the manager’s authority. The manager hears staff,'),
    ('Keyboard operation, visible focus,', 'Keyboard turning and walking, mouse look with right-drag alternative, touch look and movement, assisted task navigation, visible focus,'),
])

update('.impeccable/surfaces/restaurant-campaign.md', [
    ('This extends the existing pixel restaurant, pine/brass/paper palette, controllable cast, and same-shift comparison.', 'This translates the existing restaurant into true first-person 3D while preserving the pine/brass/paper palette, branching cast, and same-shift comparison. The camera remains Rosa’s throughout, including the staff meeting. Room, characters, food, furniture, lighting, and mirror are actual WebGL geometry and rendering.'),
    ('An animated, occupied restaurant sits', 'An occupied 3D restaurant seen at Rosa’s eye level sits'),
    ('Actual movement and interaction points;', 'Camera-relative walking and strafing, mouse/drag/touch looking, physical obstacles, raycast interactions, a live mirror revealing Rosa, visible carried food, and assisted walking to interaction points;'),
    ('The manager separately hears evidence,', 'The staff meeting, still seen by Rosa, explores what the manager can authorize. The manager hears evidence,'),
    ('Keyboard movement, click/tap navigation, task navigation,', 'Keyboard walking/turning/vertical looking, captured mouse or right-drag look, touch dragging and direction buttons, task navigation,'),
    ('the scene uses original Canvas pixel art.', 'the scene uses original 3D mesh characters and restaurant geometry, locally vendored Three.js, and a planar reflecting mirror. A labeled classic Canvas fallback preserves the story on WebGL initialization failure.'),
])

documents_path = ROOT / 'tools/documents.json'
documents = json.loads(documents_path.read_text(encoding='utf-8'))
def rewrite(value):
    if isinstance(value, list):
        return [rewrite(item) for item in value]
    if isinstance(value, dict):
        return {key: rewrite(item) for key, item in value.items()}
    if not isinstance(value, str):
        return value
    return value.replace('The shift from playing Rosa to playing the manager asks', 'The staff meeting, still viewed through Rosa’s eyes, asks').replace('using HTML, CSS, JavaScript, and original Canvas pixel art.', 'using HTML, CSS, JavaScript, locally included Three.js, and original 3D mesh characters and restaurant geometry.').replace('I first requested an actual animated game with characters, then asked for a more complex gaming experience whose insights went beyond tips.', 'I first requested animated characters and deeper gameplay, then a real 3D game viewed through Rosa’s eyes.').replace('Characters walk and carry identifiable trays; people and objects are interaction points.', 'The camera remains at Rosa’s eye level throughout, including the staff meeting. Animated mesh characters occupy a physical 3D restaurant; a live mirror shows Rosa, food sits in front of her on a carried tray, and people and objects are interaction points. The meeting explores decisions requiring the manager’s authority without giving that authority to Rosa.').replace('Keyboard movement, click-to-walk, numbered dialogue choices, a task list, and a walk-to-task alternative', 'Camera-relative walking, mouse or drag looking, keyboard turning, touch controls, numbered dialogue choices, a task list, and assisted walking').replace('In the full game, you play Rosa,', 'In the full game, you see the restaurant through Rosa’s eyes,').replace('I include the staff accounts, fund the plan, and schedule the manager so the commitments can actually be used.', 'From Rosa’s viewpoint, I explore a management plan that includes staff accounts, funds support, and schedules the manager so the commitments can actually be used.').replace('Show the title with the animated cast.', 'Show the 3D restaurant through Rosa’s eyes and look around briefly.').replace('Rehearse the movement and clicks,', 'Rehearse the first-person movement, task navigation, and clicks,')
documents = rewrite(documents)
documents_path.write_text(json.dumps(documents, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

if __name__ == '__main__':
    print('First-person interface and project context updated.')
