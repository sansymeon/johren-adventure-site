/**
 * Collection screen. Railway pictures are mosaics. How many tiles are
 * open is TURBO_RAILWAY_PUZZLE.progress().pieces. Tile choice is the
 * saved mosaic order. There is no second piece counter.
 */
(function (global) {
  "use strict";

  var root = null;
  var openCategory = "";
  var visitView = "";
  var REVEAL_KEY = "turbo.finalReveal.v1";

  function t(key, vars) {
    return global.TURBO_I18N.t(key, vars);
  }

  function placeName(category, id, detail) {
    var found = global.TURBO_LOCATIONS.findPoint(detail.pointId || id);
    if (found && found.placeName) {
      return global.TURBO_I18N.lang() === "en" && found.placeNameEn
        ? found.placeNameEn
        : (found.placeName || found.name);
    }
    var pin = global.TURBO_DISCOVERY_MAP && global.TURBO_DISCOVERY_MAP.geo
      ? global.TURBO_DISCOVERY_MAP.geo.byId.get(id)
      : null;
    if (!pin) return id;
    if (global.TURBO_I18N.lang() === "en" && pin.nameEn) return pin.nameEn;
    return pin.name;
  }

  function categoryArt(categoryId) {
    var table = global.TURBO_CATEGORY_ART;
    var row = table && table.categories ? table.categories[categoryId] : null;
    if (row && row.image) return row;
    if (table && table.defaultImage && table.defaultImage.image) return table.defaultImage;
    return null;
  }

  function art(size, key) {
    var locked = global.TURBO_RAILWAY_MOSAIC && global.TURBO_RAILWAY_MOSAIC.pictureFor
      ? global.TURBO_RAILWAY_MOSAIC.pictureFor(size, key)
      : null;
    if (locked && locked.image) return locked;
    var assigned = categoryArt("railway");
    if (assigned) return assigned;
    var active = global.TURBO_PUZZLE_ACTIVE;
    var level = active && active.levels && active.levels[String(size)];
    if (level && level.image) return level;
    if (active && active.image) return active;
    var config = global.TURBO_PUZZLE_CONFIG;
    if (!config || !config.image) return null;
    return config;
  }

  function escapeAttr(value) {
    return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  }

  function frameVars(picture) {
    var w = picture.imageWidth || 1600;
    var h = picture.imageHeight || 900;
    return "--scene-w:" + w + ";--scene-h:" + h + ";";
  }

  var CONCEALED_PUZZLE = "/media/puzzles/puzzle_image.png";

  function edgeSign(seed) {
    var n = 0;
    var i;
    for (i = 0; i < seed.length; i += 1) n = (n * 33 + seed.charCodeAt(i)) % 997;
    return n % 2 === 0 ? 1 : -1;
  }

  function tabEdge(x1, y1, x2, y2, sign) {
    if (!sign) return "L" + x2.toFixed(1) + "," + y2.toFixed(1);
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy) || 1;
    var ux = dx / len;
    var uy = dy / len;
    var nx = -uy * sign;
    var ny = ux * sign;
    var depth = len * 0.2;
    function pt(along, out) {
      return (x1 + ux * len * along + nx * depth * out).toFixed(1) + "," +
        (y1 + uy * len * along + ny * depth * out).toFixed(1);
    }
    return "L" + pt(0.34, 0) +
      "C" + pt(0.4, 0.15) + " " + pt(0.32, 1) + " " + pt(0.5, 1) +
      "C" + pt(0.68, 1) + " " + pt(0.6, 0.15) + " " + pt(0.66, 0) +
      "L" + x2.toFixed(1) + "," + y2.toFixed(1);
  }

  function piecePath(col, row, cols, rows, w, h, boardKey) {
    var x = col * w / cols;
    var y = row * h / rows;
    var x2 = (col + 1) * w / cols;
    var y2 = (row + 1) * h / rows;
    var right = col === cols - 1 ? 0 : edgeSign(boardKey + ":v:" + col + ":" + row);
    var left = col === 0 ? 0 : -edgeSign(boardKey + ":v:" + (col - 1) + ":" + row);
    var bottom = row === rows - 1 ? 0 : edgeSign(boardKey + ":h:" + col + ":" + row);
    var top = row === 0 ? 0 : -edgeSign(boardKey + ":h:" + col + ":" + (row - 1));
    return "M" + x.toFixed(1) + "," + y.toFixed(1) +
      tabEdge(x, y, x2, y, top) +
      tabEdge(x2, y, x2, y2, right) +
      tabEdge(x2, y2, x, y2, bottom) +
      tabEdge(x, y2, x, y, left) + "Z";
  }

  function fivePiecePaths(w, h, boardKey) {
    var x = w / 2;
    var y1 = h * 0.36;
    var y2 = h * 0.64;
    var vTop = edgeSign(boardKey + ":5:vtop");
    var vBot = edgeSign(boardKey + ":5:vbot");
    var hLeft = edgeSign(boardKey + ":5:hleft");
    var hRight = edgeSign(boardKey + ":5:hright");
    var topLeft = "M0,0L" + x.toFixed(1) + ",0" +
      tabEdge(x, 0, x, y1, -vTop) +
      tabEdge(x, y1, 0, y1, -hLeft) +
      "L0,0Z";
    var topRight = "M" + x.toFixed(1) + ",0L" + w.toFixed(1) + ",0L" + w.toFixed(1) + "," + y1.toFixed(1) +
      tabEdge(w, y1, x, y1, -hRight) +
      tabEdge(x, y1, x, 0, vTop) + "Z";
    var hLeft2 = edgeSign(boardKey + ":5:hleft2");
    var hRight2 = edgeSign(boardKey + ":5:hright2");
    var middle = "M0," + y1.toFixed(1) +
      tabEdge(0, y1, x, y1, hLeft) +
      tabEdge(x, y1, w, y1, hRight) +
      "L" + w.toFixed(1) + "," + y2.toFixed(1) +
      tabEdge(w, y2, x, y2, -hRight2) +
      tabEdge(x, y2, 0, y2, -hLeft2) +
      "Z";
    var bottomLeft = "M0," + y2.toFixed(1) +
      tabEdge(0, y2, x, y2, hLeft2) +
      tabEdge(x, y2, x, h, -vBot) +
      "L" + x.toFixed(1) + "," + h.toFixed(1) + "L0," + h.toFixed(1) + "Z";
    var bottomRight = "M" + x.toFixed(1) + "," + y2.toFixed(1) +
      tabEdge(x, y2, w, y2, hRight2) +
      "L" + w.toFixed(1) + "," + h.toFixed(1) + "L" + x.toFixed(1) + "," + h.toFixed(1) +
      tabEdge(x, h, x, y2, vBot) + "Z";
    return [topLeft, topRight, middle, bottomLeft, bottomRight];
  }

  function jigsawSvg(picture, grid, state, boardKey) {
    var w = 941;
    var h = 1672;
    var idBase = "jig-" + String(boardKey || "board").replace(/[^a-zA-Z0-9_-]/g, "");
    var openMask = "";
    var closedMask = "";
    var outlines = "";
    var i;
    var five = grid.size === 5 ? fivePiecePaths(w, h, String(boardKey || "board")) : null;
    for (i = 0; i < grid.size; i += 1) {
      var col = i % grid.cols;
      var row = Math.floor(i / grid.cols);
      var d = five ? five[i] : piecePath(col, row, grid.cols, grid.rows, w, h, String(boardKey || "board"));
      var path = '<path d="' + d + '"/>';
      if (state.open[i]) openMask += path;
      else closedMask += path;
      outlines += '<path d="' + d + '" fill="none" stroke="#E5B94F" stroke-width="3.2" stroke-linejoin="round"/>';
    }
    return '<svg class="mosaic-cover jigsaw" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      "<defs>" +
      '<mask id="' + idBase + '-open"><rect width="' + w + '" height="' + h + '" fill="black"/>' + openMask.replace(/<path /g, '<path fill="white" ') + "</mask>" +
      '<mask id="' + idBase + '-closed"><rect width="' + w + '" height="' + h + '" fill="black"/>' + closedMask.replace(/<path /g, '<path fill="white" ') + "</mask>" +
      "</defs>" +
      '<image href="' + escapeAttr(picture.image) + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid slice" mask="url(#' + idBase + '-open)"/>' +
      '<image href="' + CONCEALED_PUZZLE + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid meet" mask="url(#' + idBase + '-closed)"/>' +
      outlines +
      '<rect x="8" y="8" width="' + (w - 16) + '" height="' + (h - 16) + '" fill="none" stroke="#E5B94F" stroke-width="5"/>' +
      "</svg>";
  }

  function coverSvg(picture, grid, state) {
    var w = picture.imageWidth || 1600;
    var h = picture.imageHeight || 900;
    var holes = "";
    var i;
    for (i = 0; i < grid.size; i += 1) {
      if (!state.open[i]) continue;
      var col = i % grid.cols;
      var row = Math.floor(i / grid.cols);
      var x = (col * w / grid.cols).toFixed(3);
      var y = (row * h / grid.rows).toFixed(3);
      var tw = (w / grid.cols).toFixed(3);
      var th = (h / grid.rows).toFixed(3);
      holes += '<rect x="' + x + '" y="' + y + '" width="' + tw + '" height="' + th + '" fill="black"/>';
    }
    var sleepers = "";
    for (i = 0; i < 18; i += 1) {
      var sx = 40 + i * 90;
      sleepers += '<line x1="' + sx + '" y1="' + (h * 0.78) + '" x2="' + (sx + 36) + '" y2="' + (h * 0.86) + '"/>';
    }
    return '<svg class="mosaic-cover" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" font-family="Hiragino Sans, Noto Sans JP, Segoe UI, sans-serif">' +
      "<defs><mask id=\"turbo-cover-mask\"><rect width=\"" + w + '" height="' + h + '" fill="white"/>' +
      holes + "</mask></defs>" +
      '<g mask="url(#turbo-cover-mask)">' +
      '<rect width="' + w + '" height="' + h + '" fill="#123e3a"/>' +
      '<g fill="none" stroke="#d7efe8" stroke-width="3" opacity="0.28">' +
      '<path d="M0 ' + (h * 0.8) + " H" + w + '"/>' +
      '<path d="M0 ' + (h * 0.84) + " H" + w + '"/>' +
      sleepers + "</g>" +
      '<text x="50%" y="44%" text-anchor="middle" fill="#f4fbf8" font-size="86" font-weight="800" letter-spacing="6">TURBO ADVENTURES</text>' +
      '<text x="50%" y="56%" text-anchor="middle" fill="#f0d78c" font-size="52" font-weight="700" letter-spacing="1">Discover Your World</text>' +
      "</g></svg>";
  }

  function mosaicMarkup(picture, grid, state, size, key) {
    var tiles = "";
    var i;
    for (i = 0; i < grid.size; i += 1) {
      var hidden = !state.open[i];
      tiles += '<span class="mosaic-tile' + (hidden ? " is-hidden" : " is-open") + '" data-tile="' + i + '"></span>';
    }
    return '<div class="mosaic puzzle-frame" data-level="' + size + '" data-board="' + escapeAttr(key || size) + '" data-open="' + state.count + '" style="' +
      "--scene-w:941;--scene-h:1672;--cols:" + grid.cols + ";--rows:" + grid.rows + '">' +
      '<img class="mosaic-scene" alt="' + escapeAttr(t("puzzleAlt")) + '" src="' + escapeAttr(picture.image) + '" width="' +
      (picture.imageWidth || 1600) + '" height="' + (picture.imageHeight || 900) + '">' +
      '<div class="mosaic-tiles">' + tiles + "</div>" +
      jigsawSvg(picture, grid, state, key || size) +
      "</div>";
  }

  function mosaic(size, openCount, key) {
    var picture = art(size, key);
    var grid = global.TURBO_RAILWAY_MOSAIC.layout(size);
    if (!picture || !grid) return "";
    var state = global.TURBO_RAILWAY_MOSAIC.revealedTiles(size, openCount, key);
    return mosaicMarkup(picture, grid, state, size, key);
  }

  function seasonalPicture(size) {
    var active = global.TURBO_PUZZLE_ACTIVE || {};
    var level = active.levels && active.levels[String(size)];
    if (level && level.image) return level;
    if (active.image) return active;
    var config = global.TURBO_PUZZLE_CONFIG;
    if (config && config.image) return config;
    return null;
  }

  var CATEGORY_MOSAIC_KEY = "turbo.categoryMosaic.v1";

  function categoryOrder(categoryId, size, key) {
    var storeKey = categoryId + ":" + (key || size);
    var data = { version: 1, orders: {} };
    try {
      var parsed = JSON.parse(localStorage.getItem(CATEGORY_MOSAIC_KEY) || "");
      if (parsed && parsed.orders) data = parsed;
    } catch (error) {}
    data.orders = data.orders || {};
    var saved = data.orders[storeKey];
    if (saved && saved.length === size) return saved.slice();
    var order = [];
    var i;
    for (i = 0; i < size; i += 1) order.push(i);
    for (i = size - 1; i > 0; i -= 1) {
      var swap = Math.floor(Math.random() * (i + 1));
      var hold = order[i];
      order[i] = order[swap];
      order[swap] = hold;
    }
    data.orders[storeKey] = order;
    try { localStorage.setItem(CATEGORY_MOSAIC_KEY, JSON.stringify(data)); } catch (error) {}
    return order.slice();
  }

  function displayMosaic(categoryId, size, openCount, key) {
    var picture = categoryArt(categoryId) || seasonalPicture(size);
    var grid = global.TURBO_RAILWAY_MOSAIC && global.TURBO_RAILWAY_MOSAIC.layout(size);
    if (!picture || !grid) return "";
    var order = categoryOrder(categoryId, grid.size, key);
    var n = openCount;
    if (n < 0) n = 0;
    if (n > order.length) n = order.length;
    var state = { open: {}, count: n };
    var i;
    for (i = 0; i < n; i += 1) state.open[order[i]] = true;
    return mosaicMarkup(picture, grid, state, size, categoryId + ":" + (key || size));
  }

  function revealStore() {
    try {
      var data = JSON.parse(localStorage.getItem(REVEAL_KEY) || "");
      if (!data || typeof data.seen !== "object") return { version: 1, seen: {} };
      return data;
    } catch (error) {
      return { version: 1, seen: {} };
    }
  }

  function savedReveal(size, picture) {
    var seen = revealStore().seen;
    var row = seen[String(size)];
    if (row && row.image) return row;
    row = picture && seen[picture.image];
    return row && row.image ? row : null;
  }

  function rememberReveal(size, image, width, height) {
    var data = revealStore();
    data.seen[String(size)] = {
      image: image,
      imageWidth: width || 1600,
      imageHeight: height || 900
    };
    localStorage.setItem(REVEAL_KEY, JSON.stringify(data));
  }

  function offeredReveal(picture) {
    if (!picture) return null;
    if (picture.revealImage) {
      return {
        image: picture.revealImage,
        imageWidth: picture.revealImageWidth || picture.imageWidth || 1600,
        imageHeight: picture.revealImageHeight || picture.imageHeight || 900
      };
    }
    var active = global.TURBO_PUZZLE_ACTIVE || {};
    if (active.levels) return null;
    if (active.image && picture.image === active.image) {
      if (!active.revealImage) return null;
      return {
        image: active.revealImage,
        imageWidth: active.revealImageWidth || picture.imageWidth || 1600,
        imageHeight: active.revealImageHeight || picture.imageHeight || 900
      };
    }
    return null;
  }

  function fullImage(size, key) {
    var picture = art(size, key);
    if (!picture) return "";
    var shown = picture;
    var button = "";
    if (size) {
      var saved = savedReveal(key || size, picture);
      var offer = offeredReveal(picture);
      if (saved) shown = saved;
      else if (offer) {
        button = '<button type="button" class="reveal-final" data-reveal-final data-level="' +
        escapeAttr(key || size) + '" data-base="' + escapeAttr(picture.image) + '" data-reveal="' + escapeAttr(offer.image) +
          '" data-width="' + offer.imageWidth + '" data-height="' + offer.imageHeight + '">' +
          t("revealFinal") + "</button>";
      }
    }
    return '<div class="puzzle-finished">' +
      '<div class="puzzle-complete" data-completed-level="' + escapeAttr(key || size) + '" style="' + frameVars(shown) + '">' +
      '<button type="button" class="puzzle-zoom" data-zoom="' + escapeAttr(shown.image) + '">' +
      '<img alt="' + escapeAttr(t("puzzleAlt")) + '" src="' + escapeAttr(shown.image) + '" width="' +
      (shown.imageWidth || 1600) + '" height="' + (shown.imageHeight || 900) + '"></button>' +
      "</div>" + button +
      '<button type="button" class="btn btn-ghost" data-save-image="' + escapeAttr(shown.image) + '">' +
      t("saveImage") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-share-image="' + escapeAttr(shown.image) + '">' +
      t("shareImage") + "</button></div>";
  }

  function noteCompletion(beforeCount, afterCount, category) {
    var cat = category || "railway";
    var reward = global.TURBO_PUZZLE_REWARD;
    var mosaicApi = global.TURBO_RAILWAY_MOSAIC;
    var puzzle = global.TURBO_CATEGORY_PUZZLE || global.TURBO_RAILWAY_PUZZLE;
    if (!reward || !puzzle) return;
    // Railway keeps the mosaic celebration. Other categories advance puzzle
    // counts in the collection; their own mosaic art can plug in later.
    if (cat !== "railway" || !mosaicApi) return;
    var before = puzzle.completedSizes(beforeCount);
    var after = puzzle.completedSizes(afterCount);
    var seen = {};
    before.forEach(function (record) {
      seen[record.key || String(record.size || record)] = true;
    });
    after.forEach(function (record) {
      var size = record.size || record;
      var key = record.key || String(size);
      if (seen[key]) return;
      if (!mosaicApi.pictureFor(size, key)) mosaicApi.assign(size, key);
      var picture = mosaicApi.pictureFor(size, key);
      if (!picture) return;
      reward.enqueue({
        id: "railway-" + key,
        category: "railway",
        image: picture.image,
        wallpaper: picture.wallpaper || "",
        fireworks: picture.celebration === "fireworks" || picture.merchantSponsored === true,
        merchantWebsite: picture.merchantWebsite || ""
      });
    });
    if (root && !root.hidden) reward.present();
  }

  function names(category, emptyKey) {
    var rows = global.TURBO_COLLECTION.list(category);
    if (!rows.length) {
      return "<p>" + t(emptyKey || "railwayEmpty") + "</p>";
    }
    return "<ul>" + rows.map(function (row) {
      return "<li>" + placeName(category, row.id, row.detail) + "</li>";
    }).join("") + "</ul>";
  }

  function categoryProgressLine(cat) {
    var puzzle = global.TURBO_CATEGORY_PUZZLE || global.TURBO_RAILWAY_PUZZLE;
    var progress = puzzle.progressFor(cat.id);
    var count = global.TURBO_COLLECTION.list(cat.id).length;
    return "<p class=\"collection-line\"><strong>" + t(cat.headingKey) + "</strong> " +
      (progress.finished
        ? t(cat.doneKey)
        : t(cat.progressKey, { pieces: progress.pieces, need: progress.needed, count: count })) +
      "</p>" +
      names(cat.id, cat.emptyKey);
  }

  function publicCategories() {
    if (global.TURBO_DISCOVERY_CATEGORIES) {
      return TURBO_DISCOVERY_CATEGORIES.public.filter(function (cat) {
        return cat.puzzle;
      });
    }
    return [
      { id: "railway", headingKey: "railwayHeading", progressKey: "railwayProgress", doneKey: "railwayDone", emptyKey: "railwayEmpty" },
      { id: "airport", headingKey: "airportHeading", progressKey: "airportProgress", doneKey: "airportDone", emptyKey: "airportEmpty" },
      { id: "cultural", headingKey: "culturalHeading", progressKey: "culturalProgress", doneKey: "culturalDone", emptyKey: "culturalEmpty" },
      { id: "scenic", headingKey: "scenicHeading", progressKey: "scenicProgress", doneKey: "scenicDone", emptyKey: "scenicEmpty" }
    ];
  }

  function demoVisits() {
    var data;
    try { data = JSON.parse(localStorage.getItem("turbo.demoMerchantRewards.v1") || ""); } catch (error) { data = null; }
    var visits = data && data.visits ? data.visits : {};
    var ids = Object.keys(visits).filter(function (id) { return visits[id] && visits[id].character; });
    if (!ids.length) return "";
    var en = (document.documentElement.lang || "ja").toLowerCase() === "en";
    return "<h2>" + (en ? "Demonstration visits" : "見本の来店") + "</h2><ul>" + ids.map(function (id) {
      var visit = visits[id];
      var name = visit.name ? (en ? visit.name.en : visit.name.ja) : visit.character;
      var shop = visit.shop ? (en ? visit.shop.en : visit.shop.ja) : "";
      return "<li><img alt=\"\" src=\"" + visit.file + "\" style=\"width:48px;height:48px;object-fit:contain;vertical-align:middle\"> " +
        name + (shop ? " · " + shop : "") + (en ? " · demo visit" : " · 見本の来店") + "</li>";
    }).join("") + "</ul>";
  }

  function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || ""); } catch (error) { return null; }
  }

  function characterCount() {
    var data = readJson("turbo.playerInventory.v1");
    return data && data.ids ? data.ids.length : 0;
  }

  function creationCount() {
    var data = readJson("tas.playScene.v1");
    var layers = data && data.scene && data.scene.layers;
    return layers && layers.length ? 1 : 0;
  }

  function puzzleCount() {
    var stations = global.TURBO_COLLECTION.list("railway").length;
    return global.TURBO_RAILWAY_PUZZLE.completedSizes(stations).length;
  }

  function merchantPuzzleRecords() {
    var module = global.TURBO_MERCHANT_PUZZLE;
    return module ? module.list() : [];
  }

  function merchantPuzzleName(record) {
    var en = global.TURBO_I18N.lang() === "en";
    var shop = (record.shopName && (en ? record.shopName.en || record.shopName.ja : record.shopName.ja || record.shopName.en)) || record.merchantId;
    var edition = record.editionName && (en ? record.editionName.en || record.editionName.ja : record.editionName.ja || record.editionName.en);
    return edition ? shop + " · " + edition : shop;
  }

  function merchantPuzzleCard(record) {
    var en = global.TURBO_I18N.lang() === "en";
    var module = global.TURBO_MERCHANT_PUZZLE;
    var count = module.pieces(record);
    var done = module.isComplete(record);
    var picture = { image: record.image, imageWidth: record.imageWidth || 941, imageHeight: record.imageHeight || 1672 };
    var key = "merchant-" + record.merchantId + "-" + record.editionId;
    var title = "<h3 class=\"merchant-puzzle-title\">" + escapeAttr(merchantPuzzleName(record)).replace(/</g, "&lt;") + "</h3>";
    var line = "<p class=\"collection-line\">" + (done
      ? (en ? "Complete! 5 / 5 pieces" : "完成！ 5 / 5 ピース")
      : (en ? "Pieces " + count + " / 5. One new piece each day you visit." : "ピース " + count + " / 5。来店した日ごとに1ピース増えます。")) + "</p>";
    if (done) {
      return "<section class=\"merchant-puzzle is-complete\" data-merchant-puzzle=\"" + escapeAttr(key) + "\">" + title +
        '<div class="puzzle-finished"><div class="puzzle-complete" style="' + frameVars(picture) + '">' +
        '<button type="button" class="puzzle-zoom" data-zoom="' + escapeAttr(record.image) + '">' +
        '<img alt="' + escapeAttr(t("puzzleAlt")) + '" src="' + escapeAttr(record.image) + '" width="941" height="1672"></button></div>' +
        '<button type="button" class="btn btn-ghost" data-save-image="' + escapeAttr(record.image) + '">' + t("saveImage") + "</button>" +
        '<button type="button" class="btn btn-ghost" data-share-image="' + escapeAttr(record.image) + '">' + t("shareImage") + "</button></div>" +
        line + "</section>";
    }
    var grid = global.TURBO_RAILWAY_MOSAIC && global.TURBO_RAILWAY_MOSAIC.layout(5);
    if (!grid || grid.size !== 5 || !global.TURBO_JIGSAW) return "<section class=\"merchant-puzzle\">" + title + line + "</section>";
    var open = {};
    global.TURBO_JIGSAW.pieces(count).forEach(function (piece) { if (piece.revealed) open[piece.index] = true; });
    return "<section class=\"merchant-puzzle\" data-merchant-puzzle=\"" + escapeAttr(key) + "\">" + title +
      mosaicMarkup(picture, grid, { open: open, count: count }, 5, key) + line + "</section>";
  }

  function merchantPuzzlesHtml() {
    var en = global.TURBO_I18N.lang() === "en";
    var rows = merchantPuzzleRecords();
    if (!rows.length) return "";
    return "<h2>" + (en ? "Shop puzzles" : "お店のパズル") + "</h2>" +
      "<div class=\"merchant-puzzles\">" + rows.map(merchantPuzzleCard).join("") + "</div>";
  }

  function menuItems() {
    var en = global.TURBO_I18N.lang() === "en";
    return [
      { id: "stations", icon: "🚃", label: en ? "My Railway Puzzles" : "マイ鉄道パズル", count: global.TURBO_COLLECTION.list("railway").length },
      { id: "airports", icon: "✈️", label: en ? "My Airport Puzzles" : "マイ空港パズル", count: global.TURBO_COLLECTION.list("airport").length },
      { id: "cultural", icon: "🏯", label: en ? "My Culture & History Puzzles" : "マイ文化・歴史パズル", count: global.TURBO_COLLECTION.list("cultural").length },
      { id: "discoveries", icon: "🏞️", label: en ? "My Discovery Puzzles" : "マイ発見パズル", count: global.TURBO_COLLECTION.list("scenic").length + global.TURBO_COLLECTION.list("sabah").length },
      { id: "merchants", icon: "🏪", label: en ? "Shop collection" : "店舗コレクション", count: global.TURBO_COLLECTION.list("merchant").length + merchantPuzzleRecords().length },
      { id: "characters", icon: "🐢", label: en ? "Characters" : "キャラクター", count: characterCount() },
      { id: "puzzles", icon: "🧩", label: en ? "My Railway Puzzles" : "マイ鉄道パズル", count: puzzleCount() },
      { id: "creations", icon: "🎨", label: en ? "My Artwork" : "マイ作品", count: creationCount() }
    ];
  }

  function emptyLine(text) {
    return "<p class=\"collection-empty\">" + text + "</p>";
  }

  function thumbRow(done, savedArt) {
    return done.map(function (record) {
      var size = record.size || record;
      var key = record.key || size;
      var picture = savedArt ? art(size, key) : seasonalPicture(size);
      if (!picture || !picture.image) return "";
      return '<button type="button" class="puzzle-thumb" data-zoom="' + escapeAttr(picture.image) + '">' +
        '<img alt="' + escapeAttr(t("puzzleAlt")) + '" src="' + escapeAttr(picture.image) + '"></button>';
    }).join("");
  }

  function railwayPuzzlePanel() {
    var progress = global.TURBO_RAILWAY_PUZZLE.progress();
    var stations = global.TURBO_COLLECTION.list("railway").length;
    var done = global.TURBO_RAILWAY_PUZZLE.completedSizes(stations);
    var picture = art(progress.needed, progress.key);
    var completedHtml = done.map(function (record) {
      return fullImage(record.size || record, record.key);
    }).join("");
    var thumbs = thumbRow(done, true);
    return '<p class="collection-line">' + t("stampsCollected", { n: stations }) + "</p>" +
      mosaic(progress.needed, progress.pieces, progress.key) +
      '<p class="collection-line">' + t("railwayProgress", { pieces: progress.pieces, need: progress.needed, count: stations }) + "</p>" +
      (picture && picture.temporary ? "<p class=\"collection-note\">" + t("placeholderNote") + "</p>" : "") +
      (thumbs ? "<h2>" + t("completedHeading") + "</h2><div class=\"puzzle-thumbs\">" + thumbs + "</div>" : "") +
      completedHtml +
      '<p><button type="button" class="collection-history" data-show-visits="railway">' + t("viewStations") + "</button></p>";
  }

  function countPuzzlePanel(categoryId, headingKey) {
    var puzzle = global.TURBO_CATEGORY_PUZZLE;
    if (!puzzle || !global.TURBO_RAILWAY_MOSAIC) {
      return "<p class=\"collection-note\">" + t(headingKey) + "</p>";
    }
    var progress = puzzle.progressFor(categoryId);
    var count = progress.collected;
    var done = puzzle.completedSizes(count);
    var thumbs = thumbRow(done, false);
    var board = displayMosaic(categoryId, progress.needed, progress.pieces, progress.key);
    return (headingKey === "culturalHeading" ? "<h2>" + t(headingKey) + "</h2>" : "") +
      '<p class="collection-line">' + t("stampsCollected", { n: count }) + "</p>" +
      board +
      '<p class="collection-line">' + t("railwayProgress", { pieces: progress.pieces, need: progress.needed, count: count }) + "</p>" +
      (thumbs ? "<div class=\"puzzle-thumbs\">" + thumbs + "</div>" : "");
  }

  function visitBlock(id) {
    if (id === "railway") return names("railway", "railwayEmpty");
    if (id === "airport") return names("airport", "airportEmpty");
    if (id === "cultural") return names("cultural", "culturalEmpty");
    return names("scenic", "scenicEmpty") + "<h2>Sabah</h2>" + names("sabah", "scenicEmpty");
  }

  function detailHtml(id) {
    var en = global.TURBO_I18N.lang() === "en";
    if (visitView && (id === "stations" || id === "airports" || id === "discoveries" || id === "cultural" || id === "puzzles")) {
      return '<p><button type="button" class="collection-history" data-hide-visits>' + t("backToPuzzle") + "</button></p>" +
        visitBlock(visitView);
    }
    if (id === "stations" || id === "puzzles") return railwayPuzzlePanel();
    if (id === "airports") {
      return countPuzzlePanel("airport", "myAirportPuzzles") +
        '<p><button type="button" class="collection-history" data-show-visits="airport">' + t("viewAirports") + "</button></p>";
    }
    if (id === "cultural") {
      return countPuzzlePanel("cultural", "myCulturePuzzles") +
        '<p><button type="button" class="collection-history" data-show-visits="cultural">' + t("viewCultural") + "</button></p>";
    }
    if (id === "discoveries") {
      return countPuzzlePanel("scenic", "myDiscoveryPuzzles") +
        '<p><button type="button" class="collection-history" data-show-visits="discoveries">' + t("viewDiscoveries") + "</button></p>";
    }
    if (id === "merchants") {
      var stickerHost = "<div data-merchant-stickers></div>";
      var places = global.TURBO_COLLECTION.list("merchant").length
        ? names("merchant")
        : emptyLine(en
          ? "Let's collect shop friends! A shop's own sticker comes from its QR."
          : "お店の仲間を集めよう！店のステッカーは、そのお店のQRから受け取ろう。") +
          '<p><a class="collection-next" href="' + (en ? "/en/shops/" : "/shops/") + '">' +
          (en ? "Find a shop!" : "お店を見に行こう！") + "</a></p>";
      return places + stickerHost + merchantPuzzlesHtml();
    }
    if (id === "characters") {
      return characterCount()
        ? "<div data-player-album></div>"
        : emptyLine(en
          ? "Let's meet some characters! Friends from your adventures will line up here."
          : "仲間を集めよう！冒険で出会ったキャラクターが、ここに並びます。") +
          '<p><a class="collection-next" href="' + (en ? "/map/index-en.html?map=turbo" : "/map/?map=turbo") + '">🗺️ ' +
          (en ? "Let's go on an adventure!" : "冒険に出かける") + "</a></p>";
    }
    return artworkGallery(en);
  }

  function artworkGallery(en) {
    var scene = readJson("tas.playScene.v1");
    var layers = scene && scene.scene && scene.scene.layers;
    var saved = layers && layers.length ? [scene.scene.name || (en ? "My picture" : "マイ作品")] : [];
    var slots = Math.max(4, saved.length);
    var frames = "";
    var i;
    for (i = 0; i < slots; i += 1) {
      if (saved[i]) {
        frames += '<div class="art-frame is-filled"><span>' + escapeAttr(saved[i]) + "</span></div>";
      } else {
        frames += '<div class="art-frame"></div>';
      }
    }
    var href = en ? "/create/index-en.html" : "/create/";
    var lead = en
      ? "Welcome to your very own little art gallery!"
      : "ここは、あなただけの小さな美術館！";
    var invite = en
      ? "Let's create your first masterpiece with your favorite characters!"
      : "お気に入りのキャラクターを使って、最初の作品をつくってみましょう！";
    var button = en ? "🎨 Let's Create!" : "🎨 さっそくつくってみよう！";
    return '<p class="art-subtitle">' + lead + "</p>" +
      (saved.length ? "" : '<p class="art-invite">' + invite + "</p>") +
      '<div class="art-gallery"><div class="art-grid">' + frames + "</div>" +
      '<a class="art-create" href="' + href + '">' + button + "</a></div>";
  }

  function paint() {
    var body = root.querySelector("[data-collection-body]");
    if (!openCategory) {
      body.innerHTML = "<div class=\"collection-menu\">" + menuItems().map(function (item) {
        return "<button type=\"button\" data-open-category=\"" + item.id + "\">" +
          "<span>" + item.icon + " " + item.label + "</span><strong>" + item.count + "</strong></button>";
      }).join("") + "</div>";
      return;
    }
    var current = menuItems().filter(function (item) { return item.id === openCategory; })[0];
    var heading = current.icon + " " + current.label;
    if (openCategory === "stations" || openCategory === "puzzles") heading = t("myRailwayPuzzles");
    if (openCategory === "airports") heading = t("myAirportPuzzles");
    if (openCategory === "discoveries") heading = t("myDiscoveryPuzzles");
    if (openCategory === "cultural") heading = t("myCulturePuzzles");
    body.innerHTML = "<button type=\"button\" class=\"collection-back\" data-collection-menu>" +
      (global.TURBO_I18N.lang() === "en" ? "← Back to My Collection" : "← マイコレクションに戻る") +
      "</button><h2 class=\"collection-puzzle-title\">" + heading + "</h2>" + detailHtml(openCategory);
    root.scrollTop = 0;
    var album = body.querySelector("[data-player-album]");
    if (album && global.TURBO_STICKER_ALBUM) {
      global.TURBO_STICKER_ALBUM.render(album, { source: "player", heading: "", collectedOnly: true });
    }
    var stickers = body.querySelector("[data-merchant-stickers]");
    if (stickers && global.TURBO_STICKER_ALBUM) {
      global.TURBO_STICKER_ALBUM.render(stickers, { source: "merchant", heading: global.TURBO_I18N.lang() === "en" ? "Shop stickers" : "お店のステッカー" });
    }
  }

  function show() {
    if (!root) return;
    paint();
    root.hidden = false;
    document.body.classList.add("overlay-open");
    function presentNext() {
      if (global.TURBO_PUZZLE_REWARD) global.TURBO_PUZZLE_REWARD.present();
    }
    if (global.TURBO_MERCHANT_PUZZLE) global.TURBO_MERCHANT_PUZZLE.syncCelebrations().then(presentNext, presentNext);
    else presentNext();
  }

  function hide() {
    if (!root) return;
    root.hidden = true;
    document.body.classList.remove("overlay-open");
  }

  function sync() {
    if (location.hash === "#collection") show();
    else hide();
  }

  function open() {
    if (location.hash !== "#collection") {
      history.pushState({ turbo: "collection" }, "", "?map=turbo#collection");
    }
    show();
  }

  function close() {
    if (history.state && history.state.turbo === "collection") {
      history.back();
      return;
    }
    if (location.hash === "#collection") {
      history.replaceState({ turbo: "map" }, "", "?map=turbo");
    }
    hide();
  }

  function init() {
    var mapApp = document.getElementById("map-app");
    if (!mapApp || document.getElementById("collection-view")) return;

    root = document.createElement("section");
    root.id = "collection-view";
    root.className = "overlay-view collection-view";
    root.hidden = true;
    root.innerHTML =
      '<header class="overlay-header"><button type="button" class="btn btn-back" data-collection-close>' +
      t("collectionClose") + '</button><h2 class="overlay-title">' + t("collectionTitle") + "</h2></header>" +
      '<div class="collection-body" data-collection-body></div>' +
      (location.search.indexOf("test=1") >= 0
        ? '<p class="collection-reset"><button type="button" class="btn btn-ghost" data-collection-reset>' +
          t("resetTest") + "</button></p>"
        : "");
    mapApp.appendChild(root);
    if (global.TURBO_PUZZLE_REWARD) global.TURBO_PUZZLE_REWARD.mount();
    var viewer = document.createElement("section");
    viewer.id = "image-view";
    viewer.className = "image-view";
    viewer.hidden = true;
    document.body.appendChild(viewer);

    root.querySelector("[data-collection-close]").addEventListener("click", close);
    root.addEventListener("click", function (event) {
      var menu = event.target.closest("[data-collection-menu]");
      if (menu && root.contains(menu)) {
        openCategory = "";
        visitView = "";
        paint();
        return;
      }
      var showVisits = event.target.closest("[data-show-visits]");
      if (showVisits && root.contains(showVisits)) {
        visitView = showVisits.getAttribute("data-show-visits");
        paint();
        return;
      }
      var hideVisits = event.target.closest("[data-hide-visits]");
      if (hideVisits && root.contains(hideVisits)) {
        visitView = "";
        paint();
        return;
      }
      var category = event.target.closest("[data-open-category]");
      if (category && root.contains(category)) {
        openCategory = category.getAttribute("data-open-category");
        visitView = "";
        paint();
        return;
      }
      var zoom = event.target.closest("[data-zoom]");
      if (zoom && root.contains(zoom)) {
        var viewer = document.getElementById("image-view");
        viewer.hidden = false;
        viewer.innerHTML = '<button type="button" data-close-view>' + t("backCollection") +
          '</button><img alt="" src="' + escapeAttr(zoom.getAttribute("data-zoom")) + '">';
        viewer.querySelector("[data-close-view]").addEventListener("click", function () {
          viewer.hidden = true;
        });
        return;
      }
      var saveImage = event.target.closest("[data-save-image]");
      if (saveImage && root.contains(saveImage)) {
        if (global.TURBO_PUZZLE_REWARD) {
          global.TURBO_PUZZLE_REWARD.save(saveImage.getAttribute("data-save-image"), "turbo-puzzle.jpg");
        }
        return;
      }
      var share = event.target.closest("[data-share-image]");
      if (share && root.contains(share)) {
        if (global.TURBO_PUZZLE_REWARD) {
          global.TURBO_PUZZLE_REWARD.share(share.getAttribute("data-share-image"), "turbo-puzzle.jpg");
        }
        return;
      }
      var button = event.target.closest("[data-reveal-final]");
      if (!button || !root.contains(button)) return;
      rememberReveal(
        button.getAttribute("data-level"),
        button.getAttribute("data-reveal"),
        Number(button.getAttribute("data-width")),
        Number(button.getAttribute("data-height"))
      );
      paint();
    });
    document.addEventListener("turbo-route", sync);
    sync();
    var reset = root.querySelector("[data-collection-reset]");
    if (reset) reset.addEventListener("click", function () {
      global.TURBO_COLLECTION.clearAll();
      localStorage.removeItem(REVEAL_KEY);
      if (global.TURBO_PUZZLE_REWARD) localStorage.removeItem(global.TURBO_PUZZLE_REWARD.key);
      paint();
      var status = document.getElementById("gps-checkin-status");
      if (status) {
        status.hidden = false;
        status.textContent = t("resetDone");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  global.TURBO_COLLECTION_SCREEN = { open: open, paint: paint, noteCompletion: noteCompletion };
})(window);
