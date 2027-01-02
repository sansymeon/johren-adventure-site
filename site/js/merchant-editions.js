/**
 * Which collectibles a merchant QR can award on a given Tokyo calendar day.
 * Draft and future scheduled editions stay out of the pool.
 * Archived editions stay out of the pool and remain displayable by id.
 */
(function (global) {
  "use strict";

  function tokyoDay(date) {
    var shifted = new Date(date.getTime() + 9 * 60 * 60 * 1000);
    return shifted.toISOString().slice(0, 10);
  }

  function inWindow(edition, day) {
    var start = edition.start || (edition.month ? edition.month + "-01" : "");
    var end = edition.end || "";
    if (start && day < start) return false;
    if (end && day > end) return false;
    return true;
  }

  function cardFromEdition(edition) {
    return {
      id: edition.id,
      file: edition.file || "",
      ja: edition.title && edition.title.ja || edition.id,
      en: edition.title && edition.title.en || edition.id,
      editionJa: edition.edition && edition.edition.ja || "",
      editionEn: edition.edition && edition.edition.en || "",
      wallpaper: edition.wallpaper || "",
      calendar: edition.calendar || "",
      puzzle: edition.puzzle || "",
      kind: "collectible"
    };
  }

  function cardFromCharacter(character) {
    return {
      id: "CC-" + character.id,
      file: character.file || "",
      ja: character.ja || character.id,
      en: character.en || character.id,
      editionJa: "",
      editionEn: "",
      wallpaper: "",
      calendar: "",
      puzzle: "",
      kind: "collectible"
    };
  }

  function pool(shop, characters, day, previewId) {
    var editions = shop.editions || [];
    var available = editions.filter(function (edition) {
      if (!edition || !edition.id) return false;
      if (previewId && edition.id === previewId && edition.status !== "draft") return true;
      if (edition.status === "draft" || edition.status === "archived") return false;
      if (edition.status !== "active" && edition.status !== "scheduled") return false;
      return inWindow(edition, day);
    });
    if ((shop.rewardMode || "single") === "single" && available.length > 1 && !previewId) {
      var month = day.slice(0, 7);
      var matched = available.filter(function (edition) { return edition.month === month; });
      available = (matched.length ? matched : available).slice(0, 1);
    }
    if ((shop.editions || []).length) return available.map(cardFromEdition);
    if (shop.plan === "free") return (characters || []).map(cardFromCharacter);
    if (shop.plan === "standard" && shop.pool && shop.pool.length) {
      var allowed = {};
      shop.pool.forEach(function (id) { allowed[id] = true; });
      return (characters || []).filter(function (character) { return allowed[character.id]; }).map(cardFromCharacter);
    }
    if (shop.rewardId && shop.sticker) {
      return [{
        id: shop.rewardId,
        file: shop.sticker,
        ja: shop.name && shop.name.ja || shop.rewardId,
        en: shop.name && shop.name.en || shop.rewardId,
        editionJa: "",
        editionEn: "",
        wallpaper: shop.wallpaper || "",
        calendar: shop.calendar || "",
        puzzle: shop.puzzle || "",
        kind: "collectible"
      }];
    }
    return [];
  }

  function current(shop, day, previewId) {
    var editions = (shop && shop.editions) || [];
    var available = editions.filter(function (edition) {
      if (!edition || !edition.id) return false;
      if (previewId && edition.id === previewId && edition.status !== "draft") return true;
      if (edition.status === "draft" || edition.status === "archived") return false;
      if (edition.status !== "active" && edition.status !== "scheduled") return false;
      return inWindow(edition, day);
    });
    if ((shop.rewardMode || "single") === "single" && available.length > 1 && !previewId) {
      var month = String(day || "").slice(0, 7);
      var matched = available.filter(function (edition) { return edition.month === month; });
      available = (matched.length ? matched : available).slice(0, 1);
    }
    return available[0] || null;
  }

  global.TURBO_MERCHANT_EDITIONS = { tokyoDay: tokyoDay, pool: pool, inWindow: inWindow, current: current };
})(typeof window !== "undefined" ? window : global);
