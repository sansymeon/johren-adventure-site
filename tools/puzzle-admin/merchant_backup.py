"""One-click merchant backup. Writes a timestamped zip into the gitignored backups folder.

Nothing here runs on a schedule. The zip holds the merchant records, the QR registry,
the published destination files, the postcard designs and the merchants' uploaded art.
"""

import hashlib
import json
import re
import subprocess
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / "site"
POSTCARD_DATA = ROOT / "tools" / "postcard-studio" / "data"
BACKUP_DIR = Path(__file__).resolve().parent / "backups" / "merchants"
NAME_RE = re.compile(r"^merchant-backup-\d{8}-\d{6}\.zip$")

SINGLE_FILES = [
    SITE / "data" / "merchants" / "merchants.json",
    SITE / "data" / "qr" / "destinations.json",
    SITE / "data" / "places" / "overrides.json",
    SITE / "data" / "places" / "overrides.js",
    POSTCARD_DATA / "registry.json",
    ROOT / "tools" / "puzzle-admin" / "data" / "merchants-private.json",
]
FOLDERS = [
    SITE / "media" / "merchants",
    ROOT / "tools" / "puzzle-admin" / "data" / "private-media",
    POSTCARD_DATA / "designs",
]


def paths_for(root=None):
    base = Path(root) if root else ROOT
    singles = [
        base / "site" / "data" / "merchants" / "merchants.json",
        base / "site" / "data" / "qr" / "destinations.json",
        base / "site" / "data" / "places" / "overrides.json",
        base / "site" / "data" / "places" / "overrides.js",
        base / "tools" / "postcard-studio" / "data" / "registry.json",
        base / "tools" / "puzzle-admin" / "data" / "merchants-private.json",
    ]
    folders = [
        base / "site" / "media" / "merchants",
        base / "tools" / "puzzle-admin" / "data" / "private-media",
        base / "tools" / "postcard-studio" / "data" / "designs",
    ]
    return base, singles, folders


def collect(root=None):
    base, singles, folders = paths_for(root)
    files = []
    for path in singles:
        if path.is_file():
            files.append(path)
    for folder in folders:
        if folder.is_dir():
            files.extend(sorted(item for item in folder.rglob("*") if item.is_file()))
    return base, files


def git_head():
    try:
        return subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=str(ROOT), stderr=subprocess.DEVNULL).decode().strip()
    except (OSError, subprocess.CalledProcessError):
        return "unknown"


def verify(path):
    """Return the manifest after every listed file matches its SHA-256."""
    with zipfile.ZipFile(path) as archive:
        if archive.testzip() is not None:
            raise RuntimeError("The backup zip failed its integrity test: " + str(path))
        manifest = json.loads(archive.read("manifest.json"))
        if manifest.get("kind") != "johren-merchant-backup":
            raise RuntimeError("This is not a merchant backup.")
        for rel, item in manifest.get("files", {}).items():
            blob = archive.read(rel)
            if hashlib.sha256(blob).hexdigest() != item.get("sha256"):
                raise RuntimeError("Backup checksum mismatch for " + rel)
            if item.get("bytes") not in (None, len(blob)):
                raise RuntimeError("Backup size mismatch for " + rel)
    return manifest


def create(backup_dir=None, root=None):
    base, files = collect(root)
    folder = Path(backup_dir) if backup_dir else (base / "tools" / "puzzle-admin" / "backups" / "merchants")
    folder.mkdir(parents=True, exist_ok=True)
    moment = time.time()
    while True:
        now = time.localtime(moment)
        name = "merchant-backup-%s.zip" % time.strftime("%Y%m%d-%H%M%S", now)
        target = folder / name
        if not target.exists():
            break
        moment += 1
    manifest = {
        "kind": "johren-merchant-backup",
        "version": 1,
        "created": time.strftime("%Y-%m-%dT%H:%M:%S%z", now),
        "gitHead": git_head(),
        "files": {},
    }
    temp = target.with_suffix(".zip.part")
    with zipfile.ZipFile(temp, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in files:
            rel = path.relative_to(base).as_posix()
            blob = path.read_bytes()
            manifest["files"][rel] = {"bytes": len(blob), "sha256": hashlib.sha256(blob).hexdigest()}
            archive.writestr(rel, blob)
        archive.writestr("manifest.json", json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    temp.replace(target)
    verify(target)
    return {"name": name, "bytes": target.stat().st_size, "files": len(files), "created": manifest["created"], "path": str(target)}


def listing(backup_dir=None):
    folder = Path(backup_dir) if backup_dir else BACKUP_DIR
    rows = []
    if folder.is_dir():
        for path in sorted(folder.glob("merchant-backup-*.zip"), reverse=True):
            if NAME_RE.match(path.name):
                rows.append({"name": path.name, "bytes": path.stat().st_size})
    return rows


def path_for(name, backup_dir=None):
    if not NAME_RE.match(name or ""):
        return None
    folder = Path(backup_dir) if backup_dir else BACKUP_DIR
    path = folder / name
    return path if path.is_file() else None
