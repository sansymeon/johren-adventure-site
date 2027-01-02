#!/usr/bin/env python3
"""Checks run by tools/publish-site.sh before anything is sent to Netlify.

1. Private merchant artwork must not be inside site/. Draft editions, retained
   (tier-hidden) assets and removed gallery photos live under
   tools/puzzle-admin/data/private-media/ and are never deployed. A file that a
   private record points at but that still sits in site/ stops the publish.
2. Nothing in the public merchant data may point at /private-media/.
3. An enabled Standard or Premium merchant with nothing to collect today (no active
   edition, or no puzzle picture for a Premium merchant) needs an explicit yes:
   type it at the prompt, or set PUBLISH_CONFIRM_NO_REWARD=yes (the Admin button does).

Exit 0: safe to publish. Exit 1: private artwork is inside site/. Exit 2: a merchant
would go live with nothing to collect and nobody confirmed it.
"""

import hashlib
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import demo_merchants as dm  # noqa: E402

SITE = dm.SITE


def file_hash(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def private_files_in_site():
    found = []
    folder = SITE / "private-media"
    if folder.exists():
        found.append("site/private-media exists")
    if (SITE / "data" / "merchants" / "merchants-private.json").exists():
        found.append("site/data/merchants/merchants-private.json exists")
    return found


def check():
    problems = []
    notes = []
    problems.extend(private_files_in_site())
    data = dm.read_only()
    day = dm.today()
    public_refs = set()
    private_places = []
    for row in data["merchants"].values():
        for container, key, private in dm.media_places(row, day):
            ref = container[key]
            if not isinstance(ref, str):
                continue
            if private:
                private_places.append((row["id"], ref))
            else:
                public_refs.add(ref)
    for mid, ref in private_places:
        match = dm.MEDIA_REF.match(ref)
        if not match:
            continue
        path = SITE / "media" / "merchants" / match.group(1) / match.group(2)
        if not path.is_file():
            continue
        if ref in public_refs:
            notes.append("%s: private record shares %s with a public page, so it is deployed" % (mid, ref))
        else:
            problems.append("%s: private artwork %s is inside site/ (run tools/puzzle-admin/privatize-merchant-media.py)" % (mid, ref))
    for path in sorted((SITE / "data" / "merchants").glob("*.json")):
        if "/private-media/" in path.read_text(encoding="utf-8").replace("\\/", "/"):
            problems.append("%s points at /private-media/" % path.relative_to(dm.ROOT))
    public_hashes = {}
    folder = SITE / "media" / "merchants"
    private_root = dm.PRIVATE_MEDIA
    if private_root.exists() and folder.exists():
        for path in folder.rglob("*"):
            if path.is_file() and "thumbs" not in path.parts:
                public_hashes.setdefault(file_hash(path), path)
        for path in sorted(private_root.rglob("*")):
            if path.is_file() and file_hash(path) in public_hashes:
                notes.append("%s has the same bytes as the deployed file %s" % (path.relative_to(dm.ROOT), public_hashes[file_hash(path)].relative_to(dm.ROOT)))
    for mid, row in sorted(data["merchants"].items()):
        for edition in row.get("editions") or []:
            if edition.get("status") == "scheduled" and dm.edition_start(edition) > day:
                notes.append("%s %s is scheduled for %s: its artwork is public from this deploy, before it starts" % (mid, edition.get("id"), dm.edition_start(edition)))
    return problems, notes, dm.operating_warnings()


def confirmed():
    if os.environ.get("PUBLISH_GUARD_REPORT_ONLY") == "yes":
        return True
    if os.environ.get("PUBLISH_CONFIRM_NO_REWARD") == "yes":
        return True
    if sys.stdin.isatty() and sys.stdout.isatty():
        answer = input("Type yes to publish these merchants anyway: ")
        return answer.strip().lower() == "yes"
    return False


def main():
    problems, notes, warnings = check()
    for note in notes:
        print("note: " + note)
    if problems:
        for problem in problems:
            print("BLOCKED: " + problem)
        return 1
    if warnings:
        print("These merchants are enabled but nothing can be collected from them today (Japan time):")
        for item in warnings:
            print("  %s %s (%s)" % (item["id"], item["name"], item["plan"]))
            for message in item["messages"]:
                print("    - " + message)
        if os.environ.get("PUBLISH_GUARD_REPORT_ONLY") == "yes":
            print("Dry run: missing collectible artwork is a warning. A real publish needs explicit confirmation.")
        elif not confirmed():
            print("Publish stopped. Nothing was deployed. Fix the merchants above, or confirm explicitly.")
            return 2
        else:
            print("Confirmed: publishing with those merchants as they are.")
    print("publish guard: ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
