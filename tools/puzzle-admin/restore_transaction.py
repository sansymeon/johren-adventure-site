"""Crash-recoverable merchant restoration.

A restore is a transaction. Active files change only after a verified backup and a
verified staging area exist, and after a journal has been written. If the process
stops, the next Admin start, publish, or restore recovers from that journal.

This does not protect against a disk that loses both the journal and the backup.
"""

from __future__ import annotations

import fcntl
import hashlib
import json
import os
import shutil
import sys
import time
import zipfile
from pathlib import Path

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

UNFINISHED = {"staging", "staged", "applying", "rolling_back"}


class RestoreError(RuntimeError):
    pass


def state_dir(root):
    return Path(root) / "tools" / "puzzle-admin" / "backups"


def journal_path(root):
    return state_dir(root) / "restore-journal.json"


def lock_path(root):
    return state_dir(root) / "operations.lock"


def stage_dir(root):
    return state_dir(root) / "restore-stage"


def sha256_bytes(blob):
    return hashlib.sha256(blob).hexdigest()


def sha256_file(path):
    return sha256_bytes(Path(path).read_bytes())


def fsync_directory(path):
    descriptor = os.open(str(path), os.O_RDONLY)
    try:
        os.fsync(descriptor)
    finally:
        os.close(descriptor)


def atomic_write(path, blob):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".restore-part")
    with open(temporary, "wb") as handle:
        handle.write(blob)
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(temporary, path)
    fsync_directory(path.parent)


def write_journal(root, journal):
    atomic_write(journal_path(root), (json.dumps(journal, indent=2) + "\n").encode("utf-8"))


def read_journal(root):
    path = journal_path(root)
    if not path.is_file():
        return None
    try:
        journal = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise RestoreError("The restoration journal cannot be read: %s" % error)
    if not isinstance(journal, dict) or journal.get("state") not in UNFINISHED | {"complete"}:
        raise RestoreError("The restoration journal is not usable.")
    return journal


def unfinished(root):
    journal = read_journal(root)
    return bool(journal and journal.get("state") in UNFINISHED)


def restoration_blocked(root):
    """True when editing or publication must wait. An unreadable journal stays blocked."""
    try:
        return unfinished(root)
    except RestoreError:
        return True


def backup_reference(root, path):
    resolved = Path(path).resolve()
    base = state_dir(root).resolve()
    return resolved.relative_to(base).as_posix()


def resolve_backup(root, reference):
    if not reference:
        raise RestoreError("The pre-restoration backup is missing. Restoration stays blocked.")
    base = state_dir(root).resolve()
    candidate = Path(reference)
    path = candidate.resolve() if candidate.is_absolute() else (base / reference).resolve()
    try:
        path.relative_to(base)
    except ValueError:
        raise RestoreError("The pre-restoration backup is outside the backups folder. Restoration stays blocked.")
    return path


class OperationLock:
    def __init__(self, root):
        self.root = Path(root)
        self.handle = None

    def acquire(self, blocking=True):
        state_dir(self.root).mkdir(parents=True, exist_ok=True)
        self.handle = open(lock_path(self.root), "a+")
        flags = fcntl.LOCK_EX if blocking else fcntl.LOCK_EX | fcntl.LOCK_NB
        try:
            fcntl.flock(self.handle.fileno(), flags)
        except BlockingIOError:
            self.handle.close()
            self.handle = None
            raise RestoreError("Another merchant write, restoration, or publication is already running.")
        return self

    def release(self):
        if self.handle is not None:
            fcntl.flock(self.handle.fileno(), fcntl.LOCK_UN)
            self.handle.close()
            self.handle = None

    def __enter__(self):
        return self.acquire()

    def __exit__(self, exc_type, exc, tb):
        self.release()


def require_idle(root):
    if unfinished(root):
        raise RestoreError("An unfinished merchant restoration must be recovered before editing or publishing.")


def allowed(rel):
    return ".." not in Path(rel).parts and str(rel).startswith(ALLOWED)


def read_backup(backup):
    backup = Path(backup)
    with zipfile.ZipFile(backup) as archive:
        try:
            manifest = json.loads(archive.read("manifest.json"))
        except KeyError:
            raise RestoreError("This is not a merchant backup: manifest.json is missing.")
        if manifest.get("kind") != "johren-merchant-backup":
            raise RestoreError("This is not a merchant backup.")
        files = []
        for rel, meta in manifest.get("files", {}).items():
            if not allowed(rel):
                raise RestoreError("Refusing unexpected path in backup: " + rel)
            blob = archive.read(rel)
            digest = sha256_bytes(blob)
            if digest != meta.get("sha256"):
                raise RestoreError("Checksum mismatch for " + rel + ". The backup is damaged.")
            if meta.get("bytes") not in (None, len(blob)):
                raise RestoreError("Size mismatch for " + rel + ". The backup is damaged.")
            files.append({"path": rel, "sha256": digest, "bytes": len(blob)})
        return manifest, files


def changing_files(root, files):
    root = Path(root)
    changed = []
    for item in files:
        target = root / item["path"]
        existed = target.is_file()
        if existed and sha256_file(target) == item["sha256"]:
            continue
        changed.append({
            "path": item["path"],
            "sha256": item["sha256"],
            "existed": existed,
        })
    return changed


def fail_if(point):
    if os.environ.get("RESTORE_FAIL_AT") == point:
        raise RestoreError("simulated failure during " + point)
    if os.environ.get("RESTORE_KILL_AT") == point:
        os._exit(99)


def stage_files(root, backup, changed):
    stage = stage_dir(root)
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(backup) as archive:
        for item in changed:
            blob = archive.read(item["path"])
            if sha256_bytes(blob) != item["sha256"]:
                raise RestoreError("Staged file failed its checksum: " + item["path"])
            atomic_write(stage / item["path"], blob)
            fail_if("staging")
    verify_stage(root, changed)


def verify_stage(root, changed):
    stage = stage_dir(root)
    for item in changed:
        staged = stage / item["path"]
        if not staged.is_file() or sha256_file(staged) != item["sha256"]:
            raise RestoreError("Staged file failed its checksum: " + item["path"])


def replace_from(source, target, digest):
    atomic_write(target, Path(source).read_bytes())
    if sha256_file(target) != digest:
        raise RestoreError("Replacement file failed its checksum: " + str(target))


def cleanup(root):
    stage = stage_dir(root)
    if stage.exists():
        shutil.rmtree(stage)
    root = Path(root)
    for folder in (
        root / "site" / "data" / "merchants",
        root / "site" / "data" / "qr",
        root / "site" / "data" / "places",
        root / "site" / "media" / "merchants",
        root / "tools" / "postcard-studio" / "data",
        root / "tools" / "puzzle-admin" / "data",
        state_dir(root),
    ):
        if folder.exists():
            for path in folder.rglob("*.restore-part"):
                path.unlink()


def rollback(root, journal):
    root = Path(root)
    fresh = resolve_backup(root, journal.get("freshBackup"))
    if not fresh.is_file():
        raise RestoreError("The pre-restoration backup is missing. Restoration stays blocked.")
    try:
        manifest = merchant_backup.verify(fresh)
    except Exception as error:
        raise RestoreError("The pre-restoration backup is damaged: %s" % error)
    journal["state"] = "rolling_back"
    write_journal(root, journal)
    fail_if("rollback")
    expected = manifest.get("files") or {}
    with zipfile.ZipFile(fresh) as archive:
        names = set(archive.namelist())
        for item in journal.get("files") or []:
            rel = item["path"]
            target = root / rel
            if item.get("existed"):
                if rel not in names or rel not in expected:
                    raise RestoreError("The pre-restoration backup does not contain " + rel)
                blob = archive.read(rel)
                if sha256_bytes(blob) != expected[rel].get("sha256"):
                    raise RestoreError("The pre-restoration backup is damaged: " + rel)
                replace_from_bytes(target, blob)
                if sha256_file(target) != expected[rel].get("sha256"):
                    raise RestoreError("Rollback failed its checksum: " + rel)
            elif target.exists():
                target.unlink()
            fail_if("rollback-file")
    cleanup(root)
    journal["state"] = "complete"
    write_journal(root, journal)
    journal_path(root).unlink()


def replace_from_bytes(target, blob):
    atomic_write(target, blob)
    if Path(target).read_bytes() != blob:
        raise RestoreError("Rollback failed its checksum: " + str(target))


def recover(root):
    """Finish or roll back an interrupted restoration. Safe to call more than once."""
    root = Path(root)
    journal = read_journal(root)
    if journal is None:
        cleanup(root)
        return "idle"
    if journal.get("state") == "complete":
        cleanup(root)
        journal_path(root).unlink(missing_ok=True)
        return "complete"
    if journal.get("state") in {"staging", "staged"}:
        cleanup(root)
        journal_path(root).unlink()
        return "discarded-before-change"
    rollback(root, journal)
    return "rolled-back"


def apply_restore(root, backup):
    root = Path(root)
    backup = Path(backup)
    recover(root)
    manifest, files = read_backup(backup)
    changed = changing_files(root, files)
    fresh = merchant_backup.create(root=root)
    fresh_path = Path(fresh["path"])
    merchant_backup.verify(fresh_path)
    journal = {
        "version": 1,
        "state": "staging",
        "backup": str(backup),
        "freshBackup": backup_reference(root, fresh_path),
        "created": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "files": changed,
    }
    write_journal(root, journal)
    try:
        stage_files(root, backup, changed)
        journal["state"] = "staged"
        write_journal(root, journal)
        journal["state"] = "applying"
        write_journal(root, journal)
        fail_if("applying")
        for item in changed:
            replace_from(stage_dir(root) / item["path"], root / item["path"], item["sha256"])
            fail_if("replace")
        for item in changed:
            if sha256_file(root / item["path"]) != item["sha256"]:
                raise RestoreError("Restored file failed its checksum: " + item["path"])
        cleanup(root)
        journal["state"] = "complete"
        write_journal(root, journal)
        journal_path(root).unlink()
    except Exception:
        current = read_journal(root) or journal
        if current.get("state") in {"applying", "rolling_back"}:
            rollback(root, current)
        else:
            cleanup(root)
            if journal_path(root).exists():
                journal_path(root).unlink()
        raise
    return {"changed": len(changed), "freshBackup": str(fresh_path), "manifest": manifest}


def lock_held_by_parent():
    return os.environ.get("JOHREN_OPERATION_LOCK_HELD") == "yes"
