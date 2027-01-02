"""Local postcard designs and the QR registry. Not deployed."""

import json
import os
import re
import threading
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_ROOT = HERE.parents[1]
DEFAULT_DATA = HERE / "data"
DEFAULT_PUBLIC = DEFAULT_ROOT / "site" / "data" / "qr" / "destinations.json"
GENUINE_DATA = DEFAULT_DATA.resolve()
GENUINE_PUBLIC = DEFAULT_PUBLIC.resolve()
GENUINE_REGISTRY = (DEFAULT_DATA / "registry.json").resolve()
GENUINE_DESIGNS = (DEFAULT_DATA / "designs").resolve()
GENUINE_MERCHANTS = (DEFAULT_ROOT / "site" / "data" / "merchants" / "merchants.json").resolve()

ROOT = DEFAULT_ROOT
DATA = DEFAULT_DATA
IMAGES = DATA / "images"
DESIGNS = DATA / "designs"
REGISTRY_PATH = DATA / "registry.json"
PUBLIC_PATH = DEFAULT_PUBLIC
SITE_MEDIA = ROOT / "site" / "media"
ISOLATION_REQUIRED = False

INTRO_PATH = "/shops/"
INACTIVE_PATH = "/q/inactive.html"
STATUSES = ("unassigned", "distributed", "assigned", "inactive")
ID_RE = re.compile(r"^TA-\d{6}$")
MERCHANT_RE = re.compile(r"^TS-\d{6}$")
# TA-000002 to TA-000009 are held back until Stephen confirms none were printed.
RESERVED_IDS = frozenset("TA-%06d" % number for number in range(2, 10))
SYNC_HOOKS = []
DESIGN_RE = re.compile(r"^pc-[a-z0-9]{8}$")

_LOCK = threading.Lock()


def configure(data_dir=None, public_path=None, root=None, isolation_required=None):
    """Point the studio at another data folder or public lookup.

    Production defaults stay in place unless a caller, or POSTCARD_DATA /
    POSTCARD_PUBLIC / POSTCARD_ROOT, supplies a replacement. Isolated tests
    must set isolation_required so a write to the genuine registry, designs,
    merchant records or public destinations raises instead of succeeding.
    """
    global ROOT, DATA, IMAGES, DESIGNS, REGISTRY_PATH, PUBLIC_PATH, SITE_MEDIA, ISOLATION_REQUIRED
    if root is not None:
        ROOT = Path(root)
        SITE_MEDIA = ROOT / "site" / "media"
    if data_dir is not None:
        DATA = Path(data_dir)
        IMAGES = DATA / "images"
        DESIGNS = DATA / "designs"
        REGISTRY_PATH = DATA / "registry.json"
    if public_path is not None:
        PUBLIC_PATH = Path(public_path)
    if isolation_required is not None:
        ISOLATION_REQUIRED = bool(isolation_required)
    return {
        "root": ROOT,
        "data": DATA,
        "public": PUBLIC_PATH,
        "isolationRequired": ISOLATION_REQUIRED,
    }


def configure_from_env():
    data_dir = os.environ.get("POSTCARD_DATA")
    public_path = os.environ.get("POSTCARD_PUBLIC")
    root = os.environ.get("POSTCARD_ROOT")
    isolation = os.environ.get("POSTCARD_ISOLATION_REQUIRED")
    if data_dir or public_path or root or isolation:
        configure(
            data_dir=data_dir,
            public_path=public_path,
            root=root,
            isolation_required=(isolation == "1") if isolation is not None else None,
        )


def _is_genuine(path):
    resolved = Path(path).resolve()
    if resolved in (GENUINE_REGISTRY, GENUINE_PUBLIC, GENUINE_MERCHANTS, GENUINE_DATA, GENUINE_DESIGNS):
        return True
    try:
        resolved.relative_to(GENUINE_DATA)
        return True
    except ValueError:
        return False


def guard_write(path):
    if ISOLATION_REQUIRED and _is_genuine(path):
        raise RuntimeError("Isolated postcard work refused a write to genuine data: %s" % path)


def using_genuine_paths():
    return DATA.resolve() == GENUINE_DATA and PUBLIC_PATH.resolve() == GENUINE_PUBLIC


def now():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def blank_registry():
    return {"version": 1, "next": 1, "codes": []}


def load_registry():
    if not REGISTRY_PATH.is_file():
        return blank_registry()
    try:
        data = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return blank_registry()
    if not isinstance(data.get("codes"), list):
        data["codes"] = []
    data["next"] = int(data.get("next") or 1)
    data["version"] = 1
    return data


def save_registry(data):
    guard_write(REGISTRY_PATH)
    DATA.mkdir(parents=True, exist_ok=True)
    REGISTRY_PATH.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def public_entries():
    try:
        payload = json.loads(PUBLIC_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    entries = payload.get("entries")
    if not isinstance(entries, dict):
        return {}
    return {code: entry for code, entry in entries.items() if ID_RE.match(code or "") and isinstance(entry, dict)}


def allocate_id(data):
    used = {row.get("id") for row in data["codes"]} | set(public_entries()) | RESERVED_IDS
    number = max(1, int(data.get("next") or 1))
    while True:
        code = "TA-%06d" % number
        number += 1
        if code not in used:
            data["next"] = number
            return code


def public_path_for(row):
    status = row.get("status")
    if status == "inactive":
        return INACTIVE_PATH
    if status in ("unassigned", "distributed"):
        return INTRO_PATH
    destination = (row.get("destination") or "").strip()
    return destination or INTRO_PATH


def destination_ok(value):
    value = (value or "").strip()
    if not value:
        return False
    if value.startswith("/") and not value.startswith("//") and ".." not in value:
        return True
    if value.startswith("https://") and " " not in value:
        return True
    return False


def new_code(design_id=""):
    with _LOCK:
        data = load_registry()
        code = allocate_id(data)
        row = {
            "id": code,
            "createdAt": now(),
            "status": "unassigned",
            "merchant": "",
            "location": "",
            "destination": "",
            "designId": design_id,
            "note": "",
        }
        data["codes"].append(row)
        save_registry(data)
        return row


def find_code(code_id):
    data = load_registry()
    for row in data["codes"]:
        if row.get("id") == code_id:
            return row
    return None


def _same_destination(left, right):
    return (left or "").strip().rstrip("/").lower() == (right or "").strip().rstrip("/").lower()


def update_code(code_id, fields, internal=False):
    """Edit one registry row. Only the merchant tool (internal=True) may change a merchant link."""
    with _LOCK:
        data = load_registry()
        row = next((item for item in data["codes"] if item.get("id") == code_id), None)
        if row is None:
            return None, "Unknown QR id"
        if not internal and row.get("merchantId"):
            if "status" in fields and fields["status"] != row.get("status"):
                return None, "%s belongs to merchant %s. Change its status under Merchant rewards." % (code_id, row["merchantId"])
            if "destination" in fields and not _same_destination(fields["destination"], row.get("destination")):
                return None, "%s belongs to merchant %s. Change its destination under Merchant rewards." % (code_id, row["merchantId"])
        if "merchantId" in fields and internal:
            merchant_id = str(fields["merchantId"] or "")
            if merchant_id and not MERCHANT_RE.match(merchant_id):
                return None, "Unknown merchant id"
            if merchant_id:
                row["merchantId"] = merchant_id
            else:
                row.pop("merchantId", None)
        if "status" in fields:
            status = fields["status"]
            if status not in STATUSES:
                return None, "Unknown status"
            row["status"] = status
        for key in ("merchant", "location", "note", "designId"):
            if key in fields:
                row[key] = str(fields[key] or "")[:200]
        if "purpose" in fields:
            purpose = str(fields["purpose"] or "")
            if purpose not in ("", "recruitment", "reward"):
                return None, "Unknown QR purpose"
            row["purpose"] = purpose
        if "destination" in fields:
            destination = str(fields["destination"] or "").strip()
            if destination and not destination_ok(destination):
                return None, "Destination must be a site path or an https URL"
            row["destination"] = destination
        if row["status"] == "assigned" and not destination_ok(row.get("destination")):
            return None, "An assigned code needs a destination path or https URL"
        save_registry(data)
        return row, ""


def link_design(code_id, design_id):
    with _LOCK:
        data = load_registry()
        row = next((item for item in data["codes"] if item.get("id") == code_id), None)
        if row is None:
            return
        row["designId"] = design_id
        save_registry(data)


def import_public_entries(data):
    """Add codes that exist only in the published file to the registry. Returns the ids added."""
    known = {row.get("id") for row in data["codes"]}
    added = []
    for code, entry in sorted(public_entries().items()):
        if code in known:
            continue
        status = entry.get("status") if entry.get("status") in STATUSES else "unassigned"
        path = str(entry.get("path") or "").strip()
        destination = path if status == "assigned" and destination_ok(path) else ""
        data["codes"].append({
            "id": code,
            "createdAt": now(),
            "status": status,
            "merchant": "",
            "location": "",
            "destination": destination,
            "designId": "",
            "note": "Imported from the published destinations file.",
        })
        added.append(code)
    return added


def import_public_codes():
    """Register published codes that the registry does not know yet. Returns the ids added."""
    with _LOCK:
        data = load_registry()
        added = import_public_entries(data)
        if added:
            save_registry(data)
    return added


def write_public_registry(sync=True):
    """Write the public lookup file under site/. Does not deploy.

    Codes that are only in the published file are imported into the registry first,
    so rebuilding never deletes a code that is already printed or live. The file is
    left untouched when nothing in it would change.
    """
    if sync:
        for hook in SYNC_HOOKS:
            hook()
    with _LOCK:
        data = load_registry()
        if import_public_entries(data):
            save_registry(data)
    entries = {}
    for row in data["codes"]:
        code = row.get("id")
        if not ID_RE.match(code or ""):
            continue
        entries[code] = {"status": row.get("status") or "unassigned", "path": public_path_for(row)}
    try:
        current = json.loads(PUBLIC_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        current = None
    if current and current.get("entries") == entries and current.get("defaultPath") == INTRO_PATH:
        return current
    payload = {
        "version": 1,
        "updated": now(),
        "defaultPath": INTRO_PATH,
        "note": "Printed QR codes use /q/TA-######. This file is what the public site reads after a site publish. Local admin edits are not live until then.",
        "entries": entries,
    }
    guard_write(PUBLIC_PATH)
    PUBLIC_PATH.parent.mkdir(parents=True, exist_ok=True)
    PUBLIC_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return payload


def design_path(design_id):
    return DESIGNS / (design_id + ".json")


def list_designs():
    if not DESIGNS.is_dir():
        return []
    rows = []
    for path in sorted(DESIGNS.glob("pc-*.json")):
        try:
            row = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        rows.append({
            "id": row.get("id"),
            "title": row.get("title") or "",
            "orientation": row.get("orientation") or "portrait",
            "qrId": (row.get("qr") or {}).get("id") or "",
            "updatedAt": row.get("updatedAt") or "",
        })
    return rows


def read_design(design_id):
    if not DESIGN_RE.match(design_id or ""):
        return None
    path = design_path(design_id)
    if not path.is_file():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def save_design(design):
    guard_write(DESIGNS)
    guard_write(design_path(design["id"]))
    DESIGNS.mkdir(parents=True, exist_ok=True)
    design["updatedAt"] = now()
    design_path(design["id"]).write_text(json.dumps(design, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    link_design(design["qr"]["id"], design["id"])
    return design


configure_from_env()
