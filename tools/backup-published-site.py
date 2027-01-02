#!/usr/bin/env python3
"""Download the currently published Johren site into a dated folder.

This does not deploy and does not change the live site.
"""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import urllib.request
from pathlib import Path

SITE_ID = "71c8b581-dddf-4a87-9365-d84c37559d55"
NETLIFY = "/usr/bin/netlify"


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: python3 tools/backup-published-site.py DESTINATION_FOLDER")
        return 1
    destination = Path(sys.argv[1]).resolve()
    destination.mkdir(parents=True, exist_ok=True)
    site = json.loads(subprocess.check_output([NETLIFY, "api", "getSite", "--data", json.dumps({"site_id": SITE_ID})], text=True))
    deploy = site.get("published_deploy") or {}
    deploy_id = deploy.get("id")
    if not deploy_id:
        print("No published deploy id was returned.")
        return 1
    files = json.loads(subprocess.check_output([NETLIFY, "api", "listSiteFiles", "--data", json.dumps({"site_id": SITE_ID})], text=True))
    (destination / "DEPLOY.txt").write_text(
        "site_id %s\ndeploy_id %s\npublished_at %s\n" % (SITE_ID, deploy_id, deploy.get("published_at")),
        encoding="utf-8",
    )
    sums = []
    for item in files:
        path = item["path"]
        if path == "/netlify.toml":
            continue
        url = "https://johrenadventure.com" + path
        with urllib.request.urlopen(url, timeout=60) as response:
            data = response.read()
        target = destination / path.lstrip("/")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        sums.append(hashlib.sha256(data).hexdigest() + "  " + path.lstrip("/"))
    (destination / "SHA256SUMS").write_text("\n".join(sums) + "\n", encoding="utf-8")
    print("Backed up deploy " + deploy_id + " to " + str(destination))
    print("Note: some English pages are rewritten when downloaded. Keep the deploy id for rollback.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
