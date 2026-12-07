"""Run the development-only browser checks using the installed runtime."""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
if __name__ == '__main__':
    if '--cleanup' in sys.argv:
        import shutil
        import psutil
        profiles = [(ROOT / '.verification' / name).resolve() for name in ['chrome-profile', 'headless-profile']]
        flags = {'--user-data-dir=' + str(profile).lower() for profile in profiles}
        for process in psutil.process_iter(['pid', 'cmdline']):
            try:
                args = [arg.lower() for arg in (process.info['cmdline'] or [])]
                if '--remote-debugging-port=9223' in args and any(arg in flags for arg in args):
                    for child in process.children(recursive=True):
                        try:
                            child.kill()
                        except (psutil.NoSuchProcess, psutil.AccessDenied):
                            pass
                    process.kill()
                    try:
                        process.wait(timeout=3)
                    except psutil.TimeoutExpired:
                        pass
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass
        for profile in profiles:
            if not profile.is_relative_to((ROOT / '.verification').resolve()):
                raise RuntimeError('Temporary profile is outside the verification directory.')
            if profile.exists():
                print('Removing task-created browser profile: ' + str(profile))
                shutil.rmtree(profile)
        sys.exit(0)
    result = subprocess.run(['node', str(ROOT / 'tools/verify_campaign.cjs'), *sys.argv[1:]], cwd=ROOT)
    sys.exit(result.returncode)
