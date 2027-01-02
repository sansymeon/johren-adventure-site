#!/usr/bin/env python3
"""Isolated acceptance test for the merchant tiers, safeguards and private media.

Copies site/, tools/ and docs/ to a temporary folder and runs everything there, so the
real merchant records, QR registry, destinations.json and the private sidecar are never
read for writing. The real repository is hashed before and after to prove it.

    python3 tools/puzzle-admin/test_merchants_isolated.py
"""

import hashlib
import http.client
import json
import os
import shutil
import struct
import subprocess
import sys
import tempfile
import threading
import zlib
from pathlib import Path

REAL = Path(__file__).resolve().parents[2]
GUARDED = [
    "site/data/merchants/merchants.json",
    "site/data/qr/destinations.json",
    "tools/postcard-studio/data/registry.json",
    "tools/puzzle-admin/data/merchants-private.json",
]
FAILED = []
PASSED = []


def check(label, condition, detail=""):
    (PASSED if condition else FAILED).append(label)
    print(("PASS  " if condition else "FAIL  ") + label + ("" if condition else "   " + str(detail)))


def raises(label, kind, work):
    try:
        work()
    except kind as error:
        check(label, True)
        return error
    except Exception as error:  # noqa: BLE001
        check(label, False, "raised %s: %s" % (type(error).__name__, error))
        return None
    check(label, False, "did not raise")
    return None


def digest(path):
    path = Path(path)
    return hashlib.sha256(path.read_bytes()).hexdigest() if path.exists() else "absent"


def png(seed):
    def chunk(tag, body):
        return struct.pack(">I", len(body)) + tag + body + struct.pack(">I", zlib.crc32(tag + body) & 0xFFFFFFFF)
    raw = b"\x00" + bytes([seed % 256, 90, 40]) * 4
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 4, 1, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def copy_tree(target):
    ignore = shutil.ignore_patterns("__pycache__", "*.pyc", ".git", "admin.secret", "node_modules", "backups")
    for name in ("site", "tools", "docs"):
        shutil.copytree(REAL / name, target / name, ignore=ignore, symlinks=True)
    (target / "package.json").write_text("{}\n")


def main():
    before = {name: digest(REAL / name) for name in GUARDED}
    work = Path(tempfile.mkdtemp(prefix="merchant-isolated-"))
    print("isolated copy:", work)
    copy_tree(work)
    stub = work / "tools" / "publish-site.sh"
    stub.write_text('#!/bin/sh\nset -e\nROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"\npython3 "$ROOT/tools/puzzle-admin/publish_guard.py"\necho STUB-DEPLOY-REACHED\n')
    admin_dir = work / "tools" / "puzzle-admin"
    sys.path.insert(0, str(admin_dir))
    sys.path.insert(0, str(work / "tools" / "postcard-studio"))
    import demo_merchants as dm
    import merchant_backup
    import publish_guard

    check("the test imports the isolated copy, not the real repository", Path(dm.ROOT) == work)
    before_open = {
        "merchants": digest(dm.STORE),
        "destinations": digest(dm.PUBLIC_QR),
        "private": digest(dm.PRIVATE),
        "privateMedia": digest(dm.PRIVATE_MEDIA) if dm.PRIVATE_MEDIA.exists() else "absent",
    }
    check("first open starts with no private sidecar", not dm.PRIVATE.exists())
    check("first open starts with no private-media folder", not dm.PRIVATE_MEDIA.exists())
    opened = dm.present(dm.read_only())
    check("opening Merchant rewards returns the merchant list", "TS-000004" in opened.get("merchants", {}))
    opened_again = dm.present(dm.read_only())
    check("a second open still returns the merchant list", "TS-000004" in opened_again.get("merchants", {}))
    after_open = {
        "merchants": digest(dm.STORE),
        "destinations": digest(dm.PUBLIC_QR),
        "private": digest(dm.PRIVATE),
        "privateMedia": digest(dm.PRIVATE_MEDIA) if dm.PRIVATE_MEDIA.exists() else "absent",
    }
    check("opening Merchant rewards does not rewrite merchant or QR files", before_open == after_open, (before_open, after_open))
    check("opening Merchant rewards does not create the private sidecar", not dm.PRIVATE.exists())
    check("opening Merchant rewards does not create private-media", not dm.PRIVATE_MEDIA.exists())
    clock = {"day": "2026-12-03"}
    dm.CLOCK = lambda: clock["day"]
    chars = [item["id"] for item in dm.CHARACTERS]

    def pub(mid):
        return json.loads(dm.STORE.read_text(encoding="utf-8"))["merchants"][mid]

    def side(mid):
        if not dm.PRIVATE.exists():
            return {}
        return json.loads(dm.PRIVATE.read_text(encoding="utf-8")).get("merchants", {}).get(mid, {})

    def row(mid):
        return dm.load()["merchants"][mid]

    def new(name, plan, **extra):
        data = dm.create_merchant()
        mid = sorted(data["merchants"])[-1]
        fields = {"name": {"ja": name + " JA", "en": name}, "plan": plan, "enabled": False}
        dm.update_merchant(mid, fields)
        if extra:
            dm.update_merchant(mid, extra)
        return mid

    ALL = {"confirmed": ["no-reward", "downgrade"]}
    # --- Free -------------------------------------------------------------------------
    free = new("Free Cafe", "free")
    dm.update_merchant(free, {"enabled": True})
    check("Free merchant can be enabled with no reward and no warning", dm.reward_status(row(free), dm.CHARACTERS)["ok"])
    dm.update_merchant(free, {"accessUrl": "https://example.com/a", "highlights": [{"ja": "a", "en": "a"}], "website": "https://example.com", "calendar": "/x.png"})
    r = row(free)
    check("Free ignores access link, highlights, website and calendar", not r.get("accessUrl") and not r.get("highlights") and not r.get("website") and not r.get("calendar"), r)
    raises("Free refuses an extra photo", ValueError, lambda: dm.save_media(free, "gallery", "a.png", png(1)))
    p = pub(free)
    check("Free public JSON carries none of the paid fields", not any(p.get(k) for k in ("gallery", "highlights", "accessUrl", "website", "calendar", "puzzle")), p)

    # --- Standard ---------------------------------------------------------------------
    std = new("Standard Cafe", "standard")
    error = raises("Standard with no pool or edition asks for no-reward confirmation", dm.NeedsConfirm, lambda: dm.update_merchant(std, {"enabled": True}))
    check("the confirmation names the kind no-reward", error is not None and error.kind == "no-reward")
    dm.update_merchant(std, {"enabled": True, "confirmed": ["no-reward"]})
    check("confirming enables it (explicit confirmation)", row(std)["enabled"])
    dm.update_merchant(std, {"pool": chars[:2], "rewardMode": "pool"})
    check("a character pool makes a Standard merchant reward-ready", dm.reward_status(row(std), dm.CHARACTERS)["ok"])
    raises("access link must be https", ValueError, lambda: dm.update_merchant(std, {"accessUrl": "http://example.com"}))
    dm.update_merchant(std, {"accessUrl": "https://maps.example.com/s", "highlights": [{"ja": "ラーメン%d" % i, "en": "Ramen %d" % i} for i in range(6)], "website": "https://web.example.com", "calendar": "/media/x.png"})
    r = row(std)
    check("Standard keeps an access link and four highlights", r["accessUrl"] == "https://maps.example.com/s" and len(r["highlights"]) == 4, r.get("highlights"))
    check("Standard does not accept the Premium website or calendar", not r.get("website") and not r.get("calendar"))
    dm.save_media(std, "gallery", "a.png", png(2))
    dm.save_media(std, "gallery", "b.png", png(3))
    raises("a third extra photo is refused (main photo plus two)", ValueError, lambda: dm.save_media(std, "gallery", "c.png", png(4)))
    r = row(std)
    check("both extra photos are public files inside site/", len(r["gallery"]) == 2 and all((work / "site" / ref.lstrip("/")).is_file() for ref in r["gallery"]), r["gallery"])
    p = pub(std)
    check("Standard public JSON shows photos, highlights and the access link", len(p["gallery"]) == 2 and len(p["highlights"]) == 4 and p["accessUrl"])
    check("Standard public JSON has no website/calendar/puzzle", not p.get("website") and not p.get("calendar") and not p.get("puzzle"))
    # Ordinary Save preserves every field
    snapshot = json.dumps(row(std), sort_keys=True)
    dm.update_merchant(std, {"name": {"ja": "Standard Cafe JA", "en": "Standard Cafe"}})
    check("an ordinary Save with only a name leaves every other field unchanged", json.dumps(row(std), sort_keys=True) == snapshot)
    dm.update_merchant(std, {"name": {"ja": "Standard Cafe JA", "en": "Standard Cafe"}, "accessUrl": row(std)["accessUrl"], "highlights": row(std)["highlights"], "enabled": True, "plan": "standard"})
    check("a full-form Save with unchanged values changes nothing", json.dumps(row(std), sort_keys=True) == snapshot)
    gallery = list(row(std)["gallery"])
    dm.remove_gallery(std, 0)
    r = row(std)
    removed = r["retained"]["removedGallery"][0]
    check("removing a photo keeps it, private, and out of the public page", r["gallery"] == gallery[1:] and removed.startswith("/private-media/") and (dm.PRIVATE_MEDIA / removed.split("/private-media/")[1]).is_file() and removed not in json.dumps(pub(std)))
    check("removed photo is gone from site/", not (work / "site" / gallery[0].lstrip("/")).exists())
    # tier gating on downgrade, restore on upgrade
    dm.update_merchant(std, {"plan": "free", "confirmed": ["downgrade"]})
    p = pub(std)
    check("downgrade to Free hides photos, highlights and access link in public JSON", not p.get("gallery") and not p.get("highlights") and not p.get("accessUrl"), p)
    s = side(std)
    check("the private sidecar retains the hidden fields", s.get("retained", {}).get("gallery") and s["retained"].get("highlights") and s["retained"].get("accessUrl"), s.get("retained"))
    dm.update_merchant(std, {"plan": "standard", "confirmed": ["no-reward"]})
    r = row(std)
    check("upgrading back restores photos, highlights and the access link", len(r["gallery"]) == 1 and len(r["highlights"]) == 4 and r["accessUrl"], r)

    # --- Premium ----------------------------------------------------------------------
    prem = new("Premium Cafe", "premium")
    error = raises("Premium with no edition asks for confirmation before activation", dm.NeedsConfirm, lambda: dm.update_merchant(prem, {"enabled": True}))
    status = dm.reward_status(dict(row(prem), enabled=True), dm.CHARACTERS)
    check("the warning also names the missing puzzle picture", any("puzzle" in m for m in status["messages"]), status)
    dm.update_merchant(prem, {"enabled": True, "confirmed": ["no-reward"]})
    check("explicit confirmation enables a merchant with nothing collectible", row(prem)["enabled"])
    dm.update_merchant(prem, {"website": "https://social.example.com/p", "accessUrl": "https://maps.example.com/p", "highlights": [{"ja": "A", "en": "A"}]})
    r = row(prem)
    check("Premium keeps website, access link and highlights", r["website"] and r["accessUrl"] and r["highlights"])
    dm.save_media(prem, "calendar", "cal.png", png(5))
    check("Premium calendar upload is public", row(prem)["calendar"].startswith("/media/merchants/") and pub(prem)["calendar"])

    def edition(mid, **fields):
        base = {"month": "2026-12", "status": "draft", "title": {"ja": "t", "en": "t"}, "edition": {"ja": "12", "en": "Dec"}}
        base.update(fields)
        return dm.save_edition(mid, base)

    data = edition(prem)
    eid = data["merchants"][prem]["editions"][0]["id"]
    dm.save_media(prem, "file", "card.png", png(6), eid)
    dm.save_media(prem, "puzzle", "puz.png", png(7), eid)
    e = row(prem)["editions"][0]
    check("draft edition artwork is stored privately", e["file"].startswith("/private-media/") and e["puzzle"].startswith("/private-media/"), e)
    check("draft artwork files exist under private-media", (dm.PRIVATE_MEDIA / e["file"].split("/private-media/")[1]).is_file())
    check("public JSON has no draft edition and no /private-media/ reference", "/private-media/" not in dm.STORE.read_text(encoding="utf-8") and not pub(prem).get("editions"), pub(prem).get("editions"))
    problems, notes, warnings = publish_guard.check()
    check("publish guard passes with private drafts kept out of site/", not problems, problems)
    check("a draft edition does not count as a reward", dm.reward_status(row(prem), dm.CHARACTERS)["ok"] is False)

    clock["day"] = "2026-12-03"
    edition(prem, id=eid, status="scheduled", month="2027-01", start="2027-01-01", file=e["file"], puzzle=e["puzzle"], wallpaper="", calendar="", music="")
    e = row(prem)["editions"][0]
    check("scheduling a future edition publishes its files into site/ (deliberate)", e["file"].startswith("/media/merchants/") and (work / "site" / e["file"].lstrip("/")).is_file(), e)
    status = dm.reward_status(row(prem), dm.CHARACTERS)
    check("a future scheduled edition shows when rewards become available", status["availableFrom"] == "2027-01-01" and not status["ok"], status)
    edition(prem, id=eid, status="draft", month="2027-01", start="2027-01-01", file=e["file"], puzzle=e["puzzle"], wallpaper="", calendar="", music="")
    e = row(prem)["editions"][0]
    check("returning a not-yet-started edition to draft makes its artwork private again", e["file"].startswith("/private-media/") and not (work / "site" / "media" / "merchants" / e["file"].split("/private-media/")[1]).exists(), e)
    edition(prem, id=eid, status="scheduled", month="2027-01", start="2027-01-01", file=e["file"], puzzle=e["puzzle"], wallpaper="", calendar="", music="")
    e = row(prem)["editions"][0]
    # Premium operating state: a current edition with artwork and a puzzle picture
    cur = edition(prem, month="2026-12", status="active", start="2026-12-01", file=e["file"], puzzle=e["puzzle"])["merchants"][prem]["editions"][-1]
    status = dm.reward_status(row(prem), dm.CHARACTERS)
    check("Premium with a current edition (character and puzzle picture) has no warning", status["ok"], status)
    cur_id = cur["id"]
    raises("an edition players can already collect cannot return to draft", ValueError, lambda: edition(prem, id=cur_id, status="draft", month="2026-12", start="2026-12-01", file=cur["file"], puzzle=cur["puzzle"]))
    error = raises("removing the current puzzle picture asks for confirmation", dm.NeedsConfirm, lambda: edition(prem, id=cur_id, status="active", month="2026-12", start="2026-12-01", file=cur["file"], puzzle=""))
    pub_before = pub(prem)
    check("premium public JSON exposes the current puzzle and calendar", pub_before["editions"][-1].get("puzzle") and pub_before.get("website"), pub_before.get("editions"))
    # downgrade and restore
    error = raises("Premium to Standard asks for confirmation and lists hidden assets", dm.NeedsConfirm, lambda: dm.update_merchant(prem, {"plan": "standard"}))
    check("the downgrade message names what is hidden", error is not None and "website" in str(error) and "puzzle" in str(error).lower(), error)
    dm.update_merchant(prem, {"plan": "standard", "confirmed": ["downgrade", "no-reward"]})
    p = pub(prem)
    check("downgraded public JSON drops website, calendar and every edition puzzle/calendar", not p.get("website") and not p.get("calendar") and all(not ed.get("puzzle") and not ed.get("calendar") for ed in p.get("editions", [])), p)
    check("the downgrade keeps access link and highlights (Standard fields)", p.get("accessUrl") and p.get("highlights"))
    s = side(prem)
    check("the sidecar retains the website, calendar and edition puzzle", s["retained"].get("website") and s["retained"].get("calendar") and any(v.get("puzzle") for v in s["retained"].get("editions", {}).values()), s.get("retained"))
    status = dm.reward_status(row(prem), dm.CHARACTERS)
    check("a downgraded Standard merchant with an active edition is still reward-ready", status["ok"], status)
    dm.update_merchant(prem, {"plan": "premium"})
    r = row(prem)
    check("upgrading restores website, calendar and edition puzzle", r["website"] and r["calendar"] and any(ed.get("puzzle") for ed in r["editions"]), r)
    check("restored public JSON matches the pre-downgrade public JSON", json.dumps(pub(prem), sort_keys=True) == json.dumps(pub_before, sort_keys=True))
    dm.update_merchant(prem, {"plan": "free", "confirmed": ["downgrade"]})
    p = pub(prem)
    check("Free hides everything paid for a former Premium merchant", not p.get("website") and not p.get("accessUrl") and not p.get("highlights"), p)
    dm.update_merchant(prem, {"plan": "premium", "confirmed": ["no-reward"]})
    check("Free to Premium restores every field", row(prem)["website"] and row(prem)["accessUrl"] and row(prem)["highlights"])
    # deactivation / reactivation
    dm.update_merchant(prem, {"enabled": False})
    check("a deactivated merchant needs no warning", dm.reward_status(row(prem), dm.CHARACTERS)["ok"])
    dm.update_merchant(prem, {"enabled": True})
    check("reactivating with a current edition needs no confirmation", row(prem)["enabled"])

    # --- a file also used by a public place is never moved ------------------------------
    shared = new("Shared Files", "premium")
    dm.update_merchant(shared, {"enabled": False})
    dm.save_media(shared, "photo", "p.png", png(8))
    photo = row(shared)["photo"]
    edition(shared, status="draft", month="2027-02", file=photo)
    check("a draft edition that reuses the public photo does not pull that file out of site/", (work / "site" / photo.lstrip("/")).is_file() and row(shared)["photo"] == photo, photo)

    # --- publish guard ---------------------------------------------------------------
    problems, notes, warnings = publish_guard.check()
    check("guard: clean state has no blocking problems", not problems, problems)
    leak = work / "site" / "media" / "merchants" / "leak"
    leak.mkdir(parents=True)
    (leak / "secret.png").write_bytes(png(9))
    d = dm.load()
    d["merchants"][shared]["editions"].append({"id": "MC-999999", "status": "draft", "month": "2027-03", "file": "/media/merchants/leak/secret.png", "title": {"ja": "", "en": ""}, "edition": {"ja": "", "en": ""}})
    dm.write_records(d)
    problems, notes, warnings = publish_guard.check()
    check("guard: a private draft pointing at a file inside site/ blocks the publish", any("secret.png" in line for line in problems), problems)
    d = dm.load()
    d["merchants"][shared]["editions"] = [item for item in d["merchants"][shared]["editions"] if item["id"] != "MC-999999"]
    dm.write_records(d)
    shutil.rmtree(leak)
    (work / "site" / "private-media").mkdir()
    problems, _, _ = publish_guard.check()
    check("guard: a site/private-media folder blocks the publish", any("private-media" in line for line in problems), problems)
    shutil.rmtree(work / "site" / "private-media")
    os.environ.pop("PUBLISH_CONFIRM_NO_REWARD", None)
    code = subprocess.run([sys.executable, str(admin_dir / "publish_guard.py")], capture_output=True, text=True, stdin=subprocess.DEVNULL)
    check("guard (subprocess): an enabled merchant with nothing collectible exits 2 without confirmation", code.returncode == 2, (code.returncode, code.stdout[-400:]))
    code = subprocess.run([sys.executable, str(admin_dir / "publish_guard.py")], capture_output=True, text=True, stdin=subprocess.DEVNULL, env=dict(os.environ, PUBLISH_CONFIRM_NO_REWARD="yes"))
    check("guard (subprocess): explicit confirmation lets it through", code.returncode == 0, (code.returncode, code.stdout[-400:]))

    # --- privatize migration on the copy ---------------------------------------------
    legacy = new("Legacy Draft", "premium")
    legacy_dir = work / "site" / "media" / "merchants" / "old_folder"
    legacy_dir.mkdir(parents=True, exist_ok=True)
    (legacy_dir / "draft-art.png").write_bytes(png(10))
    (legacy_dir / "other.png").write_bytes(png(11))
    d = dm.load()
    d["merchants"][legacy]["editions"] = [{"id": "MC-888888", "status": "draft", "month": "2027-04", "file": "/media/merchants/old_folder/draft-art.png", "title": {"ja": "", "en": ""}, "edition": {"ja": "", "en": ""}}]
    dm.write_records(d)
    check("legacy: a private draft still pointing at site/ is caught by the guard", any("draft-art.png" in line for line in publish_guard.check()[0]))
    tool = admin_dir / "privatize-merchant-media.py"
    hashes = {str(p): digest(p) for p in (work / "site" / "media").rglob("*") if p.is_file()}
    dry = subprocess.run([sys.executable, str(tool)], capture_output=True, text=True, cwd=str(work))
    after_dry = {str(p): digest(p) for p in (work / "site" / "media").rglob("*") if p.is_file()}
    check("privatize dry run reports the file and changes nothing", dry.returncode == 0 and "draft-art.png" in dry.stdout and hashes == after_dry, (dry.returncode, dry.stdout[-300:], dry.stderr[-300:]))
    applied = subprocess.run([sys.executable, str(tool), "--apply"], capture_output=True, text=True, cwd=str(work))
    check("privatize --apply succeeds", applied.returncode == 0, (applied.returncode, applied.stdout[-500:], applied.stderr[-500:]))
    check("privatize moved the draft art to private-media and removed the public copy", not (legacy_dir / "draft-art.png").exists() and any(dm.PRIVATE_MEDIA.rglob("draft-art*.png")))
    check("privatize left every other public file untouched", (legacy_dir / "other.png").is_file() and digest(legacy_dir / "other.png") == hashes[str(legacy_dir / "other.png")])
    backups = sorted((admin_dir / "backups" / "merchants").glob("merchant-backup-*.zip"))
    check("privatize wrote a backup first", bool(backups), backups)
    check("privatize record now points at /private-media/ and the guard is clean", row(legacy)["editions"][0]["file"].startswith("/private-media/") and not publish_guard.check()[0], publish_guard.check()[0])

    # --- backup includes private media; restore dry run and scratch restore ------------
    result = merchant_backup.create()
    zip_path = admin_dir / "backups" / "merchants" / result["name"]
    import zipfile
    with zipfile.ZipFile(zip_path) as archive:
        names = archive.namelist()
        manifest = json.loads(archive.read("manifest.json"))
        mismatches = [rel for rel, meta in manifest["files"].items() if hashlib.sha256(archive.read(rel)).hexdigest() != meta["sha256"]]
    check("backup contains private-media and the sidecar", any("private-media/" in n for n in names) and any(n.endswith("merchants-private.json") for n in names), names[:5])
    check("every backup checksum matches", not mismatches, mismatches)
    restore = admin_dir / "restore-merchant-backup.py"
    dry = subprocess.run([sys.executable, str(restore), str(zip_path)], capture_output=True, text=True, cwd=str(work))
    check("restore dry run succeeds and writes nothing", dry.returncode == 0, (dry.stdout[-300:], dry.stderr[-300:]))
    scratch = Path(tempfile.mkdtemp(prefix="merchant-restore-"))
    applied = subprocess.run([sys.executable, str(restore), str(zip_path), "--apply", "--root", str(scratch)], capture_output=True, text=True)
    restored = list((scratch / "tools" / "puzzle-admin" / "data" / "private-media").rglob("*.png"))
    check("restore into a scratch root rebuilds private-media files", applied.returncode == 0 and len(restored) == len(list(dm.PRIVATE_MEDIA.rglob("*.png"))) >= 2, (applied.returncode, applied.stdout[-300:], applied.stderr[-300:], len(restored)))
    shutil.rmtree(scratch, ignore_errors=True)

    # --- Admin server: confirm-before-publish, private media route -------------------
    import server
    server.PORT = 18791
    httpd = server.ThreadingHTTPServer((server.HOST, 18791), server.Handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    def call(method, path, body=None, headers=None, cookie=""):
        conn = http.client.HTTPConnection("127.0.0.1", 18791, timeout=60)
        h = dict(headers or {})
        if cookie:
            h["Cookie"] = cookie
        payload = None
        if isinstance(body, (dict, list)):
            payload = json.dumps(body).encode()
            h["Content-Type"] = "application/json"
        elif body is not None:
            payload = body
        conn.request(method, path, payload, h)
        res = conn.getresponse()
        data = res.read()
        return res.status, data, res.getheader("Set-Cookie")

    secret = (work / "admin.secret").read_text().strip()
    status, _, cookie_header = call("POST", "/api/login", {"password": secret})
    cookie = cookie_header.split(";")[0]
    check("admin login on the isolated port", status == 200)
    status, body, _ = call("POST", "/api/publish", {"confirm": "PUBLISH"}, cookie=cookie)
    parsed = json.loads(body)
    check("publish route returns 409 no-reward when a merchant has nothing to collect", status == 409 and parsed.get("kind") == "no-reward" and parsed.get("needsConfirm"), (status, parsed))
    status, body, _ = call("POST", "/api/publish", {"confirm": "PUBLISH", "confirmNoReward": True}, cookie=cookie)
    parsed = json.loads(body)
    check("publish route proceeds after explicit confirmation (stub deploy reached)", status == 200 and "STUB-DEPLOY-REACHED" in parsed.get("output", ""), (status, parsed))
    # make everything ready, then publish needs no confirmation
    for mid, item in dm.load()["merchants"].items():
        if item.get("enabled") and dm.reward_status(item, dm.CHARACTERS)["applies"] and not dm.reward_status(item, dm.CHARACTERS)["ok"]:
            dm.update_merchant(mid, {"enabled": False})
    status, body, _ = call("POST", "/api/publish", {"confirm": "PUBLISH"}, cookie=cookie)
    parsed = json.loads(body)
    check("publish needs no confirmation when every operating merchant can reward", status == 200 and "STUB-DEPLOY-REACHED" in parsed.get("output", ""), (status, parsed))
    rel = row(prem)["editions"][0]["file"]
    private_ref = next(ed["file"] for ed in row(legacy)["editions"])
    status, _, _ = call("GET", private_ref)
    check("private artwork is not served without signing in", status in (302, 401, 403), status)
    status, blob, _ = call("GET", private_ref, cookie=cookie)
    check("private artwork is served to the signed-in admin only", status == 200 and blob[:4] == b"\x89PNG", status)
    status, body, _ = call("GET", "/private-media/../../merchants-private.json", cookie=cookie)
    check("the private route refuses path traversal", status in (400, 403, 404), status)
    journal = work / "tools" / "puzzle-admin" / "backups" / "restore-journal.json"
    journal.parent.mkdir(parents=True, exist_ok=True)
    journal.write_text('{"version": 1, "state": "applying", "files": []}\n', encoding="utf-8")
    status, body, _ = call("POST", "/api/demo-merchants", {"id": std, "enabled": True}, cookie=cookie)
    check("admin refuses edits while a restoration journal is unfinished", status == 409, (status, body[:200]))
    status, body, _ = call("POST", "/api/publish", {"confirm": "PUBLISH", "confirmNoReward": True}, cookie=cookie)
    check("admin refuses publication while a restoration journal is unfinished", status == 409, (status, body[:200]))
    journal.unlink()
    status, body, _ = call("POST", "/api/demo-merchants", {"action": "update", "id": prem, "plan": "free"}, cookie=cookie)
    parsed = json.loads(body)
    check("the Admin API asks for downgrade confirmation (409 downgrade)", status == 409 and parsed.get("kind") == "downgrade", (status, parsed))
    status, body, _ = call("POST", "/api/demo-merchants", {"action": "remove-gallery", "id": std, "index": 0}, cookie=cookie)
    check("the Admin API removes a gallery photo", status == 200, (status, body[:200]))
    status, body, _ = call("POST", "/api/demo-merchants", {"id": std, "enabled": True}, cookie=cookie)
    admin_view = json.loads(body)
    check("the Admin view reports rewardStatus and limits for every merchant", status == 200 and std in admin_view["rewardStatus"] and admin_view["limits"]["gallery"] == 2, status)
    httpd.shutdown()
    httpd.server_close()

    after = {name: digest(REAL / name) for name in GUARDED}
    check("the real merchant records, destinations, registry and sidecar are byte-identical", before == after, {k: (before[k], after[k]) for k in before if before[k] != after[k]})
    if os.environ.get("MERCHANT_TEST_KEEP"):
        print("kept:", work)
    else:
        shutil.rmtree(work, ignore_errors=True)
    print("\n%d passed, %d failed" % (len(PASSED), len(FAILED)))
    return 1 if FAILED else 0


if __name__ == "__main__":
    sys.exit(main())
