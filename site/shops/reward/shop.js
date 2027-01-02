(function () {
  "use strict";
  var KEY = "turbo.demoMerchantRewards.v1";
  var lang = (document.documentElement.lang || "ja").toLowerCase() === "en" ? "en" : "ja";
  var root = document.getElementById("shop");
  var params = new URLSearchParams(location.search);
  var parts = location.pathname.split("/").filter(Boolean);
  var slug = String(parts[parts.length - 1] || params.get("m") || "").toLowerCase();
  var legacy = { "bistro-a": "demo-a", "bistro-b": "demo-b", "bistro-c": "demo-c" };
  if (legacy[slug]) slug = legacy[slug];
  var text = lang === "en" ? {
    demo: "見本 / DEMO",
    closed: "This shop is not receiving guests at the moment.",
    missing: "This shop could not be found.",
    hours: "Opening hours",
    take: "What will it be?",
    again: "Watch the celebration again",
    kept: "You already have this sticker!",
    got: "Sticker get!",
    fresh: "NEW!",
    collection: "Open my collection",
    puzzle: "Shop puzzle",
    piece: "Piece",
    done: "The shop puzzle is complete.",
    fireworks: "Watch the fireworks again",
    calendar: "This month’s calendar",
    music: "Shop music",
    musicOpen: "Open the music",
    test: "Fictional test merchant",
    close: "Continue",
    resetDemo: "Clear demo records",
    highlights: "Recommended",
    access: "Access and directions",
    link: "Website / social",
    puzzleHow: "Visit to collect one piece a day. Five days complete the picture.",
    puzzlePieces: "Pieces",
    puzzleNew: "Puzzle piece collected!",
    puzzleToday: "Today’s piece is collected. Come back tomorrow (Japan time).",
    puzzleDone: "Puzzle complete! The picture is saved in My Collection.",
    puzzleOpen: "Open my collection",
    puzzleKept: "Your finished picture is kept in My Collection."
  } : {
    demo: "見本 / DEMO",
    closed: "ただいまご案内を休んでいます。",
    missing: "お店が見つかりません。",
    hours: "営業時間",
    take: "何が出るかな？",
    again: "受け取りの演出をもう一度見る",
    kept: "すでに持っているステッカーです！",
    got: "ステッカーをゲット！",
    fresh: "NEW!",
    collection: "コレクションを開く",
    puzzle: "お店のパズル",
    piece: "ピース",
    done: "お店のパズルが完成しました。",
    fireworks: "花火の演出をもう一度見る",
    calendar: "今月のカレンダー",
    music: "お店の音楽",
    musicOpen: "音楽を開く",
    test: "検証用の架空店舗",
    close: "つづける",
    resetDemo: "見本の記録だけ消す",
    highlights: "おすすめ",
    access: "アクセス・行き方",
    link: "ウェブサイト・SNS",
    puzzleHow: "来店すると1日1ピース集まります。5日で絵が完成します。",
    puzzlePieces: "ピース",
    puzzleNew: "パズルのピースをゲット！",
    puzzleToday: "今日のピースは集めました。また明日（日本時間）お越しください。",
    puzzleDone: "パズル完成！絵はコレクションに保存されました。",
    puzzleOpen: "コレクションを開く",
    puzzleKept: "完成した絵はコレクションに保存されています。"
  };

  function t(bag) { return (bag && (bag[lang] || bag.ja)) || ""; }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[ch];
    });
  }
  function safeUrl(value) { return /^https:\/\/[^\s<>"']+$/.test(String(value || "")) ? String(value) : ""; }
  function safePath(value) { return /^\/[^\s<>"'\\]+$/.test(String(value || "")) && String(value).indexOf("//") !== 0 ? String(value) : ""; }
  var puzzleNote = "";
  function loadScript(src) {
    return new Promise(function (resolve) {
      var script = document.createElement("script");
      script.src = src;
      script.onload = function () { resolve(true); };
      script.onerror = function () { resolve(false); };
      document.head.appendChild(script);
    });
  }
  function read() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY) || "");
      if (!data || typeof data !== "object") return { version: 1, visits: {} };
      data.visits = data.visits || {};
      return data;
    } catch (error) {
      return { version: 1, visits: {} };
    }
  }
  function write(data) { localStorage.setItem(KEY, JSON.stringify(data)); }
  function collectionHref() {
    return lang === "en" ? "/map/index-en.html?map=turbo#collection" : "/map/?map=turbo#collection";
  }

  fetch("/data/merchants/merchants.json", { cache: "no-store" })
    .then(function (response) { return response.json(); })
    .then(function (data) {
      var shop = null;
      Object.keys(data.merchants || {}).forEach(function (key) {
        var row = data.merchants[key];
        if (String(row.id || "").toLowerCase() === slug || String(row.alias || "").toLowerCase() === slug) shop = row;
      });
      var book = read();
      if (shop && shop.legacyId && book.visits[shop.legacyId] && !book.visits[shop.id]) {
        book.visits[shop.id] = book.visits[shop.legacyId];
        write(book);
      }
      var ready = shop && !shop.demo && shop.plan === "premium" && !window.TURBO_MERCHANT_PUZZLE ? loadScript("/js/merchant-puzzle.js") : Promise.resolve(true);
      ready.then(function () { paint(data, shop); });
    })
    .catch(function () { root.textContent = text.missing; });

  function paint(data, shop) {
    if (!shop) { root.textContent = text.missing; return; }
    document.title = t(shop.name);
    if (!shop.enabled) {
      root.innerHTML = (shop.demo ? "<p class=\"demo-label\">" + text.demo + "</p>" : "") + "<h1>" + t(shop.name) + "</h1><p>" + text.closed + "</p>";
      return;
    }
    var visit = read().visits[shop.id] || {};
    var earned = shop.demo ? !!visit.character : drawnToday(shop);
    var html = shop.demo ? "<p class=\"demo-label\">" + text.demo + "</p>" : "";
    if (!shop.demo && shop.fictional) html += "<p class=\"demo-label\">" + text.test + "</p>";
    if (shop.photo) html += "<img class=\"photo\" src=\"" + esc(safePath(shop.photo)) + "\" alt=\"\">";
    var extra = shop.demo || shop.plan === "free" ? [] : (shop.gallery || []).slice(0, 2);
    if (extra.length) {
      html += "<div class=\"gallery\">";
      extra.forEach(function (src) { if (safePath(src)) html += "<img src=\"" + esc(safePath(src)) + "\" alt=\"\" loading=\"lazy\">"; });
      html += "</div>";
    }
    html += "<h1>" + t(shop.name) + "</h1>";
    html += "<p class=\"welcome\">" + t(shop.welcome) + "</p>";
    html += "<p>" + t(shop.about) + "</p>";
    var picks = shop.demo || shop.plan === "free" ? [] : (shop.highlights || []).slice(0, 4).filter(function (item) { return t(item); });
    if (picks.length) {
      html += "<section class=\"card highlights\"><h2>" + text.highlights + "</h2><ul>";
      picks.forEach(function (item) { html += "<li>" + esc(t(item)) + "</li>"; });
      html += "</ul></section>";
    }
    html += "<p>" + t(shop.address) + "</p>";
    html += "<p><strong>" + text.hours + "</strong><br>" + t(shop.hours) + "</p>";
    if (!shop.demo && shop.plan !== "free" && safeUrl(shop.accessUrl)) {
      html += "<a class=\"action ghost-link\" id=\"access\" rel=\"noopener\" href=\"" + esc(safeUrl(shop.accessUrl)) + "\">" + text.access + "</a>";
    }
    html += "<button type=\"button\" id=\"take\">" + (earned ? text.again : text.take) + "</button>";
    if (shop.demo && earned) html += "<p>" + text.kept + "</p>";
    html += "<a class=\"action\" href=\"" + collectionHref() + "\">" + text.collection + "</a>";
    if (shop.demo && shop.puzzle) {
      var pieces = Math.min(5, visit.pieces || 0);
      html += "<section class=\"card\"><h2>" + text.puzzle + "</h2><p>" + text.piece + " " + pieces + " / 5</p>";
      html += "<div class=\"board\"><img class=\"wide\" src=\"" + shop.puzzle + "\" alt=\"\">";
      for (var i = pieces; i < 5; i += 1) html += "<span style=\"left:" + (i * 20) + "%;width:20%\"></span>";
      html += "</div>";
      if (pieces >= 5) html += "<p>" + text.done + "</p><button type=\"button\" class=\"ghost\" id=\"fireworks\">" + text.fireworks + "</button>";
      html += "</section>";
    }
    if (!shop.demo) html += puzzleCard(shop);
    html += calendarCard(shop);
    html += musicCard(shop);
    if (shop.website && (shop.demo || shop.plan === "premium")) {
      var link = shop.demo ? shop.website : safeUrl(shop.website);
      if (link) html += "<a class=\"action\" rel=\"noopener\" href=\"" + esc(link) + "\">" + (shop.demo ? "" : text.link + ": ") + esc(link.replace(/^https:\/\//, "")) + "</a>";
    }
    if (shop.demo) html += "<p><button type=\"button\" class=\"ghost\" id=\"reset-demo\">" + text.resetDemo + "</button></p>";
    root.innerHTML = html;
    var take = root.querySelector("#take");
    take.onclick = function () {
      take.disabled = true;
      grant(data, shop, shop.demo ? earned : false);
    };
    var reset = root.querySelector("#reset-demo");
    if (reset) reset.onclick = function () {
      if (window.TURBO_MERCHANT_REWARDS) window.TURBO_MERCHANT_REWARDS.clearDemo();
      paint(data, shop);
    };
    var fireworks = root.querySelector("#fireworks");
    if (fireworks) fireworks.onclick = function () { openAlbum(read().visits[shop.id].character, false); };
  }

  function puzzleOptions(shop) {
    var options = drawOptions(shop);
    return { now: options.now, storage: options.storage };
  }
  function currentEdition(shop) {
    var editions = window.TURBO_MERCHANT_EDITIONS;
    if (!editions || !shop) return null;
    var options = drawOptions(shop);
    if (editions.current) return editions.current(shop, editions.tokyoDay(options.now), options.previewId);
    return null;
  }
  function calendarCard(shop) {
    var edition = shop.demo ? null : currentEdition(shop);
    var src = safePath((edition && edition.calendar) || shop.calendar || "");
    if (!src) return "";
    return "<section class=\"card calendar\"><h2>" + text.calendar + "</h2><img class=\"wide\" src=\"" + esc(src) + "\" alt=\"\"></section>";
  }
  function musicCard(shop) {
    if (shop.demo || shop.plan !== "premium") return "";
    var edition = currentEdition(shop);
    if (!edition) return "";
    var href = lang === "en" ? (safeUrl(edition.musicVideoEn) || safeUrl(edition.musicVideo)) : (safeUrl(edition.musicVideo) || safeUrl(edition.musicVideoEn));
    if (!href) return "";
    var label = t(edition.musicLabel) || text.musicOpen;
    var html = "<section class=\"card music\"><h2>" + text.music + "</h2>";
    if (safePath(edition.musicCover || shop.musicCover)) {
      html += "<img class=\"wide\" src=\"" + esc(safePath(edition.musicCover || shop.musicCover)) + "\" alt=\"\">";
    }
    html += "<p class=\"welcome\">" + esc(label) + "</p>";
    html += "<a class=\"action\" rel=\"noopener\" target=\"_blank\" href=\"" + esc(href) + "\">" + esc(label) + "</a>";
    return html + "</section>";
  }
  function puzzleCard(shop) {
    var puzzle = window.TURBO_MERCHANT_PUZZLE;
    if (!puzzle || shop.plan !== "premium") return "";
    var options = puzzleOptions(shop);
    var check = puzzle.eligible(shop, options.now);
    var record = check.ok ? puzzle.get(shop.id, check.edition.id, options) : null;
    if (!check.ok) return "";
    var count = puzzle.pieces(record);
    var today = window.TURBO_MERCHANT_EDITIONS.tokyoDay(options.now);
    var counted = !!record && (record.days || []).indexOf(today) >= 0;
    var html = "<section class=\"card puzzle\" id=\"shop-puzzle\"><h2>" + text.puzzle + "</h2>";
    html += "<p>" + text.puzzlePieces + " " + count + " / 5</p><p class=\"dots\" aria-hidden=\"true\">";
    for (var i = 0; i < 5; i += 1) html += "<i class=\"" + (i < count ? "on" : "") + "\"></i>";
    html += "</p>";
    if (puzzleNote) html += "<p class=\"welcome\">" + puzzleNote + "</p>";
    if (count >= 5) html += "<p>" + text.puzzleDone + "</p><a class=\"action\" href=\"" + collectionHref() + "\">" + text.puzzleOpen + "</a>";
    else if (counted) html += "<p>" + text.puzzleToday + "</p>";
    else html += "<p>" + text.puzzleHow + "</p>";
    return html + "</section>";
  }
  function collectPuzzle(shop) {
    puzzleNote = "";
    if (!window.TURBO_MERCHANT_PUZZLE || shop.demo) return;
    var result = window.TURBO_MERCHANT_PUZZLE.collect(shop, puzzleOptions(shop));
    if (result.ok && result.newPiece) puzzleNote = text.puzzleNew + " " + result.pieces + " / 5";
  }

  function simulatedNow() {
    var asof = params.get("asof") || "";
    if (location.hostname !== "127.0.0.1" || !/^\d{4}-\d{2}-\d{2}$/.test(asof)) return null;
    return new Date(asof + "T03:00:00.000Z");
  }
  function drawOptions(shop) {
    var preview = previewId(shop);
    var now = simulatedNow();
    return {
      previewId: preview,
      storage: preview || now ? "preview" : "player",
      now: now || new Date()
    };
  }
  function drawnToday(shop) {
    if (!window.TURBO_MERCHANT_REWARDS) return false;
    return window.TURBO_MERCHANT_REWARDS.status(shop, drawOptions(shop)).drawn;
  }
  function previewId(shop) {
    if (location.hostname !== "127.0.0.1") return "";
    var requested = params.get("preview") || "";
    if (!requested) return "";
    var known = (shop.editions || []).some(function (edition) { return edition.id === requested && edition.status !== "draft"; });
    return known ? requested : "";
  }
  function grant(data, shop, replay) {
    if (!shop.demo) {
      if (!window.TURBO_MERCHANT_REWARDS) return;
      var options = drawOptions(shop);
      collectPuzzle(shop);
      var result = window.TURBO_MERCHANT_REWARDS.draw(shop, data.characters || [], options);
      if (!result.ok) {
        paint(data, shop);
        return;
      }
      paint(data, shop);
      reveal(result);
      openAlbum(result.collectible.id, result.awarded, options.storage === "preview" ? "preview" : "merchant");
      return;
    }
    var book = read();
    var visit = book.visits[shop.id] || { pieces: 0 };
    if (!replay) {
      if (!visit.character) {
        var picked = shop.plan === "free"
          ? data.characters[Math.floor(Math.random() * data.characters.length)]
          : data.characters.filter(function (item) { return item.id === shop.character; })[0];
        if (!picked) return;
        visit.character = picked.id;
        visit.file = picked.file;
        visit.name = picked;
        visit.shop = shop.name;
        visit.demo = true;
      }
      if (shop.puzzle && visit.pieces < 5) visit.pieces = (visit.pieces || 0) + 1;
      book.visits[shop.id] = visit;
      write(book);
    } else {
      visit = book.visits[shop.id];
    }
    paint(data, shop);
    openAlbum(visit.character, !replay, "demo");
  }

  function reveal(result) {
    var layer = document.createElement("p");
    layer.className = "welcome";
    if (result.replay || result.duplicate) layer.textContent = text.kept;
    else layer.textContent = text.got + " " + text.fresh;
    root.insertBefore(layer, root.querySelector("#take"));
  }
  function openAlbum(characterId, fresh, source) {
    function show() {
      window.TURBO_STICKER_ALBUM.open({
        source: source || "demo",
        highlight: fresh ? characterId : "",
        celebrate: fresh
      });
    }
    if (window.TURBO_STICKER_ALBUM) show();
    else {
      var script = document.createElement("script");
      script.src = "/js/sticker-album.js";
      script.onload = show;
      document.body.appendChild(script);
    }
  }

})();
