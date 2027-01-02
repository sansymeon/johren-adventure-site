#!/usr/bin/env python3
"""Restore a merchant backup zip made by the Admin "Back up now" button.

Dry run by default. With --apply it first writes and verifies a fresh backup of the
current state, stages every replacement, checks those staged files against the backup
manifest, and only then replaces the live files. If a replacement fails, the fresh
backup is put back so merchant records and media are not left half restored.

A merchant backup contains shared records: merchants.json, the QR registry,
destinations, map overrides, postcard designs and merchant media. Restoring it can
change more than one merchant. Stop Admin before applying.
"""

import argparse
import hashlib
import json
import shutil
import socket
import sys
import tempfile
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import merchant_backup  # noqa: E402

ALLOWED = (
    "site/data/merchants/",
    "site/data/qr/",
    "site/data/places/",
    "site/media/merchants/",
    "tools/postcard-studio/data/registry.json",
    "tools/puzzle-admin/data/merchants-private.json",
    "tools/puzzle-admin/data/private-media/",
    "tools/postcard-studio/data/designs/",
)


def admin_running(port=8770):
    with socket.socket() as probe:
        probe.settimeout(0.3)
        return probe.connect_ex(("127.0.0.1", port)) == 0


def read_plan(backup):
    with zipfile.ZipFile(backup) as archive:
        try:
            manifest = json.loads(archive.read("manifest.json"))
        except KeyError:
            sys.exit("This is not a merchant backup: manifest.json is missing.")
        if manifest.get("kind") != "johren-merchant-backup":
            sys.exit("This is not a merchant backup.")
        plan = []
        for rel, meta in manifest["files"].items():
            if ".." in Path(rel).parts or not rel.startswith(ALLOWED):
                sys.exit("Refusing unexpected path in backup: " + rel)
            blob = archive.read(rel)
            digest = hashlib.sha256(blob).hexdigest()
            if digest != meta.get("sha256"):
                sys.exit("Checksum mismatch for " + rel + ". The backup is damaged.")
            if meta.get("bytes") not in (None, len(blob)):
                sys.exit("Size mismatch for " + rel + ". The backup is damaged.")
            plan.append((rel, blob, digest))
        return manifest, plan


def classify(root, plan):
    rows = []
    for rel, blob, digest in plan:
        target = root / rel
        if not target.is_file():
            state = "new"
        elif hashlib.sha256(target.read_bytes()).hexdigest() == digest:
            state = "same"
        else:
            state = "differs"
        rows.append((rel, state, blob, digest))
    return rows


def put_back(root, safety, changed):
    for rel, _state, _blob, _digest in changed:
        saved = safety / rel
        target = root / rel
        if saved.is_file():
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(saved, target)
        elif target.exists() and _state == "new":
            target.unlink()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("backup", help="path to merchant-backup-*.zip")
    parser.add_argument("--apply", action="store_true", help="write the files; without it nothing changes")
    parser.add_argument("--root", default=str(ROOT), help="repository root (default: this repository)")
    parser.add_argument("--allow-running-admin", action="store_true")
    args = parser.parse_args()
    root = Path(args.root).resolve()

    manifest, plan = read_plan(args.backup)
    rows = classify(root, plan)
    print("Backup made %s from commit %s with %d files." % (manifest["created"], manifest.get("gitHead"), len(rows)))
    print("This backup contains shared merchant, QR, map and media records. Restoring it can change more than one merchant.")
    for rel, state, _blob, _digest in rows:
        if state != "same":
            print("  %-8s %s" % (state, rel))
    changing = [item for item in rows if item[1] != "same"]
    print("%d of %d files would change." % (len(changing), len(rows)))
    if not args.apply:
        print("Dry run only. Run again with --apply to restore.")
        return
    if admin_running() and not args.allow_running_admin:
        sys.exit("Admin is running on port 8770. Stop it first, then run this again.")

    fresh = merchant_backup.create(root=root)
    fresh_path = Path(fresh["path"])
    merchant_backup.verify(fresh_path)
    print("Fresh backup of the current state verified: %s" % fresh_path)

    stamp = time.strftime("%Y%m%d-%H%M%S")
    safety = root / "tools" / "puzzle-admin" / "backups" / ("pre-restore-" + stamp)
    stage = Path(tempfile.mkdtemp(prefix="merchant-restore-stage-"))
    try:
        for rel, state, blob, digest in changing:
            staged = stage / rel
            staged.parent.mkdir(parents=True, exist_ok=True)
            staged.write_bytes(blob)
            if hashlib.sha256(staged.read_bytes()).hexdigest() != digest:
                raise RuntimeError("Staged file failed its checksum: " + rel)
            target = root / rel
            if target.is_file():
                saved = safety / rel
                saved.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(target, saved)
        for rel, state, blob, digest in changing:
            target = root / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            temporary = target.with_name(target.name + ".restore-part")
            temporary.write_bytes((stage / rel).read_bytes())
            if hashlib.sha256(temporary.read_bytes()).hexdigest() != digest:
                raise RuntimeError("Replacement file failed its checksum: " + rel)
            temporary.replace(target)
        for rel, state, blob, digest in changing:
            if hashlib.sha256((root / rel).read_bytes()).hexdigest() != digest:
                raise RuntimeError("Restored file failed its checksum: " + rel)
    except Exception as error:
        put_back(root, safety, changing)
        raise SystemExit("Restore failed and the previous files were put back: %s" % error)
    finally:
        shutil.rmtree(stage, ignore_errors=True)
    print("Restored %d files. The files they replaced are in %s" % (len(changing), safety))
    print("The fresh backup of the state before this restore is %s" % fresh_path)


if __name__ == "__main__":
    main()
