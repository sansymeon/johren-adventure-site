#!/usr/bin/env python3
"""Check that a Johren publish would upload only the public site.

This script does not deploy and does not change files.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
REQUIRED_QR = {
    "TA-000001",
    "TA-000010",
    "TA-000011",
    "TA-000012",
    "TA-000013",
    "TA-000099",
}
REQUIRED_MERCHANTS = {
    "TS-000001",
    "TS-000002",
    "TS-000003",
    "TS-000004",
}
PROHIBITED_NAMES = {
    "admin.secret",
    ".env",
    "register.json",
    "id_rsa",
    "id_ed25519",
}
PROHIBITED_PARTS = {
    "artwork",
    "merchant-register",
    "postcard-studio",
    "private-media",
    ".git",
    ".netlify",
}
PRIVATE_MERCHANT_KEYS = {
    "payment",
    "phone",
    "telephone",
    "email",
    "contact",
    "privateNote",
    "private_note",
}


def fail(message: str) -> None:
    print("PREFLIGHT FAILED: " + message)
    raise SystemExit(1)


def git_text(args: list[str]) -> str:
    try:
        return subprocess.check_output(["git", "-C", str(ROOT), *args], text=True).strip()
    except (subprocess.CalledProcessError, FileNotFoundError):
        return ""


def check_repository() -> None:
    if not (ROOT / "tools" / "publish-site.sh").is_file():
        fail("this folder is not the Johren repository")
    if not (SITE / "index.html").is_file():
        fail("site/index.html is missing")
    if SITE.resolve() != (ROOT / "site").resolve():
        fail("publish directory is not the repository site folder")
    remote = git_text(["remote", "get-url", "origin"])
    if "johren-adventure-site" not in remote:
        fail("origin is not the Johren repository")


def check_tree() -> None:
    for dirpath, dirnames, filenames in os.walk(SITE, followlinks=False):
        current = Path(dirpath)
        for name in list(dirnames) + filenames:
            path = current / name
            relative = path.relative_to(SITE).as_posix()
            if path.is_symlink():
                target = path.resolve()
                try:
                    target.relative_to(SITE.resolve())
                except ValueError:
                    fail("symlink leaves the site folder: " + relative)
                if not target.exists():
                    fail("broken symlink: " + relative)
            lowered = name.lower()
            if lowered in PROHIBITED_NAMES or name in PROHIBITED_NAMES:
                fail("prohibited file in site/: " + relative)
            if any(part in PROHIBITED_PARTS for part in Path(relative).parts):
                fail("private folder inside site/: " + relative)
            if lowered.endswith((".pem", ".key", ".p12")):
                fail("credential-like file in site/: " + relative)


def load_json(path: Path) -> dict:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        fail("cannot read " + str(path.relative_to(ROOT)))
    if not isinstance(data, dict):
        fail(str(path.relative_to(ROOT)) + " is not an object")
    return data


def check_registries() -> None:
    merchants = load_json(SITE / "data" / "merchants" / "merchants.json")
    qr = load_json(SITE / "data" / "qr" / "destinations.json")
    merchant_rows = merchants.get("merchants")
    entries = qr.get("entries")
    if not isinstance(merchant_rows, dict) or not isinstance(entries, dict):
        fail("merchant or QR registry is missing its records")
    missing_merchants = REQUIRED_MERCHANTS - set(merchant_rows)
    missing_qr = REQUIRED_QR - set(entries)
    if missing_merchants:
        fail("required merchant ids are missing: " + ", ".join(sorted(missing_merchants)))
    if missing_qr:
        fail("required QR ids are missing: " + ", ".join(sorted(missing_qr)))
    if entries.get("TA-000099", {}).get("path") != "/shops/TS-000004/":
        fail("TA-000099 must stay assigned to /shops/TS-000004/")
    for merchant_id, row in merchant_rows.items():
        if not isinstance(row, dict):
            fail(merchant_id + " is not a merchant record")
        private = PRIVATE_MERCHANT_KEYS.intersection(row)
        if private:
            fail(merchant_id + " contains private fields: " + ", ".join(sorted(private)))
        for code in row.get("qrs") or []:
            entry = entries.get(code)
            if not entry:
                fail(merchant_id + " uses QR " + code + " which is not in the public QR file")
            if entry.get("status") != "assigned":
                fail(code + " is listed on a merchant but is not assigned")
    redirects = (SITE / "_redirects").read_text(encoding="utf-8")
    if "/q/*" not in redirects or "/q/index.html" not in redirects:
        fail("site/_redirects must keep the QR rewrite")
    if (SITE / "private-media").exists():
        fail("site/private-media must not be published")
    if (SITE / "data" / "merchants" / "merchants-private.json").exists():
        fail("the private merchant sidecar must not be inside site/")
    for path in sorted((SITE / "data" / "merchants").glob("*.json")):
        text = path.read_text(encoding="utf-8").replace("\\/", "/")
        if "/private-media/" in text:
            fail(str(path.relative_to(ROOT)) + " points at private artwork")


def report_git() -> None:
    commit = git_text(["rev-parse", "HEAD"]) or "unknown"
    branch = git_text(["rev-parse", "--abbrev-ref", "HEAD"]) or "unknown"
    dirty = git_text(["status", "--porcelain", "--", "site"])
    print("Repository: " + str(ROOT))
    print("Publish directory: " + str(SITE))
    print("Git branch: " + branch)
    print("Git commit: " + commit)
    if dirty:
        print("Site folder: has uncommitted changes")
    else:
        print("Site folder: matches the Git commit")


def main() -> int:
    check_repository()
    check_tree()
    check_registries()
    report_git()
    print("PREFLIGHT OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
