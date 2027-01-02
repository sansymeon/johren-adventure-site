#!/usr/bin/env python3
"""Restore a merchant backup zip made by the Admin "Back up now" button.

Dry run by default. With --apply the restore is a recoverable transaction:
it verifies the backup, writes and verifies a fresh backup of the current state,
stages and verifies every replacement, writes a journal, and only then changes
active files. If the process stops, the next Admin start, publish, or restore
recovers the unfinished transaction.

A merchant backup contains shared records and may affect more than one merchant.
Stop Admin before applying. Do not run two Admin instances against the same files.
"""

import argparse
import socket
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import restore_transaction  # noqa: E402


def admin_running(port=8770):
    with socket.socket() as probe:
        probe.settimeout(0.3)
        return probe.connect_ex(("127.0.0.1", port)) == 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("backup", nargs="?", help="path to merchant-backup-*.zip")
    parser.add_argument("--apply", action="store_true", help="write the files; without it nothing changes")
    parser.add_argument("--recover", action="store_true", help="recover an unfinished restoration and stop")
    parser.add_argument("--root", default=str(ROOT), help="repository root (default: this repository)")
    parser.add_argument("--allow-running-admin", action="store_true")
    args = parser.parse_args()
    root = Path(args.root).resolve()

    if args.recover:
        if restore_transaction.lock_held_by_parent():
            result = restore_transaction.recover(root)
        else:
            with restore_transaction.OperationLock(root):
                result = restore_transaction.recover(root)
        print("Restoration recovery: " + result)
        return

    if not args.backup:
        sys.exit("Give the merchant backup zip, or use --recover.")

    manifest, files = restore_transaction.read_backup(args.backup)
    changed = restore_transaction.changing_files(root, files)
    print("Backup made %s from commit %s with %d files." % (manifest.get("created"), manifest.get("gitHead"), len(files)))
    print("This backup contains shared merchant, QR, map and media records. Restoring it can change more than one merchant.")
    for item in changed:
        print("  change   %s" % item["path"])
    print("%d of %d files would change." % (len(changed), len(files)))
    if not args.apply:
        print("Dry run only. Run again with --apply to restore.")
        return
    if admin_running() and not args.allow_running_admin:
        sys.exit("Admin is running on port 8770. Stop it first, then run this again.")
    if restore_transaction.lock_held_by_parent():
        result = restore_transaction.apply_restore(root, args.backup)
    else:
        with restore_transaction.OperationLock(root):
            result = restore_transaction.apply_restore(root, args.backup)
    print("Restored %d files." % result["changed"])
    print("The fresh backup of the state before this restore is %s" % result["freshBackup"])


if __name__ == "__main__":
    try:
        main()
    except restore_transaction.RestoreError as error:
        raise SystemExit(str(error))
