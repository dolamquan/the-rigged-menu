"""Build a portable submission ZIP without redistributing source-reading PDFs."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
FILES = [
    'index.html', 'styles.css', 'campaign.css', 'first-person.css', 'model.js', 'campaign.js', 'story.js', 'content.js', 'app.js', 'game.js', 'spatial.js', 'cast.js', 'ambience.js', 'first-person.js', 'autoplay.js',
    'vendor/three.min.js', 'vendor/Reflector.js', 'vendor/THREE-LICENSE.txt', 'vendor/README.md',
    'README.md', 'DEVELOPMENT.md', 'PRODUCT.md', 'DESIGN.md', 'package.json',
    '.impeccable/design.json', '.impeccable/surfaces/restaurant-campaign.md',
    'tests/model.test.cjs', 'tests/campaign.test.cjs', 'tests/spatial.test.cjs', 'tools/serve.py', 'tools/documents.json',
    'tools/export_documents.py', 'tools/package_project.py',
    'tools/verify_browser.py', 'tools/verify_campaign.cjs',
    'deliverables/project-narrative.docx', 'deliverables/project-narrative.pdf',
    'deliverables/presentation-script.docx', 'deliverables/presentation-script.pdf'
]

if __name__ == '__main__':
    output = ROOT / 'the-rigged-menu-submission.zip'
    for name in FILES:
        if not (ROOT / name).is_file():
            raise FileNotFoundError(name)
    with ZipFile(output, 'w', compression=ZIP_DEFLATED) as archive:
        for name in FILES:
            archive.write(ROOT / name, 'The Rigged Menu/' + name)
    with ZipFile(output) as archive:
        assert archive.testzip() is None
        assert len(archive.namelist()) == len(FILES)
    print(f'{output.name}: {len(FILES)} files, {output.stat().st_size:,} bytes; archive integrity passed.')
