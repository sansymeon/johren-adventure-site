/**
 * Merchant-sponsored five-piece puzzles.
 *
 * Progress lives in its own key, turbo.merchantPuzzles.v1. This file never reads or
 * writes turbo.locationCollection.v1, turbo.railwayMosaic.v1, turbo.finalReveal.v1,
 * turbo.gpsCheckin.v1, tas.playScene.v1 or turbo.playerInventory.v1. The only other key
 * it touches is turbo.pendingCelebrations.v1, and only through
 * TURBO_PUZZLE_REWARD.enqueue, which appends one item per puzzle id.
 *
 * Rules
 * - One piece per merchant per Asia/Tokyo calendar day. A repeat tap that day adds nothing.
 * - The day rule is separate from the character reward. It does not read merchantDraws
 *   and it does not care whether the character was new, a duplicate, or already drawn today.
 * - A puzzle is identified by merchantId + editionId. The picture, shop name and website
 *   are copied into the record when the first piece is collected, so a later edition,
 *   a downgrade, or a merchant who leaves cannot change or remove what the player holds.
 * - Pieces are only awarded for an enabled Premium merchant whose current edition has a
 *   puzzle picture. The public merchants.json drops that picture below Premium.
 * - Completed puzzles and unfinished puzzles of earlier editions are never deleted.
 * - A value that cannot be parsed is left unchanged and nothing is written.
 * - Local previews on 127.0.0.1 use turbo.merchantPuzzlesPreview.v1 instead.
 */
(function (global) {
  "use strict";

  var KEY = "turbo.merchantPuzzles.v1";
  var PREVIEW_KEY = "turbo.merchantPuzzlesPreview.v1";
  var PIECES = 5;
  var DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  var ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
  var REWARD_SCRIPT = "/map/js/puzzle-reward.js";

  function keyFor(storage) {
    return storage === "preview" ? PREVIEW_KEY : KEY;
  }

  function tokyoDay(date) {
    var editions = global.TURBO_MERCHANT_EDITIONS;
    if (editions && editions.tokyoDay) return editions.tokyoDay(date);
    return new Date(date.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }

  function inWindow(edition, day) {
    var editions = global.TURBO_MERCHANT_EDITIONS;
    if (editions && editions.inWindow) return editions.inWindow(edition, day);
    var start = edition.start || (edition.month ? edition.month + "-01" : "");
    var end = edition.end || "";
    if (start && day < start) return false;
    if (end && day > end) return false;
    return true;
  }

  function read(storage) {
    var raw = null;
    try {
      raw = localStorage.getItem(keyFor(storage));
    } catch (error) {
      return { blocked: true, data: null };
    }
    if (raw == null || raw === "") return { blocked: false, data: { version: 1, puzzles: {} } };
    try {
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) return { blocked: true, data: null };
      if (data.puzzles == null) data.puzzles = {};
      if (typeof data.puzzles !== "object" || Array.isArray(data.puzzles)) return { blocked: true, data: null };
      return { blocked: false, data: data };
    } catch (error) {
      return { blocked: true, data: null };
    }
  }

  function write(storage, data) {
    try {
      localStorage.setItem(keyFor(storage), JSON.stringify(data));
      return true;
    } catch (error) {
      return false;
    }
  }

  function cleanDays(record) {
    var days = Array.isArray(record && record.days) ? record.days : [];
    var seen = {};
    return days.filter(function (day) {
      if (typeof day !== "string" || !DAY_RE.test(day) || seen[day]) return false;
      seen[day] = true;
      return true;
    }).sort();
  }

  function pieces(record) {
    if (!record) return 0;
    return Math.min(PIECES, cleanDays(record).length);
  }

  function isComplete(record) {
    return pieces(record) >= PIECES;
  }

  function recordKey(merchantId, editionId) {
    return merchantId + "|" + editionId;
  }

  function copy(record) {
    return JSON.parse(JSON.stringify(record));
  }

  /**
   * The edition that can award a piece on this Tokyo day, or a reason it cannot.
   * Reasons: demo, inactive, not-premium, no-edition, no-picture.
   */
  function eligible(shop, now) {
    if (!shop || !shop.id || !ID_RE.test(String(shop.id))) return { ok: false, reason: "inactive" };
    if (shop.demo) return { ok: false, reason: "demo" };
    if (shop.enabled === false) return { ok: false, reason: "inactive" };
    if (shop.plan !== "premium") return { ok: false, reason: "not-premium" };
    var day = tokyoDay(now || new Date());
    var live = (shop.editions || []).filter(function (edition) {
      if (!edition || !ID_RE.test(String(edition.id || ""))) return false;
      if (edition.status !== "active" && edition.status !== "scheduled") return false;
      return inWindow(edition, day);
    });
    if (!live.length) return { ok: false, reason: "no-edition", day: day };
    var withPicture = live.filter(function (edition) {
      return typeof edition.puzzle === "string" && edition.puzzle.charAt(0) === "/";
    });
    if (!withPicture.length) return { ok: false, reason: "no-picture", day: day };
    var month = day.slice(0, 7);
    var matched = withPicture.filter(function (edition) { return edition.month === month; });
    var pool = matched.length ? matched : withPicture;
    pool.sort(function (a, b) {
      var left = a.start || (a.month ? a.month + "-01" : "");
      var right = b.start || (b.month ? b.month + "-01" : "");
      if (left !== right) return left < right ? 1 : -1;
      return String(a.id) < String(b.id) ? -1 : 1;
    });
    return { ok: true, edition: pool[0], day: day };
  }

  function snapshot(shop, edition, day, stamp) {
    return {
      merchantId: shop.id,
      editionId: edition.id,
      month: edition.month || day.slice(0, 7),
      shopName: {
        ja: shop.name && shop.name.ja || "",
        en: shop.name && shop.name.en || ""
      },
      editionName: {
        ja: edition.edition && edition.edition.ja || edition.title && edition.title.ja || "",
        en: edition.edition && edition.edition.en || edition.title && edition.title.en || ""
      },
      image: edition.puzzle,
      imageWidth: 941,
      imageHeight: 1672,
      website: typeof shop.website === "string" && /^https:\/\//i.test(shop.website) ? shop.website : "",
      days: [],
      startedAt: stamp,
      completedAt: "",
      celebrationQueued: false
    };
  }

  /**
   * options: { now: Date, storage: "player" | "preview" }
   * Returns { ok, reason, record, pieces, newPiece, alreadyToday, complete, justCompleted }.
   */
  function collect(shop, options) {
    options = options || {};
    var storage = options.storage === "preview" ? "preview" : "player";
    var now = options.now || new Date();
    var check = eligible(shop, now);
    if (!check.ok) return { ok: false, reason: check.reason };
    var current = read(storage);
    if (current.blocked) return { ok: false, reason: "unreadable" };
    var data = current.data;
    var id = recordKey(shop.id, check.edition.id);
    var existing = data.puzzles[id];
    if (existing && typeof existing !== "object") return { ok: false, reason: "unreadable" };
    var stamp = now.toISOString();
    var record = existing || snapshot(shop, check.edition, check.day, stamp);
    var days = cleanDays(record);
    if (days.length >= PIECES) {
      return { ok: true, record: copy(record), pieces: PIECES, newPiece: false, alreadyToday: false, complete: true, justCompleted: false };
    }
    if (days.indexOf(check.day) >= 0) {
      return { ok: true, record: copy(record), pieces: days.length, newPiece: false, alreadyToday: true, complete: false, justCompleted: false };
    }
    days.push(check.day);
    days.sort();
    record.days = days;
    var done = days.length >= PIECES;
    if (done) record.completedAt = stamp;
    data.puzzles[id] = record;
    if (!write(storage, data)) return { ok: false, reason: "unreadable" };
    if (done && storage === "player") syncCelebrations();
    return { ok: true, record: copy(record), pieces: Math.min(PIECES, days.length), newPiece: true, alreadyToday: false, complete: done, justCompleted: done };
  }

  function get(merchantId, editionId, options) {
    var storage = options && options.storage === "preview" ? "preview" : "player";
    var current = read(storage);
    if (current.blocked) return null;
    var record = current.data.puzzles[recordKey(merchantId, editionId)];
    return record && typeof record === "object" ? copy(record) : null;
  }

  /** Newest first. Unfinished puzzles of earlier editions stay in the list. */
  function list(options) {
    var storage = options && options.storage === "preview" ? "preview" : "player";
    var current = read(storage);
    if (current.blocked) return [];
    return Object.keys(current.data.puzzles).map(function (id) {
      var record = current.data.puzzles[id];
      return record && typeof record === "object" && record.image && record.merchantId ? copy(record) : null;
    }).filter(Boolean).sort(function (a, b) {
      var left = String(a.startedAt || "");
      var right = String(b.startedAt || "");
      if (left === right) return 0;
      return left < right ? 1 : -1;
    });
  }

  function loadReward() {
    if (global.TURBO_PUZZLE_REWARD) return Promise.resolve(global.TURBO_PUZZLE_REWARD);
    if (typeof document === "undefined") return Promise.resolve(null);
    return new Promise(function (resolve) {
      var script = document.createElement("script");
      script.src = REWARD_SCRIPT;
      script.onload = function () { resolve(global.TURBO_PUZZLE_REWARD || null); };
      script.onerror = function () { resolve(null); };
      document.head.appendChild(script);
    });
  }

  /**
   * Queue the fireworks for each completed puzzle that has not been queued yet.
   * The queue item id is fixed per puzzle, so a second call can never add a second
   * celebration, and the flag on the record keeps a cleared queue from refilling.
   */
  function syncCelebrations() {
    var current = read("player");
    if (current.blocked) return Promise.resolve(0);
    var waiting = Object.keys(current.data.puzzles).filter(function (id) {
      var record = current.data.puzzles[id];
      return record && typeof record === "object" && isComplete(record) && record.celebrationQueued !== true && record.image;
    });
    if (!waiting.length) return Promise.resolve(0);
    return loadReward().then(function (reward) {
      if (!reward || !reward.enqueue) return 0;
      var latest = read("player");
      if (latest.blocked) return 0;
      var queued = 0;
      waiting.forEach(function (id) {
        var record = latest.data.puzzles[id];
        if (!record || record.celebrationQueued === true) return;
        reward.enqueue({
          id: "merchant-" + record.merchantId + "-" + record.editionId,
          category: "merchant",
          image: record.image,
          wallpaper: "",
          fireworks: true,
          merchantWebsite: record.website || ""
        });
        record.celebrationQueued = true;
        queued += 1;
      });
      if (queued) write("player", latest.data);
      return queued;
    });
  }

  global.TURBO_MERCHANT_PUZZLE = {
    key: KEY,
    previewKey: PREVIEW_KEY,
    pieceCount: PIECES,
    eligible: eligible,
    collect: collect,
    get: get,
    list: list,
    pieces: pieces,
    isComplete: isComplete,
    syncCelebrations: syncCelebrations
  };
})(typeof window !== "undefined" ? window : global);
