"""Serve only the built site on loopback, including byte ranges for audio and film."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import argparse
import mimetypes
import re

PREFIX = '/soundings/'


class Handler(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.serve(False)

    def do_GET(self):
        self.serve(True)

    def serve(self, body):
        if self.headers.get('Host') != f'127.0.0.1:{self.server.server_port}':
            return self.send_error(403)
        path = unquote(urlsplit(self.path).path)
        if path in ('/', PREFIX.rstrip('/')):
            path = PREFIX
        if not path.startswith(PREFIX):
            return self.send_error(404)
        if path.endswith('/'):
            path += 'index.html'
        base = self.server.site
        file = (base / path[len(PREFIX):]).resolve()
        if not file.is_relative_to(base) or not file.is_file():
            return self.send_error(404)
        size = file.stat().st_size
        first, last, status = 0, size - 1, 200
        interval = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers.get('Range', ''))
        if interval:
            first = int(interval[1])
            if interval[2]:
                last = min(last, int(interval[2]))
            if first > last:
                self.send_response(416)
                self.send_header('Content-Range', f'bytes */{size}')
                self.end_headers()
                return
            status = 206
        self.send_response(status)
        self.send_header('Content-Type', mimetypes.guess_type(file.name)[0] or 'application/octet-stream')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Accept-Ranges', 'bytes')
        if status == 206:
            self.send_header('Content-Range', f'bytes {first}-{last}/{size}')
        remaining = last - first + 1
        self.send_header('Content-Length', str(remaining))
        self.end_headers()
        if body:
            with file.open('rb') as stream:
                stream.seek(first)
                try:
                    while remaining:
                        block = stream.read(min(remaining, 65536))
                        if not block:
                            break
                        self.wfile.write(block)
                        remaining -= len(block)
                except (BrokenPipeError, ConnectionResetError):
                    pass  # The visitor moved out of range or sought in a film.

    def log_message(self, fmt, *args):
        if len(args) >= 2 and str(args[1]).startswith(('4', '5')):
            super().log_message(fmt, *args)


def serve(site, port):
    site = site.resolve()
    if not (site/'museum/walk.js').is_file() or not (site/'museum/index.html').is_file():
        raise SystemExit('Build the museum first with npm run pages.')
    with ThreadingHTTPServer(('127.0.0.1', port), Handler) as server:
        server.site = site
        print(f'http://127.0.0.1:{server.server_port}{PREFIX}museum/', flush=True)
        server.serve_forever()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8078)
    args = parser.parse_args()
    serve(Path(__file__).resolve().parents[1]/'_site', args.port)
