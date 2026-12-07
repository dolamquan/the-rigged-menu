"""Collect the verified first-person captures without changing the application."""
from pathlib import Path
import json
import shutil
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '.impeccable/review'
report = json.loads((ROOT / '.verification/campaign-browser-report.json').read_text())
assert report['result'] == 'passed' and len(report['layoutChecks']) == 32
images = [ROOT / '.verification' / f'campaign-{device}-{check["name"]}.png'
          for device in ['desktop', 'mobile']
          for check in report['layoutChecks'] if (check['viewport'] > 600) == (device == 'desktop')]
sheet = Image.new('RGB', (1600, 4 * 410), '#e9e4d5')
draw = ImageDraw.Draw(sheet)
for index, path in enumerate(images):
    with Image.open(path) as capture:
        capture.thumbnail((190, 375))
        x, y = (index % 8) * 200, (index // 8) * 410
        sheet.paste(capture, (x, y + 28))
        draw.text((x + 3, y + 3), path.stem.replace('campaign-', ''), fill='#203d34')
sheet.save(OUT / 'first-person-contact-sheet.png')
for device in ['desktop', 'mobile']:
    shutil.copyfile(ROOT / f'.verification/campaign-{device}-first-person-room.png', OUT / f'first-person-{device}.png')
shutil.copyfile(ROOT / '.verification/campaign-browser-report.json', OUT / 'first-person-browser-report.json')
print(f'Collected {len(images)} current first-person screenshots and browser report.')
