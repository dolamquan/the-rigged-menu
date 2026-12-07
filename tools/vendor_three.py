"""Prepare the pinned, local Three.js classic runtime from its official tarball."""
from pathlib import Path
import tarfile
import shutil

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'vendor'

if __name__ == '__main__':
    DEST.mkdir(exist_ok=True)
    with tarfile.open(ROOT / '.verification/three-0.160.1.tgz') as archive:
        for name, output in [('package/build/three.min.js', 'three.min.js'), ('package/LICENSE', 'THREE-LICENSE.txt')]:
            (DEST / output).write_bytes(archive.extractfile(name).read())
        source = archive.extractfile('package/examples/jsm/objects/Reflector.js').read().decode('utf-8')
    source = source.replace('import {', 'const {', 1).replace("} from 'three';", '} = THREE;', 1)
    source = source.replace('export { Reflector };', 'THREE.Reflector = Reflector;')
    (DEST / 'Reflector.js').write_text('/* Three.js r160.1 Reflector, MIT; see THREE-LICENSE.txt. Only its module wrapper was adapted. */\n(function(){\n' + source + '\n})();\n', encoding='utf-8')
    if not (ROOT / '.verification/campaign-v2-submission.zip').exists():
        shutil.copyfile(ROOT / 'the-rigged-menu-submission.zip', ROOT / '.verification/campaign-v2-submission.zip')
    print('Prepared local Three.js 0.160.1, Reflector, and MIT notice.')
