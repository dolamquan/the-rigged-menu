"""Serve the game locally using only Python's standard library."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

if __name__ == '__main__':
    address = ('127.0.0.1', 4173)
    server = ThreadingHTTPServer(address, partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
    print('The Rigged Menu: http://127.0.0.1:4173', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
