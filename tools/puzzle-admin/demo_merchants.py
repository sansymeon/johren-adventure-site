"""Fictional merchant reward demos. Not discovery-map places.

QR codes are new registry rows. Existing assigned destinations are left as they are.
"""

import copy
import datetime
import io
import json
import os
import re
import secrets
import shutil
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / "site"
STORE = SITE / "data" / "merchants" / "merchants.json"
PRIVATE = ROOT / "tools" / "puzzle-admin" / "data" / "merchants-private.json"
BACKUPS = ROOT / "tools" / "puzzle-admin" / "backups" / "merchants"
PRIVATE_MEDIA = ROOT / "tools" / "puzzle-admin" / "data" / "private-media"
CLOCK = None
LEGACY = SITE / "data" / "merchants" / "demo.json"
PUBLIC_QR = SITE / "data" / "qr" / "destinations.json"
POSTCARD = ROOT / "tools" / "postcard-studio"
if str(POSTCARD) not in sys.path:
    sys.path.insert(0, str(POSTCARD))
if str(POSTCARD / "vendor") not in sys.path:
    sys.path.insert(0, str(POSTCARD / "vendor"))

import store  # noqa: E402

CHARACTERS = [
    {"id": "turbo", "file": "/media/turbo/poses/turbo_confident_transparent.webp", "ja": "ターボ", "en": "Turbo"},
    {"id": "seagull", "file": "/media/heroes/transparent/captain_seagull_flying.webp", "ja": "キャプテン・シーガル", "en": "Captain Seagull"},
    {"id": "nibbles", "file": "/media/heroes/transparent/nibbles_dragon.webp", "ja": "ニブルズ", "en": "Nibbles"},
    {"id": "lola", "file": "/media/heroes/transparent/madame_lola_flamingo_moviestar.webp", "ja": "ローラ", "en": "Lola"},
    {"id": "hooves", "file": "/media/heroes/transparent/sargeant_hooves_royalguard.webp", "ja": "フーズ軍曹", "en": "Sergeant Hooves"},
    {"id": "henrietta", "file": "/media/heroes/transparent/dame_henrietta_cluckington_chicken.webp", "ja": "アンリエッタ", "en": "Henrietta"},
    {"id": "bubbles", "file": "/media/heroes/transparent/bubbles_babydragon.webp", "ja": "バブルス", "en": "Bubbles"},
    {"id": "humphrey", "file": "/media/heroes/transparent/sir_humphrey_proboscis.webp", "ja": "ハンフリー", "en": "Humphrey"},
]
PUZZLES = [
    "/media/puzzles/5_piece_christmas_916.jpg",
    "/media/puzzles/5_piece_winter_villaga_carolers.jpg",
]
PHOTO = "/shops/demo/bistro-turbo-cafe.jpg"
QR_BORDER = 4
QR_DPI = 300
QR_SCALE = 16
PLANS = ("free", "standard", "premium")


PRODUCTION = "https://johrenadventure.com"
TIERS = {
    "free": {"ja": "無料掲載", "en": "Free", "price": "¥0"},
    "standard": {"ja": "ライト", "en": "Light", "price": "¥2,980/月"},
    "premium": {"ja": "シグネチャー", "en": "Signature", "price": "¥4,980/月"},
}


class NeedsConfirm(ValueError):
    def __init__(self, message, kind):
        super().__init__(message)
        self.kind = kind


def empty_store():
    return {"version": 1, "next": 1, "characters": CHARACTERS, "puzzles": PUZZLES, "merchants": {}}


def issue_id(data):
    number = int(data.get("next") or 1)
    data["next"] = number + 1
    return "TS-%06d" % number


def issue_reward(data):
    number = int(data.get("nextReward") or 1)
    data["nextReward"] = number + 1
    return "MR-%06d" % number


def merchant(mid, plan, ja, en, character="", puzzle="", alias="", demo=False):
    return {
        "id": mid,
        "alias": alias,
        "demo": demo,
        "plan": plan,
        "name": {"ja": ja, "en": en},
        "welcome": {
            "ja": "いらっしゃいませ。今日のご来店の記念に、店のステッカーをお受け取りください。",
            "en": "Welcome in. Please take a sticker as a memento of your visit today.",
        },
        "about": {
            "ja": "糸島の海岸沿いにある、小さなビストロです。昼はテラス、夜は静かな席で過ごせます。",
            "en": "A small bistro along the Itoshima coast. A terrace at lunch, and a quiet table in the evening.",
        },
        "address": {"ja": "福岡県糸島市", "en": "Itoshima, Fukuoka"},
        "hours": {"ja": "11:30–15:00、18:00–21:00（火曜定休）", "en": "11:30–15:00 and 18:00–21:00. Closed Tuesday."},
        "photo": PHOTO,
        "character": character,
        "sticker": "",
        "rewardId": "",
        "placeId": "",
        "qrRoles": {},
        "puzzle": puzzle,
        "gallery": [],
        "highlights": [],
        "accessUrl": "",
        "calendar": "/shops/demo/bistro-turbo-january.jpg" if plan == "premium" else "",
        "website": "https://example.com" if plan == "premium" else "",
        "qrs": [],
        "enabled": True,
    }


def blank_merchant(mid):
    empty = {"ja": "", "en": ""}
    return {
        "id": mid,
        "alias": "",
        "demo": False,
        "plan": "free",
        "name": dict(empty),
        "welcome": dict(empty),
        "about": dict(empty),
        "address": dict(empty),
        "hours": dict(empty),
        "photo": "",
        "character": "",
        "sticker": "",
        "rewardId": "",
        "placeId": "",
        "qrRoles": {},
        "puzzle": "",
        "gallery": [],
        "highlights": [],
        "accessUrl": "",
        "calendar": "",
        "website": "",
        "qrs": [],
        "enabled": False,
    }


def prepare(data, assign_missing_rewards=False):
    """Fill in-memory defaults. This does not write files."""
    data.setdefault("characters", CHARACTERS)
    data.setdefault("puzzles", PUZZLES)
    data.setdefault("merchants", {})
    data.setdefault("next", 1)
    data.setdefault("nextReward", 1)
    for row in data["merchants"].values():
        row.setdefault("enabled", True)
        row.setdefault("sticker", "")
        row.setdefault("placeId", "")
        row.setdefault("qrRoles", {})
        row.setdefault("rewardId", "")
        row.setdefault("editions", [])
        row.setdefault("rewardMode", "single")
        row.setdefault("drawsPerPeriod", 1)
        row.setdefault("pool", [])
        row.setdefault("gallery", [])
        row.setdefault("highlights", [])
        row.setdefault("accessUrl", "")
        if assign_missing_rewards and not row.get("demo") and not row.get("rewardId"):
            row["rewardId"] = issue_reward(data)
        apply_tier(row)
    return data


def load():
    """Read merchant records for a later explicit save. Opening Admin must not call this and then write."""
    if STORE.exists():
        data = json.loads(STORE.read_text(encoding="utf-8"))
        data.setdefault("merchants", {})
        merge_private(data)
    elif LEGACY.exists():
        data = migrate_legacy(json.loads(LEGACY.read_text(encoding="utf-8")))
    else:
        data = empty_store()
    return prepare(data, assign_missing_rewards=True)


def migrate_legacy(old):
    data = empty_store()
    order = [("bistro-a", "demo-a"), ("bistro-b", "demo-b"), ("bistro-c", "demo-c")]
    for old_id, alias in order:
        source = (old.get("merchants") or {}).get(old_id)
        if not source:
            continue
        mid = issue_id(data)
        source["id"] = mid
        source["alias"] = alias
        source["demo"] = True
        source["legacyId"] = old_id
        source["qrs"] = [source.pop("qr")] if source.get("qr") else []
        data["merchants"][mid] = source
    return data


def seed_demos(data):
    specs = [
        ("demo-a", "free", "ビストロ・ターボA", "Bistro Turbo A", "", ""),
        ("demo-b", "standard", "ビストロ・ターボB", "Bistro Turbo B", "lola", ""),
        ("demo-c", "premium", "ビストロ・ターボC", "Bistro Turbo C", "turbo", PUZZLES[0]),
    ]
    for alias, plan, ja, en, character, puzzle in specs:
        mid = issue_id(data)
        data["merchants"][mid] = merchant(mid, plan, ja, en, character, puzzle, alias, True)


def read_private():
    if not PRIVATE.exists():
        return {}
    try:
        value = json.loads(PRIVATE.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        raise RuntimeError("tools/puzzle-admin/data/merchants-private.json cannot be read (%s). Restore it from a merchant backup before saving anything." % error)
    return value.get("merchants") if isinstance(value.get("merchants"), dict) else {}


def merge_private(data):
    """Bring the local-only assets back next to the public record. Public fields win."""
    for mid, extra in read_private().items():
        row = data["merchants"].get(mid)
        if not row or not isinstance(extra, dict):
            continue
        if extra.get("retained") and not row.get("retained"):
            row["retained"] = extra["retained"]
        editions = row.setdefault("editions", [])
        known = {item.get("id") for item in editions}
        extras = [item for item in extra.get("editions") or [] if item.get("id") not in known]
        if extras:
            editions.extend(extras)
            editions.sort(key=lambda item: item.get("id") or "")


def split_private(data):
    """Public file: nothing a player has not been given yet.

    Retained Premium assets and draft editions are kept in a local-only file that is
    not inside site/, not committed and not deployed. Admin merges it back on load.
    """
    public = copy.deepcopy(data)
    private = {}
    for mid, row in public["merchants"].items():
        extra = {}
        if row.get("retained"):
            extra["retained"] = row.pop("retained")
        drafts = [item for item in row.get("editions") or [] if item.get("status") == "draft"]
        if drafts:
            extra["editions"] = drafts
            row["editions"] = [item for item in row["editions"] if item.get("status") != "draft"]
        if extra:
            private[mid] = extra
    return public, private


def write_atomic(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(path.name + ".part")
    part.write_text(text, encoding="utf-8")
    os.replace(part, path)


MEDIA_REF = re.compile(r"^/media/merchants/([A-Za-z0-9][A-Za-z0-9_-]*)/([A-Za-z0-9][A-Za-z0-9._-]*)$")
PRIVATE_REF = re.compile(r"^/private-media/([A-Za-z0-9][A-Za-z0-9_-]*)/([A-Za-z0-9][A-Za-z0-9._-]*)$")


def released(edition, day):
    """Players can already hold this edition: it is not a draft and its first day has come."""
    start = edition_start(edition)
    return edition.get("status") != "draft" and bool(start) and start <= day


def media_places(row, day):
    """Every artwork reference on a merchant as (container, key, private).

    private is True where the file must not be deployed: draft editions, retained
    (tier-hidden) assets, and the retained assets of an edition nobody can hold yet.
    Retained assets of a released edition stay public so a player's saved puzzle
    picture can still be shown.
    """
    places = []
    for key in ("photo", "sticker", "calendar"):
        if row.get(key):
            places.append((row, key, False))
    for index in range(len(row.get("gallery") or [])):
        places.append((row["gallery"], index, False))
    for edition in row.get("editions") or []:
        private = edition.get("status") == "draft"
        for key in EDITION_ASSET_KEYS:
            if edition.get(key):
                places.append((edition, key, private))
    kept = row.get("retained") if isinstance(row.get("retained"), dict) else {}
    for index in range(len(kept.get("gallery") or [])):
        places.append((kept["gallery"], index, True))
    if kept.get("calendar"):
        places.append((kept, "calendar", True))
    for index in range(len(kept.get("removedGallery") or [])):
        places.append((kept["removedGallery"], index, True))
    by_id = {item.get("id"): item for item in row.get("editions") or []}
    for eid, saved in (kept.get("editions") or {}).items():
        edition = by_id.get(eid)
        private = edition is None or not released(edition, day)
        for key in EDITION_PREMIUM_FIELDS:
            if saved.get(key):
                places.append((saved, key, private))
    return places


def enforce_media(data, any_folder=False, dry_run=False):
    """Keep private artwork out of site/ and public artwork inside it.

    Files are copied first and the old copy is returned for deletion after the records
    are saved, so a crash never leaves a record pointing at a missing file. Only files in
    the merchant's own media folder move unless any_folder is set (the one-time migration).
    A file that any public place also uses is never moved. Returns (deletions, report).
    """
    day = today()
    public_refs = set()
    work = []
    for row in data["merchants"].values():
        for container, key, private in media_places(row, day):
            ref = container[key]
            if not isinstance(ref, str):
                continue
            if private:
                work.append((row, container, key, ref))
            else:
                public_refs.add(ref)
    deletions = []
    report = []
    for row, container, key, ref in work:
        match = MEDIA_REF.match(ref)
        if not match or ref in public_refs:
            continue
        folder, name = match.groups()
        if not any_folder and folder != row["id"].lower():
            continue
        source = SITE / "media" / "merchants" / folder / name
        if not source.is_file():
            continue
        target = PRIVATE_MEDIA / folder / name
        if not dry_run:
            target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists() and target.read_bytes() != source.read_bytes():
            target = target.with_name(target.stem + "-" + secrets.token_hex(3) + target.suffix)
        if not target.exists() and not dry_run:
            shutil.copy2(source, target)
        container[key] = "/private-media/" + folder + "/" + target.name
        deletions.append(source)
        report.append((ref, container[key]))
    for row in data["merchants"].values():
        for container, key, private in media_places(row, day):
            ref = container[key]
            match = PRIVATE_REF.match(ref) if isinstance(ref, str) else None
            if private or not match:
                continue
            folder, name = match.groups()
            source = PRIVATE_MEDIA / folder / name
            if not source.is_file():
                continue
            target = SITE / "media" / "merchants" / folder / name
            if not dry_run:
                target.parent.mkdir(parents=True, exist_ok=True)
            if target.exists() and target.read_bytes() != source.read_bytes():
                target = target.with_name(target.stem + "-" + secrets.token_hex(3) + target.suffix)
            if not target.exists() and not dry_run:
                shutil.copy2(source, target)
            container[key] = "/media/merchants/" + folder + "/" + target.name
            deletions.append(source)
            report.append((ref, container[key]))
    return deletions, report


def save(data):
    """Write merchant records after an explicit edit. Not used when a screen is only opened."""
    ensure_codes(data)
    deletions, _ = enforce_media(data)
    write_records(data)
    for path in deletions:
        try:
            path.unlink()
        except OSError:
            pass


def write_records(data):
    public, private = split_private(data)
    if private or PRIVATE.exists():
        write_atomic(PRIVATE, json.dumps({"version": 1, "merchants": private}, ensure_ascii=False, indent=2) + "\n")
    write_atomic(STORE, json.dumps(public, ensure_ascii=False, indent=2) + "\n")


def split_pending():
    """True when the public file still holds retained or draft data that should move out."""
    if not STORE.exists():
        return False
    try:
        data = json.loads(STORE.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return False
    for row in (data.get("merchants") or {}).values():
        if row.get("retained") or any(item.get("status") == "draft" for item in row.get("editions") or []):
            return True
    return False


def backup_before_split():
    """A one-time copy of the public file made before retained and draft data moves out of it."""
    BACKUPS.mkdir(parents=True, exist_ok=True)
    target = BACKUPS / ("pre-private-split-" + time.strftime("%Y%m%d-%H%M%S") + ".json")
    target.write_bytes(STORE.read_bytes())
    return target


def public_path(row):
    slug = row.get("alias") if row.get("demo") and row.get("alias") else row["id"]
    return "/shops/%s/" % str(slug)


def published_path(code):
    entry = store.public_entries().get(code) or {}
    path = str(entry.get("path") or "").strip()
    return path if path else ""


def same_destination(left, right):
    return path_key(left) == path_key(right)


def preserved_destination(code, current, wanted):
    """Keep an existing or published destination when only capitalization differs."""
    current_path = str((current or {}).get("destination") or "").strip()
    published = published_path(code)
    if published and wanted and same_destination(published, wanted):
        return published
    if current_path and wanted and same_destination(current_path, wanted):
        return current_path
    return wanted


PAGE = """<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/media/icons/apple-touch-icon.png" sizes="180x180">
<meta name="theme-color" content="#0e7884">
<title>Shop</title>
<link rel="stylesheet" href="/shops/reward/shop.css">
</head>
<body>
<main id="shop"></main>
<script src="/js/merchant-editions.js"></script>
<script src="/js/merchant-rewards.js"></script>
<script src="/shops/reward/shop.js"></script>
<script src="/js/nav.js"></script>
</body>
</html>
"""


def write_pages(row):
    slugs = [row["id"]]
    if row.get("demo") and row.get("alias"):
        slugs.append(row["alias"])
    for slug in slugs:
        for lang, folder in (("ja", SITE / "shops" / slug), ("en", SITE / "en" / "shops" / slug)):
            folder.mkdir(parents=True, exist_ok=True)
            (folder / "index.html").write_text(PAGE.format(lang=lang), encoding="utf-8")


def set_code(code, fields, internal=True):
    updated, error = store.update_code(code, fields, internal=internal)
    if error:
        raise ValueError(error)
    return updated


def quiet_code(code, fields):
    store.update_code(code, fields, internal=True)


def code_label(row):
    name = row["name"].get("en") or row["name"].get("ja") or row["id"]
    return name + (" (demo)" if row.get("demo") else "")


def path_key(value):
    return str(value or "").strip().split("?", 1)[0].rstrip("/").lower()


def sync_links(data):
    """Make the registry the single record of which merchant owns which code.

    A merchant's qrs list is rebuilt from registry rows that carry its merchantId.
    Codes listed on a merchant before the link existed, and codes someone assigned by
    hand to a merchant page, are adopted once. A code never belongs to two merchants.
    """
    store.import_public_codes()
    merchants = data["merchants"]
    registry = {item["id"]: item for item in store.load_registry()["codes"]}
    owners = {code: item.get("merchantId") for code, item in registry.items() if item.get("merchantId")}
    for mid, row in merchants.items():
        row.setdefault("qrs", [])
        row.setdefault("qrRoles", {})
        for code in list(row["qrs"]):
            if code not in registry:
                continue
            if owners.get(code) and owners[code] != mid:
                continue
            if not owners.get(code):
                owners[code] = mid
                quiet_code(code, {"merchantId": mid})
    pages = {path_key(public_path(row)): mid for mid, row in merchants.items()}
    for mid, row in merchants.items():
        alias = row.get("alias")
        if alias:
            pages[path_key("/shops/%s/" % alias)] = mid
        pages[path_key("/shops/%s/" % row["id"])] = mid
    for code, item in registry.items():
        if owners.get(code) or item.get("status") != "assigned":
            continue
        mid = pages.get(path_key(item.get("destination")))
        if mid:
            owners[code] = mid
            quiet_code(code, {"merchantId": mid, "purpose": item.get("purpose") or "reward"})
            registry[code] = store.find_code(code)
    for mid, row in merchants.items():
        linked = [code for code in sorted(registry) if owners.get(code) == mid]
        keep = [code for code in row["qrs"] if code in linked or code not in registry]
        row["qrs"] = keep + [code for code in linked if code not in keep]
        roles = {}
        for code in row["qrs"]:
            item = registry.get(code) or {}
            roles[code] = item.get("purpose") or row["qrRoles"].get(code) or "reward"
        row["qrRoles"] = roles


def ensure_codes(data):
    sync_links(data)
    registry = {item["id"]: item for item in store.load_registry()["codes"]}
    for row in data["merchants"].values():
        label = code_label(row)
        for code in list(row["qrs"]):
            current = registry.get(code)
            if not current:
                continue
            role = row["qrRoles"].get(code) or "reward"
            if role == "recruitment":
                status = "inactive" if not row.get("enabled", True) else "distributed"
                destination = "/shops/"
            else:
                status = "assigned" if row.get("enabled", True) else "inactive"
                destination = public_path(row)
            destination = preserved_destination(code, current, destination)
            wanted = {"status": status, "merchant": label, "destination": destination, "purpose": role, "merchantId": row["id"]}
            if any(current.get(key) != value for key, value in wanted.items()):
                quiet_code(code, wanted)
    store.write_public_registry(sync=False)


TIER_RANK = {"free": 0, "standard": 1, "premium": 2}
FIELD_TIERS = {
    "gallery": "standard",
    "highlights": "standard",
    "accessUrl": "standard",
    "website": "premium",
    "calendar": "premium",
    "puzzle": "premium",
}
PREMIUM_FIELDS = tuple(key for key, tier in FIELD_TIERS.items() if tier == "premium")
STANDARD_FIELDS = tuple(key for key, tier in FIELD_TIERS.items() if tier == "standard")
EDITION_PREMIUM_FIELDS = ("calendar", "puzzle", "musicVideo", "musicVideoEn", "musicCover")
MAX_GALLERY = 2
MAX_HIGHLIGHTS = 4
EDITION_ASSET_KEYS = ("file", "wallpaper", "calendar", "puzzle", "music")


def rank(plan):
    return TIER_RANK.get(plan, 0)


def apply_tier(row):
    """Paid benefits show only on a merchant whose tier includes them. Assets are kept, not deleted.

    Below the tier a field needs, its value moves into row["retained"] and the public
    field is emptied. Moving back up puts it back. Edition calendars and puzzle pictures
    follow the Premium rule.
    """
    kept = row.get("retained") if isinstance(row.get("retained"), dict) else {}
    kept_editions = kept.get("editions") if isinstance(kept.get("editions"), dict) else {}
    level = rank(row.get("plan"))
    for key, tier in FIELD_TIERS.items():
        allowed = level >= rank(tier)
        if allowed:
            if not row.get(key) and kept.get(key):
                row[key] = kept[key]
            kept.pop(key, None)
        elif row.get(key):
            kept[key] = row[key]
            row[key] = [] if key in ("gallery", "highlights") else ""
        elif key in ("gallery", "highlights"):
            row[key] = []
        else:
            row.setdefault(key, "")
    premium = level >= rank("premium")
    for edition in row.get("editions") or []:
        eid = edition.get("id")
        saved = kept_editions.get(eid) if isinstance(kept_editions.get(eid), dict) else {}
        for key in EDITION_PREMIUM_FIELDS:
            if premium:
                if not edition.get(key) and saved.get(key):
                    edition[key] = saved[key]
                saved.pop(key, None)
            elif edition.get(key):
                saved[key] = edition[key]
                edition[key] = ""
        label = edition.get("musicLabel") if isinstance(edition.get("musicLabel"), dict) else {}
        if premium:
            if not (label.get("ja") or label.get("en")) and saved.get("musicLabel"):
                edition["musicLabel"] = saved["musicLabel"]
            saved.pop("musicLabel", None)
        elif label.get("ja") or label.get("en"):
            saved["musicLabel"] = label
            edition["musicLabel"] = {"ja": "", "en": ""}
        if saved:
            kept_editions[eid] = saved
        else:
            kept_editions.pop(eid, None)
    if kept_editions:
        kept["editions"] = kept_editions
    else:
        kept.pop("editions", None)
    if kept:
        row["retained"] = kept
    else:
        row.pop("retained", None)


def paid_assets(row, plan):
    """Names of the fields that hold something the given tier would hide."""
    level = rank(plan)
    names = [key for key, tier in FIELD_TIERS.items() if rank(tier) > level and row.get(key)]
    if level < rank("premium"):
        for edition in row.get("editions") or []:
            for key in EDITION_PREMIUM_FIELDS:
                if edition.get(key):
                    label = "edition %s %s" % (edition.get("id"), key)
                    if label not in names:
                        names.append(label)
            music_label = edition.get("musicLabel") if isinstance(edition.get("musicLabel"), dict) else {}
            if music_label.get("ja") or music_label.get("en"):
                label = "edition %s musicLabel" % edition.get("id")
                if label not in names:
                    names.append(label)
    return names


def has_premium_assets(row):
    return bool(paid_assets(row, "standard"))


def confirmed(fields, kind):
    given = fields.get("confirmed")
    return isinstance(given, list) and kind in given


def today():
    if CLOCK:
        return CLOCK()
    return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).strftime("%Y-%m-%d")


def https_url(value, label):
    value = str(value or "").strip()
    if value and not re.fullmatch(r"https://[^\s<>\"']{3,500}", value):
        raise ValueError("%s must start with https:// and contain no spaces" % label)
    return value


def clean_highlights(value):
    items = []
    for item in value if isinstance(value, list) else []:
        if not isinstance(item, dict):
            continue
        ja = str(item.get("ja") or "").strip()[:60]
        en = str(item.get("en") or "").strip()[:60]
        if ja or en:
            items.append({"ja": ja, "en": en})
    return items[:MAX_HIGHLIGHTS]


def edition_start(edition):
    return edition.get("start") or ((edition.get("month") + "-01") if edition.get("month") else "")


def edition_live(edition, day):
    if edition.get("status") not in ("active", "scheduled"):
        return False
    start = edition_start(edition)
    end = edition.get("end") or ""
    if start and day < start:
        return False
    if end and day > end:
        return False
    return True


def has_art(edition):
    return bool(edition.get("file") or edition.get("character"))


def reward_status(row, characters=None, day=None):
    """What a customer who scans this merchant's QR can collect today (Japan time).

    ok is False for an enabled Standard or Premium merchant whose scan awards no character,
    or a Premium merchant with no sponsored puzzle picture on its current edition.
    """
    day = day or today()
    plan = row.get("plan")
    out = {"ok": True, "applies": False, "day": day, "availableFrom": "", "messages": []}
    if row.get("demo") or plan not in ("standard", "premium") or not row.get("enabled", True):
        return out
    out["applies"] = True
    editions = [item for item in row.get("editions") or [] if item.get("status") != "draft"]
    live = [item for item in editions if edition_live(item, day) and has_art(item)]
    ids = {item.get("id") for item in characters or []}
    if plan == "premium":
        reward = bool(live)
    elif editions:
        reward = bool(live)
    elif any(item in ids for item in row.get("pool") or []):
        reward = True
    else:
        reward = bool(row.get("rewardId") and row.get("sticker"))
    coming = sorted(edition_start(item) for item in editions if item.get("status") in ("active", "scheduled") and has_art(item) and edition_start(item) > day)
    if coming:
        out["availableFrom"] = coming[0]
    label = TIERS[plan]["en"]
    if not reward:
        message = "A customer who scans today receives nothing: this %s merchant has no active edition with artwork." % label
        if out["availableFrom"]:
            message += " Rewards become available on %s (Japan time). Until then the QR page shows the shop but awards nothing." % out["availableFrom"]
        elif plan == "standard":
            message += " Add an edition or choose a character pool."
        else:
            message += " Add an edition and set it to active or scheduled."
        out["messages"].append(message)
    if plan == "premium":
        picture = [item for item in live if item.get("puzzle")]
        if not picture:
            message = "No sponsored puzzle picture for the current edition, so no puzzle piece can be collected today."
            first = sorted(edition_start(item) for item in editions if item.get("puzzle") and edition_start(item) > day)
            if first:
                message += " A puzzle picture is set for an edition starting %s." % first[0]
            out["messages"].append(message)
    out["ok"] = not out["messages"]
    return out


def update_merchant(mid, fields):
    data = load()
    row = data["merchants"].get(mid)
    if not row:
        raise ValueError("Unknown merchant")
    plan = fields.get("plan") if fields.get("plan") in PLANS else row["plan"]
    was_enabled = bool(row.get("enabled", True))
    old_plan = row["plan"]
    if rank(plan) < rank(old_plan):
        hidden = paid_assets(row, plan)
        if hidden and not confirmed(fields, "downgrade"):
            raise NeedsConfirm(
                "Moving %s from %s to %s keeps these saved (%s) but turns those benefits off on its public page and in the public data. Choosing %s again restores them. Continue?" % (code_label(row), old_plan, plan, ", ".join(hidden), old_plan),
                "downgrade",
            )
    row["plan"] = plan
    apply_tier(row)
    name = fields.get("name") if isinstance(fields.get("name"), dict) else {}
    if name.get("ja"):
        row["name"]["ja"] = str(name["ja"])[:80]
    if name.get("en"):
        row["name"]["en"] = str(name["en"])[:80]
    photo = str(fields.get("photo") or row["photo"])
    if photo.startswith("/shops/demo/") or photo.startswith("/media/"):
        row["photo"] = photo
    for key in ("welcome", "about", "address", "hours"):
        incoming = fields.get(key) if isinstance(fields.get(key), dict) else {}
        row.setdefault(key, {"ja": "", "en": ""})
        if incoming.get("ja"):
            row[key]["ja"] = str(incoming["ja"])[:400]
        if incoming.get("en"):
            row[key]["en"] = str(incoming["en"])[:400]
    if rank(plan) >= rank("standard"):
        if "accessUrl" in fields:
            row["accessUrl"] = https_url(fields.get("accessUrl"), "The access / directions link")
        if "highlights" in fields:
            row["highlights"] = clean_highlights(fields.get("highlights"))
    if plan == "premium":
        if "website" in fields:
            row["website"] = https_url(fields.get("website"), "The website or social link")
        if "calendar" in fields:
            calendar = str(fields.get("calendar") or "").strip()
            if calendar and not calendar.startswith("/"):
                raise ValueError("The calendar picture must be a site path such as /media/merchants/TS-000005/calendar.webp")
            row["calendar"] = calendar
        if "puzzle" in fields:
            puzzle = str(fields.get("puzzle") or "")
            if puzzle and puzzle not in data["puzzles"] and puzzle != row.get("puzzle"):
                raise ValueError("Choose a puzzle picture from the list")
            row["puzzle"] = puzzle
    if "placeId" in fields:
        place_id = str(fields.get("placeId") or "").strip()
        if place_id and not re.fullmatch(r"[A-Za-z0-9_.:-]{1,80}", place_id):
            raise ValueError("Place id must be the stable map id")
        if not row.get("demo"):
            row["placeId"] = place_id
    character = str(fields.get("character") or "")
    ids = {item["id"] for item in data["characters"]}
    if character in ids:
        row["character"] = character
    elif "character" in fields:
        row["character"] = ""
    mode = str(fields.get("rewardMode") or row.get("rewardMode") or "single")
    row["rewardMode"] = "pool" if mode == "pool" else "single"
    try:
        draws = int(fields.get("drawsPerPeriod") if "drawsPerPeriod" in fields else row.get("drawsPerPeriod") or 1)
    except (TypeError, ValueError):
        draws = 1
    row["drawsPerPeriod"] = 1 if draws < 1 else min(draws, 10)
    pool = fields.get("pool")
    if isinstance(pool, list):
        row["pool"] = [item for item in pool if item in ids][:12]
    row["enabled"] = bool(fields["enabled"]) if "enabled" in fields else was_enabled
    if row["enabled"] and (not was_enabled or plan != old_plan) and not confirmed(fields, "no-reward"):
        status = reward_status(row, data["characters"])
        if not status["ok"]:
            raise NeedsConfirm(
                "%s would go live as an operating %s merchant, but:\n\n%s\n\nPublish it this way anyway?" % (code_label(row), TIERS[plan]["en"], "\n".join(status["messages"])),
                "no-reward",
            )
    ensure_codes(data)
    save(data)
    write_pages(row)
    return data


def create_merchant():
    data = load()
    mid = issue_id(data)
    row = blank_merchant(mid)
    row["rewardId"] = issue_reward(data)
    data["merchants"][mid] = row
    save(data)
    write_pages(row)
    return data


def code_state(row, role):
    if not row.get("enabled", True):
        return "inactive"
    return "distributed" if role == "recruitment" else "assigned"


def attach_code(data, row, code, role):
    row.setdefault("qrs", [])
    if code not in row["qrs"]:
        row["qrs"].append(code)
    row.setdefault("qrRoles", {})[code] = role
    destination = "/shops/" if role == "recruitment" else public_path(row)
    current = store.find_code(code) or {}
    destination = preserved_destination(code, current, destination)
    set_code(code, {
        "merchantId": row["id"],
        "status": code_state(row, role),
        "merchant": code_label(row),
        "destination": destination,
        "purpose": role,
    })


def detach_code(data, row, code):
    row["qrs"] = [item for item in row.get("qrs") or [] if item != code]
    (row.get("qrRoles") or {}).pop(code, None)


def add_qr(mid, purpose="reward"):
    if purpose not in ("reward", "recruitment"):
        raise ValueError("Unknown QR purpose")
    data = load()
    row = data["merchants"].get(mid)
    if not row:
        raise ValueError("Unknown merchant")
    created = store.new_code()
    code = created["id"]
    attach_code(data, row, code, purpose)
    set_code(code, {"note": ("Recruitment postcard " if purpose == "recruitment" else "Customer reward ") + row["id"]})
    ensure_codes(data)
    save(data)
    return data


def describe_owner(data, current):
    owner = current.get("merchantId")
    if owner and owner in data["merchants"]:
        return "%s (%s)" % (code_label(data["merchants"][owner]), owner)
    if owner:
        return owner
    return "no merchant"


def assign_code(mid, code, purpose="reward", fields=None):
    fields = fields or {}
    if purpose not in ("reward", "recruitment"):
        raise ValueError("Unknown QR purpose")
    data = load()
    row = data["merchants"].get(mid)
    if not row:
        raise ValueError("Unknown merchant")
    current = store.find_code(code or "")
    if current is None:
        raise ValueError("%s is not in the QR registry. Add it there first. Unknown codes are never created automatically." % (code or "That code"))
    if current.get("merchantId") == mid or code in (row.get("qrs") or []):
        raise ValueError("%s is already assigned to this merchant." % code)
    taken = current.get("merchantId") or current.get("status") != "unassigned"
    if taken and not confirmed(fields, "transfer"):
        if current.get("merchantId"):
            detail = "assigned to " + describe_owner(data, current)
        else:
            detail = "marked %s%s" % (current.get("status"), (" and opens " + current["destination"]) if current.get("destination") else "")
        raise NeedsConfirm(
            "%s is currently %s. Moving it to %s changes where the printed QR code leads. The printed code itself stays valid. Continue?" % (code, detail, code_label(row)),
            "transfer",
        )
    others = [item for item in row.get("qrs") or [] if (row.get("qrRoles") or {}).get(item, "reward") == "reward"]
    if purpose == "reward" and others and not confirmed(fields, "second-code"):
        raise NeedsConfirm(
            "%s already has the customer reward code %s. Add %s as a second reward code?" % (code_label(row), ", ".join(others), code),
            "second-code",
        )
    previous = current.get("merchantId")
    if previous and previous in data["merchants"]:
        detach_code(data, data["merchants"][previous], code)
    attach_code(data, row, code, purpose)
    set_code(code, {"note": "Assigned to " + row["id"] + (" (moved from " + previous + ")" if previous else "")})
    ensure_codes(data)
    save(data)
    return data


def remove_code(mid, code):
    data = load()
    row = data["merchants"].get(mid)
    if not row:
        raise ValueError("Unknown merchant")
    current = store.find_code(code or "")
    if code not in (row.get("qrs") or []) or current is None:
        raise ValueError("%s is not assigned to this merchant." % (code or "That code"))
    detach_code(data, row, code)
    set_code(code, {
        "merchantId": "",
        "status": "unassigned",
        "merchant": "",
        "destination": "",
        "purpose": "",
        "note": "Removed from " + row["id"] + ". Printed code is unchanged and can be assigned again.",
    })
    ensure_codes(data)
    save(data)
    return data


def candidate_codes(data):
    rows = []
    for item in store.load_registry()["codes"]:
        owner = item.get("merchantId") or ""
        rows.append({
            "id": item["id"],
            "status": item.get("status") or "unassigned",
            "merchantId": owner,
            "owner": describe_owner(data, item) if owner else "",
            "destination": item.get("destination") or "",
            "purpose": item.get("purpose") or "",
        })
    return rows


def public_entries():
    return store.public_entries()


SCENIC_TYPES = {"beach", "waterfall", "forest", "mountain", "viewpoint", "nature", "landmark"}
MAP_COLOURS = {"merchant": "gold", "station": "railway", "airport": "airport"}
WANTED_COLOUR = {"free": "blue", "standard": "gold", "premium": "gold"}


def map_colour(kind):
    """The colour the player map draws for a pin type, as discovery-map.js and categories.js decide it."""
    if kind in MAP_COLOURS:
        return MAP_COLOURS[kind]
    if kind in SCENIC_TYPES:
        return "blue"
    return "green"


def pin_checks(data):
    """Read-only comparison of each merchant's Turbo Spot pin with its tier. Nothing is changed."""
    wanted = [row for row in data["merchants"].values() if not row.get("demo") and row.get("placeId")]
    if not wanted:
        return {}
    try:
        import places
        found = {item["id"]: item for item in places.catalogue()}
    except Exception:
        return {}
    result = {}
    for row in wanted:
        place = found.get(row["placeId"])
        want = WANTED_COLOUR.get(row.get("plan"), "")
        if not place:
            result[row["id"]] = {"found": False, "wanted": want}
            continue
        colour = map_colour(place.get("type") or "")
        result[row["id"]] = {
            "found": True,
            "type": place.get("type") or "",
            "colour": colour,
            "wanted": want,
            "ok": colour == want,
            "disabled": bool(place.get("disabled")),
        }
    return result


def present(data):
    """The admin view: stored data plus what each code resolves to in production."""
    import copy
    view = copy.deepcopy(data)
    entries = public_entries()
    registry = {item["id"]: item for item in store.load_registry()["codes"]}
    info = {}
    for mid, row in view["merchants"].items():
        rows = []
        for code in row.get("qrs") or []:
            current = registry.get(code) or {}
            path = store.public_path_for(current) if current else ""
            resolved = path
            if path.startswith("/") and not path.startswith("//") and "card=" not in path:
                resolved = path + ("&" if "?" in path else "?") + "card=" + code
            live = entries.get(code)
            rows.append({
                "code": code,
                "role": (row.get("qrRoles") or {}).get(code) or "reward",
                "status": current.get("status") or "",
                "scanUrl": PRODUCTION + "/q/" + code,
                "destination": PRODUCTION + resolved if resolved.startswith("/") else resolved,
                "inRegistry": bool(current),
                "published": bool(live and live.get("path") == path and live.get("status") == current.get("status")),
            })
        info[mid] = rows
    view["codeInfo"] = info
    view["registryCodes"] = candidate_codes(view)
    view["reserved"] = sorted(store.RESERVED_IDS)
    view["tiers"] = TIERS
    view["pins"] = pin_checks(view)
    view["rewardStatus"] = {mid: reward_status(row, view["characters"]) for mid, row in view["merchants"].items()}
    view["limits"] = {"gallery": MAX_GALLERY, "highlights": MAX_HIGHLIGHTS}
    return view


def read_only():
    """Merchant records as saved, plus the private sidecar, without writing, migrating or moving files."""
    if STORE.exists():
        data = json.loads(STORE.read_text(encoding="utf-8"))
    else:
        data = empty_store()
    data.setdefault("merchants", {})
    merge_private(data)
    return prepare(data, assign_missing_rewards=False)


def operating_warnings():
    """Enabled Standard and Premium merchants that would be published with nothing to collect."""
    data = read_only()
    found = []
    for mid, row in sorted(data["merchants"].items()):
        status = reward_status(row, data["characters"])
        if status["applies"] and not status["ok"]:
            found.append({"id": mid, "name": row["name"].get("en") or row["name"].get("ja") or mid, "plan": row["plan"], "messages": status["messages"], "availableFrom": status["availableFrom"]})
    return found


def save_edition(mid, fields):
    data = load()
    row = data["merchants"].get(mid)
    if not row or row.get("demo"):
        raise ValueError("Editions belong to a real merchant")
    previous = copy.deepcopy(row)
    edition_id = str(fields.get("id") or "")
    editions = row.setdefault("editions", [])
    current = next((item for item in editions if item.get("id") == edition_id), None)
    if current is None:
        edition_id = issue_reward(data).replace("MR-", "MC-", 1)
        current = {"id": edition_id}
        editions.append(current)
    elif not re.fullmatch(r"MC-\d{6}", edition_id):
        raise ValueError("Collectible id must stay MC-######")
    title = fields.get("title") if isinstance(fields.get("title"), dict) else {}
    edition = fields.get("edition") if isinstance(fields.get("edition"), dict) else {}
    current["title"] = {"ja": str(title.get("ja") or current.get("title", {}).get("ja") or "")[:80], "en": str(title.get("en") or current.get("title", {}).get("en") or "")[:80]}
    current["edition"] = {"ja": str(edition.get("ja") or "")[:80], "en": str(edition.get("en") or "")[:80]}
    month = str(fields.get("month") or "")
    if not re.fullmatch(r"\d{4}-\d{2}", month):
        raise ValueError("Month must be YYYY-MM")
    current["month"] = month
    for key in ("start", "end"):
        value = str(fields.get(key) or "")
        if value and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
            raise ValueError("Dates must be YYYY-MM-DD")
        current[key] = value
    status = str(fields.get("status") or "draft")
    if status not in ("draft", "scheduled", "active", "archived"):
        raise ValueError("Unknown edition status")
    if status == "draft" and current.get("status") not in (None, "draft") and edition_start(current) <= today():
        raise ValueError("Players can already collect %s. Archive it instead of returning it to draft." % current["id"])
    current["status"] = status
    for key in EDITION_ASSET_KEYS:
        value = str(fields.get(key) or "")
        current[key] = value if value.startswith("/media/") or PRIVATE_REF.match(value) else ""
    character = str(fields.get("character") or "")
    ids = {item["id"] for item in data["characters"]}
    current["character"] = character if character in ids else ""
    if "musicVideo" in fields:
        current["musicVideo"] = https_url(fields.get("musicVideo"), "The music video link")
    if "musicVideoEn" in fields:
        current["musicVideoEn"] = https_url(fields.get("musicVideoEn"), "The English music video link")
    if "musicCover" in fields:
        cover = str(fields.get("musicCover") or "")
        current["musicCover"] = cover if cover.startswith("/media/") or PRIVATE_REF.match(cover) else ""
    if "musicLabel" in fields:
        incoming = fields.get("musicLabel") if isinstance(fields.get("musicLabel"), dict) else {}
        current["musicLabel"] = {
            "ja": str(incoming.get("ja") or "")[:80],
            "en": str(incoming.get("en") or "")[:80],
        }
    if row.get("enabled", True) and not confirmed(fields, "no-reward"):
        before = reward_status(previous, data["characters"], today())
        after = reward_status(row, data["characters"], today())
        if before["ok"] and not after["ok"]:
            raise NeedsConfirm(
                "After this change %s no longer awards everything it advertises:\n\n%s\n\nSave it this way anyway?" % (code_label(row), "\n".join(after["messages"])),
                "no-reward",
            )
    save(data)
    return data


def image_ext(blob):
    if blob[0:4] == b"RIFF" and blob[8:12] == b"WEBP":
        return ".webp"
    if blob.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if blob[:3] == b"\xff\xd8\xff":
        return ".jpg"
    return ""


def private_upload(row, kind, edition_id):
    """True when an upload must go straight to the folder that is never deployed."""
    day = today()
    if edition_id:
        edition = next((item for item in row.get("editions") or [] if item.get("id") == edition_id), None)
        if edition is None:
            return False
        if edition.get("status") == "draft":
            return True
        return kind in EDITION_PREMIUM_FIELDS and rank(row.get("plan")) < rank("premium") and not released(edition, day)
    return kind == "calendar" and rank(row.get("plan")) < rank("premium")


def save_media(mid, kind, name, blob, edition_id=""):
    data = load()
    row = data["merchants"].get(mid)
    if not row or row.get("demo"):
        raise ValueError("Upload artwork on a real merchant")
    kind = kind if kind in ("photo", "sticker", "file", "wallpaper", "calendar", "puzzle", "music", "gallery") else ""
    if not kind:
        raise ValueError("Unknown artwork kind")
    if kind == "gallery":
        if rank(row.get("plan")) < rank("standard"):
            raise ValueError("Extra photos are a Standard benefit. Choose Standard or Premium first.")
        if len(row.get("gallery") or []) >= MAX_GALLERY:
            raise ValueError("Standard shows up to three photos: the main photo and %d more. Remove one first." % MAX_GALLERY)
    if kind == "music":
        if not (blob[:3] == b"ID3" or blob[:2] == b"\xff\xfb" or blob[:4] == b"OggS"):
            raise ValueError("Music must be an MP3 or Ogg file")
        ext = ".ogg" if blob[:4] == b"OggS" else ".mp3"
    else:
        ext = image_ext(blob)
        if not ext:
            raise ValueError("Upload a PNG, WebP, or JPEG")
    slug = row["id"].lower()
    private = private_upload(row, kind, edition_id)
    folder = (PRIVATE_MEDIA if private else SITE / "media" / "merchants") / slug
    folder.mkdir(parents=True, exist_ok=True)
    if kind in ("photo", "sticker"):
        dest = folder / (kind + "-" + edition_id + ext if edition_id else kind + ext)
    else:
        label = kind + "-" + edition_id if edition_id else kind
        dest = folder / (label + "-" + secrets.token_hex(4) + ext)
    dest.write_bytes(blob)
    public = ("/private-media/" if private else "/media/merchants/") + slug + "/" + dest.name
    if kind == "photo":
        row["photo"] = public
    elif kind == "sticker":
        row["sticker"] = public
    elif kind == "gallery":
        row.setdefault("gallery", []).append(public)
    elif kind == "calendar" and not edition_id:
        if rank(row.get("plan")) >= rank("premium"):
            row["calendar"] = public
        else:
            row.setdefault("retained", {})["calendar"] = public
    else:
        edition = next((item for item in row.get("editions") or [] if item.get("id") == edition_id), None)
        if edition is None:
            raise ValueError("Choose an edition before uploading monthly artwork")
        edition[kind] = public
    save(data)
    return data


def remove_gallery(mid, index):
    """Take one extra photo off the page. The file moves to the folder that is never deployed."""
    data = load()
    row = data["merchants"].get(mid)
    if not row or row.get("demo"):
        raise ValueError("Unknown merchant")
    gallery = row.get("gallery") or []
    try:
        position = int(index)
        ref = gallery.pop(position)
    except (TypeError, ValueError, IndexError):
        raise ValueError("That photo is no longer on the page")
    row["gallery"] = gallery
    row.setdefault("retained", {}).setdefault("removedGallery", []).append(ref)
    save(data)
    return data


def save_sticker(mid, name, blob):
    data = load()
    row = data["merchants"].get(mid)
    if not row or row.get("demo"):
        raise ValueError("A fictional demo shop keeps the built-in characters")
    ext = ".webp" if blob[0:4] == b"RIFF" and blob[8:12] == b"WEBP" else ""
    if not ext and blob.startswith(b"\x89PNG\r\n\x1a\n"):
        ext = ".png"
    if not ext:
        raise ValueError("Upload a transparent PNG or WebP")
    folder = SITE / "media" / "merchants"
    folder.mkdir(parents=True, exist_ok=True)
    dest = folder / (row["id"].lower() + ext)
    for old in folder.glob(row["id"].lower() + ".*"):
        if old != dest:
            old.unlink()
    dest.write_bytes(blob)
    row["sticker"] = "/media/merchants/" + dest.name
    if not row.get("rewardId"):
        row["rewardId"] = issue_reward(data)
    save(data)
    return data


def qr_png(mid, code=""):
    import segno
    data = load()
    row = data["merchants"].get(mid)
    codes = (row or {}).get("qrs") or []
    chosen = code if code in codes else (codes[0] if codes else "")
    if not row or not chosen:
        raise ValueError("Unknown merchant")
    url = "https://johrenadventure.com/q/" + chosen
    buffer = io.BytesIO()
    segno.make(url, error="m").save(buffer, kind="png", scale=QR_SCALE, border=QR_BORDER, dpi=QR_DPI)
    return buffer.getvalue(), url


store.SYNC_HOOKS.append(load)
