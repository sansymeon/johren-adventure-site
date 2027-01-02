#!/usr/bin/env python3
"""Local player site with the same /q/TA-###### rewrite as site/_redirects."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "site"


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        path = self.path.split("?", 1)[0].rstrip("/")
        if path.startswith("/q/TA-"):
            query = self.path.split("?", 1)[1] if "?" in self.path else ""
            self.path = "/q/index.html" + (("?" + query) if query else "")
        return super().do_GET()


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
