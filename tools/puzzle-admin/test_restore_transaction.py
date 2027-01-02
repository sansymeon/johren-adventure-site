#!/usr/bin/env python3
"""Isolated restoration tests. Uses synthetic files only."""

import hashlib
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import merchant_backup
import restore_transaction

FAILED = []
PASSED = []


def check(label, condition, detail=""):
    (PASSED if condition else FAILED).append(label)
    print(("PASS  " if condition else "FAIL  ") + label + ("" if condition else "   " + str(detail)))


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def make_root():
    root = Path(tempfile.mkdtemp(prefix="restore-tx-"))
    (root / "site/data/merchants").mkdir(parents=True)
    (root / "site/data/qr").mkdir(parents=True)
    (root / "site/media/merchants/shop").mkdir(parents=True)
    (root / "site/data/merchants/merchants.json").write_text("original-merchants\n", encoding="utf-8")
    (root / "site/data/qr/destinations.json").write_text("original-destinations\n", encoding="utf-8")
    (root / "site/media/merchants/shop/art.txt").write_text("original-art\n", encoding="utf-8")
    return root


def snapshot(root):
    files = [
        "site/data/merchants/merchants.json",
        "site/data/qr/destinations.json",
        "site/media/merchants/shop/art.txt",
    ]
    return {name: digest(root / name) for name in files}


def change(root):
    (root / "site/data/merchants/merchants.json").write_text("changed-merchants\n", encoding="utf-8")
    (root / "site/data/qr/destinations.json").write_text("changed-destinations\n", encoding="utf-8")
    (root / "site/media/merchants/shop/art.txt").write_text("changed-art\n", encoding="utf-8")


def leftovers(root):
    return [str(path) for path in root.rglob("*.restore-part")]


def main():
    genuine = Path(__file__).resolve().parents[2]
    genuine_before = {
        "merchants": digest(genuine / "site/data/merchants/merchants.json"),
        "destinations": digest(genuine / "site/data/qr/destinations.json"),
    }

    root = make_root()
    backup = merchant_backup.create(root=root)
    original = snapshot(root)
    change(root)
    changed = snapshot(root)
    result = restore_transaction.apply_restore(root, backup["path"])
    check("normal restoration restores the backup bytes", snapshot(root) == original, result)
    check("normal restoration leaves no journal", not restore_transaction.journal_path(root).exists())
    check("normal restoration leaves no temporary files", leftovers(root) == [] and not restore_transaction.stage_dir(root).exists())

    root = make_root()
    backup = merchant_backup.create(root=root)
    change(root)
    before = snapshot(root)
    os.environ["RESTORE_FAIL_AT"] = "staging"
    try:
        restore_transaction.apply_restore(root, backup["path"])
        check("failure during staging stops", False)
    except restore_transaction.RestoreError:
        check("failure during staging stops", True)
    finally:
        os.environ.pop("RESTORE_FAIL_AT", None)
    check("failure during staging leaves active files unchanged", snapshot(root) == before)
    check("failure during staging clears the journal", not restore_transaction.unfinished(root))
    check("failure during staging cleans temporary files", leftovers(root) == [] and not restore_transaction.stage_dir(root).exists())

    root = make_root()
    backup = merchant_backup.create(root=root)
    change(root)
    before = snapshot(root)
    os.environ["RESTORE_FAIL_AT"] = "replace"
    try:
        restore_transaction.apply_restore(root, backup["path"])
        check("failure during replacement stops", False)
    except restore_transaction.RestoreError:
        check("failure during replacement stops", True)
    finally:
        os.environ.pop("RESTORE_FAIL_AT", None)
    check("failure during replacement rolls active files back", snapshot(root) == before)
    check("failure during replacement clears the journal", not restore_transaction.unfinished(root))
    check("failure during replacement cleans temporary files", leftovers(root) == [])

    root = make_root()
    backup = merchant_backup.create(root=root)
    change(root)
    before = snapshot(root)
    env = dict(os.environ, RESTORE_KILL_AT="replace")
    killed = subprocess.run(
        [sys.executable, str(HERE / "restore-merchant-backup.py"), backup["path"], "--root", str(root), "--apply", "--allow-running-admin"],
        env=env,
        capture_output=True,
        text=True,
    )
    check("forced termination stops the restore process", killed.returncode == 99, (killed.returncode, killed.stderr[-200:]))
    check("forced termination leaves an unfinished journal", restore_transaction.unfinished(root))
    recovered = restore_transaction.recover(root)
    check("restart recovery rolls the interrupted restore back", recovered == "rolled-back" and snapshot(root) == before, recovered)
    check("restart recovery clears the journal", not restore_transaction.unfinished(root))
    check("restart recovery cleans temporary files", leftovers(root) == [] and not restore_transaction.stage_dir(root).exists())

    root = make_root()
    backup = merchant_backup.create(root=root)
    change(root)
    before = snapshot(root)
    env = dict(os.environ, RESTORE_FAIL_AT="replace", RESTORE_KILL_AT="rollback")
    killed = subprocess.run(
        [sys.executable, str(HERE / "restore-merchant-backup.py"), backup["path"], "--root", str(root), "--apply", "--allow-running-admin"],
        env=env,
        capture_output=True,
        text=True,
    )
    check("interruption during rollback stops the process", killed.returncode == 99, (killed.returncode, killed.stdout[-200:], killed.stderr[-200:]))
    check("interrupted rollback leaves an unfinished journal", restore_transaction.unfinished(root))
    recovered = restore_transaction.recover(root)
    check("recovery after interrupted rollback restores the pre-restore files", recovered == "rolled-back" and snapshot(root) == before, (recovered, snapshot(root), before))
    check("recovery after interrupted rollback cleans temporary files", leftovers(root) == [] and not restore_transaction.stage_dir(root).exists())

    root = make_root()
    backup = merchant_backup.create(root=root)
    change(root)
    before = snapshot(root)
    env = dict(os.environ, RESTORE_FAIL_AT="replace", RESTORE_KILL_AT="rollback-file")
    killed = subprocess.run(
        [sys.executable, str(HERE / "restore-merchant-backup.py"), backup["path"], "--root", str(root), "--apply", "--allow-running-admin"],
        env=env,
        capture_output=True,
        text=True,
    )
    check("interruption after a rollback file write stops the process", killed.returncode == 99, (killed.returncode, killed.stderr[-200:]))
    recovered = restore_transaction.recover(root)
    check("recovery after a partial rollback restores the pre-restore files", recovered == "rolled-back" and snapshot(root) == before, recovered)
    check("recovery after a partial rollback cleans temporary files", leftovers(root) == [] and not restore_transaction.stage_dir(root).exists())

    root = make_root()
    backup = merchant_backup.create(root=root)
    change(root)
    env = dict(os.environ, RESTORE_KILL_AT="replace")
    subprocess.run(
        [sys.executable, str(HERE / "restore-merchant-backup.py"), backup["path"], "--root", str(root), "--apply", "--allow-running-admin"],
        env=env,
        capture_output=True,
        text=True,
    )
    journal = restore_transaction.read_journal(root)
    restore_transaction.resolve_backup(root, journal["freshBackup"]).unlink()
    interrupted = snapshot(root)
    try:
        restore_transaction.recover(root)
        check("missing recovery backup keeps restoration blocked", False)
    except restore_transaction.RestoreError:
        check("missing recovery backup keeps restoration blocked", restore_transaction.unfinished(root))
    check("missing recovery backup does not invent file contents", snapshot(root) == interrupted)
    check("missing recovery backup leaves the journal in place", restore_transaction.journal_path(root).exists())

    root = make_root()
    backup = merchant_backup.create(root=root)
    change(root)
    env = dict(os.environ, RESTORE_KILL_AT="replace")
    subprocess.run(
        [sys.executable, str(HERE / "restore-merchant-backup.py"), backup["path"], "--root", str(root), "--apply", "--allow-running-admin"],
        env=env,
        capture_output=True,
        text=True,
    )
    journal = restore_transaction.read_journal(root)
    restore_transaction.resolve_backup(root, journal["freshBackup"]).write_bytes(b"not a zip")
    interrupted = snapshot(root)
    try:
        restore_transaction.recover(root)
        check("corrupted recovery backup keeps restoration blocked", False)
    except restore_transaction.RestoreError:
        check("corrupted recovery backup keeps restoration blocked", restore_transaction.unfinished(root))
    check("corrupted recovery backup does not invent file contents", snapshot(root) == interrupted)

    root = make_root()
    backup = merchant_backup.create(root=root)
    change(root)
    before = snapshot(root)
    dry = subprocess.run(
        [sys.executable, str(HERE / "restore-merchant-backup.py"), backup["path"], "--root", str(root)],
        capture_output=True,
        text=True,
    )
    check("restore dry run writes nothing", dry.returncode == 0 and snapshot(root) == before and not restore_transaction.journal_path(root).exists(), dry.stdout[-200:])

    root = make_root()
    held = restore_transaction.OperationLock(root)
    held.acquire()
    blocked = restore_transaction.OperationLock(root)
    try:
        blocked.acquire(blocking=False)
        check("a second operation cannot take the lock", False)
    except restore_transaction.RestoreError:
        check("a second operation cannot take the lock", True)
    finally:
        held.release()

    genuine_after = {
        "merchants": digest(genuine / "site/data/merchants/merchants.json"),
        "destinations": digest(genuine / "site/data/qr/destinations.json"),
    }
    check("genuine merchant and destination files are unchanged", genuine_before == genuine_after, (genuine_before, genuine_after))

    print("%d passed, %d failed" % (len(PASSED), len(FAILED)))
    return 1 if FAILED else 0


if __name__ == "__main__":
    sys.exit(main())
