#!/usr/bin/env python3
"""Local player site with the same /q/TA-###### rewrite as site/_redirects."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "site"


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def translate_path(self, path):
        resolved = Path(super().translate_path(path))
        if resolved.exists():
            return str(resolved)
        # The live host matches merchant paths without regard to case.
        current = ROOT
        try:
            parts = resolved.relative_to(ROOT).parts
        except ValueError:
            return str(resolved)
        for part in parts:
            match = next((child for child in current.iterdir() if child.name.lower() == part.lower()), None) if current.is_dir() else None
            if match is None:
                return str(resolved)
            current = match
        return str(current)

    def do_GET(self):
        path = self.path.split("?", 1)[0].rstrip("/")
        bare = self.path.split("?", 1)[0]
        if bare != bare.lower() and bare.lower().startswith(("/shops/", "/en/shops/")):
            # The live host redirects upper-case paths to lower-case.
            target = bare.lower() + (("?" + self.path.split("?", 1)[1]) if "?" in self.path else "")
            self.send_response(301)
            self.send_header("Location", target)
            self.end_headers()
            return
        if path.startswith("/q/TA-"):
            query = self.path.split("?", 1)[1] if "?" in self.path else ""
            self.path = "/q/index.html" + (("?" + query) if query else "")
        return super().do_GET()


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
