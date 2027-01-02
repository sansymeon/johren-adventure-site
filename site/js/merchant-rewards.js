/**
 * Production merchant collectibles live on turbo.playerInventory.v1.
 * merchantRewards remains the legacy list of MR- ids.
 * merchantCollectibles maps a permanent collectible id to { qty, firstAt, lastAt }.
 * merchantDraws records the Tokyo day and last id per merchant.
 * ids stays the playable-character list. This file does not write on read.
 * A value that does not parse is left unchanged.
 * Demo visits stay in turbo.demoMerchantRewards.v1.
 * Local edition previews stay in turbo.merchantPreview.v1.
 */
(function (global) {
  "use strict";
  var KEY = "turbo.playerInventory.v1";
  var DEMO_KEY = "turbo.demoMerchantRewards.v1";
  var PREVIEW_KEY = "turbo.merchantPreview.v1";
  var LEGACY_RE = /^MR-\d{6}$/;
  var ID_RE = /^(MR-\d{6}|MC-\d{6}|CC-[a-z0-9_-]+)$/;

  function read(key) {
    var raw = localStorage.getItem(key);
    if (raw == null || raw === "") return { missing: true, data: null };
    try {
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) return { missing: false, data: null };
      return { missing: false, data: data };
    } catch (error) {
      return { missing: false, data: null };
    }
  }

  function list() {
    var parsed = read(KEY);
    var rewards = parsed.data && parsed.data.merchantRewards;
    if (!Array.isArray(rewards)) return [];
    var seen = {};
    var ids = [];
    rewards.forEach(function (id) {
      if (typeof id !== "string" || !LEGACY_RE.test(id) || seen[id]) return;
      seen[id] = true;
      ids.push(id);
    });
    return ids;
  }

  function book(storage) {
    var key = storage === "preview" ? PREVIEW_KEY : KEY;
    var parsed = read(key);
    if (!parsed.missing && !parsed.data) return null;
    var data = parsed.data || {};
    var owned = {};
    var saved = data.merchantCollectibles;
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      Object.keys(saved).forEach(function (id) {
        var row = saved[id];
        var qty = row && row.qty;
        if (!ID_RE.test(id) || typeof qty !== "number" || qty < 1) return;
        owned[id] = { qty: qty, firstAt: row.firstAt || "", lastAt: row.lastAt || "" };
      });
    }
    if (storage !== "preview") {
      list().forEach(function (id) {
        if (!owned[id]) owned[id] = { qty: 1, firstAt: "", lastAt: "" };
      });
    }
    return { key: key, data: data, owned: owned };
  }

  function quantities(storage) {
    var current = book(storage);
    if (!current) return {};
    var copy = {};
    Object.keys(current.owned).forEach(function (id) { copy[id] = current.owned[id].qty; });
    return copy;
  }

  function has(rewardId) {
    return list().indexOf(rewardId) !== -1 || !!quantities()[rewardId];
  }

  function claim(rewardId) {
    if (!LEGACY_RE.test(rewardId || "")) return { ok: false, awarded: false };
    var parsed = read(KEY);
    if (!parsed.missing && !parsed.data) return { ok: false, awarded: false };
    var data = parsed.data || {};
    var current = Array.isArray(data.merchantRewards) ? data.merchantRewards.slice() : [];
    if (current.indexOf(rewardId) !== -1) return { ok: true, awarded: false };
    current.push(rewardId);
    data.merchantRewards = current;
    localStorage.setItem(KEY, JSON.stringify(data));
    return { ok: true, awarded: true };
  }

  function status(shop, options) {
    options = options || {};
    var editions = global.TURBO_MERCHANT_EDITIONS;
    if (!editions || !shop) return { drawn: false };
    var day = editions.tokyoDay(options.now || new Date());
    var storage = options.storage === "preview" ? "preview" : "player";
    var current = book(storage);
    if (!current) return { drawn: false };
    var limit = shop.drawsPerPeriod > 0 ? shop.drawsPerPeriod : 1;
    var prior = current.data.merchantDraws && current.data.merchantDraws[shop.id] || {};
    return { drawn: prior.day === day && (prior.count || 0) >= limit, lastId: prior.lastId || "" };
  }

  function draw(shop, characters, options) {
    options = options || {};
    var editions = global.TURBO_MERCHANT_EDITIONS;
    if (!editions || !shop || !shop.id) return { ok: false };
    var now = options.now || new Date();
    var day = editions.tokyoDay(now);
    var choices = editions.pool(shop, characters || [], day, options.previewId || "");
    if (!choices.length) return { ok: false, reason: "empty" };
    var storage = options.storage === "preview" ? "preview" : "player";
    var current = book(storage);
    if (!current) return { ok: false };
    var limit = shop.drawsPerPeriod > 0 ? shop.drawsPerPeriod : 1;
    var draws = current.data.merchantDraws && typeof current.data.merchantDraws === "object" ? current.data.merchantDraws : {};
    var prior = draws[shop.id] || {};
    if (prior.day === day && (prior.count || 0) >= limit) {
      var last = choices.filter(function (item) { return item.id === prior.lastId; })[0] || choices[0];
      return { ok: true, awarded: false, replay: true, collectible: last, qty: current.owned[last.id] ? current.owned[last.id].qty : 0 };
    }
    var roll = typeof options.random === "number" ? options.random : Math.random();
    var pick = choices[Math.min(choices.length - 1, Math.floor(roll * choices.length))];
    var owned = current.owned[pick.id];
    var qty = owned ? owned.qty + 1 : 1;
    var stamp = now.toISOString();
    if (!current.data.merchantCollectibles || typeof current.data.merchantCollectibles !== "object" || Array.isArray(current.data.merchantCollectibles)) {
      current.data.merchantCollectibles = {};
    }
    current.data.merchantCollectibles[pick.id] = {
      qty: qty,
      firstAt: owned && owned.firstAt ? owned.firstAt : stamp,
      lastAt: stamp
    };
    if (!current.data.merchantDraws || typeof current.data.merchantDraws !== "object" || Array.isArray(current.data.merchantDraws)) {
      current.data.merchantDraws = {};
    }
    current.data.merchantDraws[shop.id] = { day: day, count: prior.day === day ? (prior.count || 0) + 1 : 1, lastId: pick.id };
    localStorage.setItem(current.key, JSON.stringify(current.data));
    return { ok: true, awarded: qty === 1, duplicate: qty > 1, replay: false, collectible: pick, qty: qty };
  }

  function clearDemo() {
    localStorage.removeItem(DEMO_KEY);
  }

  global.TURBO_MERCHANT_REWARDS = {
    key: KEY,
    demoKey: DEMO_KEY,
    previewKey: PREVIEW_KEY,
    list: list,
    quantities: quantities,
    has: has,
    claim: claim,
    status: status,
    draw: draw,
    clearDemo: clearDemo
  };
})(typeof window !== "undefined" ? window : global);
