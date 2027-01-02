#!/usr/bin/env python3
"""Move private merchant artwork out of site/ so it is not deployed.

Private means: the artwork of draft editions, retained (tier-hidden) assets, assets of
an edition nobody can collect yet that are retained, and gallery photos removed from a
page. Admin already stores new uploads in tools/puzzle-admin/data/private-media/. This
script moves files uploaded before that change.

Dry run by default: it lists what would move and changes nothing.
With --apply it first writes and verifies a merchant backup (zip test and checksums),
copies each file to private-media, rewrites the references in the private sidecar,
and only then deletes the old copy in site/. A file that any public page also uses is
left where it is and reported. Stop Admin before applying.
"""

import argparse
import copy
import hashlib
import json
import socket
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import demo_merchants as dm  # noqa: E402
import merchant_backup  # noqa: E402


def admin_running(port=8770):
    with socket.socket() as probe:
        probe.settimeout(0.3)
        return probe.connect_ex(("127.0.0.1", port)) == 0


def verified_backup():
    result = merchant_backup.create()
    path = merchant_backup.BACKUP_DIR / result["name"]
    with zipfile.ZipFile(path) as archive:
        if archive.testzip() is not None:
            raise RuntimeError("The backup zip failed its integrity test: " + str(path))
        manifest = json.loads(archive.read("manifest.json"))
        for rel, item in manifest["files"].items():
            if hashlib.sha256(archive.read(rel)).hexdigest() != item["sha256"]:
                raise RuntimeError("Backup checksum mismatch for " + rel)
    return path, len(manifest["files"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="move the files (writes a verified backup first)")
    args = parser.parse_args()
    data = dm.read_only()
    _, plan = dm.enforce_media(copy.deepcopy(data), any_folder=True, dry_run=True)
    if not plan:
        print("Nothing to move: no private artwork is inside site/.")
        return 0
    for old, new in plan:
        print("%s %s -> %s" % ("move" if args.apply else "would move", old, new))
    if not args.apply:
        print("Dry run. Nothing changed. Run again with --apply to move %d file(s)." % len(plan))
        return 0
    if admin_running(8770):
        print("Admin looks like it is running on port 8770. Stop it first, then run this again.")
        return 2
    path, count = verified_backup()
    print("Backup verified: %s (%d files)" % (path, count))
    deletions, done = dm.enforce_media(data, any_folder=True)
    dm.write_records(data)
    for source in deletions:
        try:
            source.unlink()
        except OSError:
            pass
    print("Moved %d file(s). Run tools/puzzle-admin/publish_guard.py to confirm." % len(done))
    return 0


if __name__ == "__main__":
    sys.exit(main())
