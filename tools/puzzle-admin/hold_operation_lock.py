#!/usr/bin/env python3
"""Hold the merchant operation lock, optionally recover, then run a command.

The child inherits JOHREN_OPERATION_LOCK_HELD=yes so it does not try to take
the same lock again.
"""

import argparse
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import restore_transaction  # noqa: E402


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--recover", action="store_true")
    parser.add_argument("--root", default=str(ROOT))
    parser.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    command = args.command
    if command and command[0] == "--":
        command = command[1:]
    if not command:
        raise SystemExit("Give the command to run while the operation lock is held.")
    root = Path(args.root).resolve()
    with restore_transaction.OperationLock(root):
        if args.recover:
            result = restore_transaction.recover(root)
            print("Restoration recovery: " + result)
        environment = dict(os.environ)
        environment["JOHREN_OPERATION_LOCK_HELD"] = "yes"
        completed = subprocess.run(command, env=environment)
    raise SystemExit(completed.returncode)


if __name__ == "__main__":
    try:
        main()
    except restore_transaction.RestoreError as error:
        raise SystemExit(str(error))
