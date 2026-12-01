(function () {
  /* Mobile Creative Game starter prototype.
     Scene editing reuses TASEditor.mountPlay. Discovery/welcome stays in this page
     only and does not change the editor engine. */

  var onLocalAdmin = location.hostname === "127.0.0.1" && location.port === "8770";
  if (onLocalAdmin && location.search.indexOf("creatorTest=1") !== -1) {
    window.TURBO_CREATOR_TEST = true;
    window.TURBO_CREATOR_ASSET_BASE = "/masters/";
  }
  const creatorTest = !!window.TURBO_CREATOR_TEST;
  const pageMode = creatorTest ? "studio" : (new URLSearchParams(location.search).get("mode") || "");
  const demoMode = pageMode === "demo";
  const collectionMode = pageMode === "collection";
  const DRAFT_KEY = creatorTest ? "tas.creatorTestScene.v1" : (demoMode ? "turbo.demoScene.v1" : "tas.playScene.v1");
  const demoArt = {};
  const demoBg = {};
  const WELCOME_KEY = "tas.playWelcome.v1";
  const STARTER_BACKGROUND = "bg_performance_stage_wide";
  const STARTER_ARTWORK = ["turbo_selfie", "bubbles"];

  const choose = document.getElementById("play-choose");
  const arrange = document.getElementById("play-arrange");
  const welcome = document.getElementById("play-welcome");
  const grid = document.getElementById("play-grid");
  const arrangeButton = document.getElementById("play-arrange-btn");
  const backgroundNote = document.getElementById("play-bg-note");
  const tools = document.getElementById("play-tools");
  const selectedName = document.getElementById("play-selected-name");
  const status = document.getElementById("play-status");
  const preview = document.getElementById("play-preview");
  const previewImg = document.getElementById("play-preview-img");
  const previewName = document.getElementById("play-preview-name");
  const previewAdd = document.getElementById("play-preview-add");

  const state = {
    selectedLayerId: null,
    scene: {
      id: null,
      name: "My First Picture",
      format: "landscape",
      background: null,
      layers: []
    }
  };

  let toastTimer = 0;
  let lastPlaceId = "";
  let lastPlaceAt = 0;
  const undoStack = [];

  function notify(message) {
    status.hidden = false;
    status.textContent = message;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { status.hidden = true; }, 3200);
  }

  function remember() {
    undoStack.push(JSON.stringify({
      format: state.scene.format,
      layers: state.scene.layers,
      background: state.scene.background,
      selectedLayerId: state.selectedLayerId
    }));
    if (undoStack.length > 40) undoStack.shift();
  }

  function persist() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        scene: state.scene,
        selectedLayerId: state.selectedLayerId
      }));
    } catch (error) { /* Scene still works if storage is refused. */ }
  }

  function restoreDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY) || sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || !data.scene) return false;
      state.scene.name = String(data.scene.name || "My First Picture").slice(0, 80);
      state.scene.format = data.scene.format === "portrait" ? "portrait" : "landscape";
      state.scene.layers = [];
      state.scene.background = null;
      const background = data.scene.background;
      const backgroundAllowed = !!(background && allowedBackground(background.assetId));
      if (background && background.source === "catalogue" && backgroundAllowed && TAS.findBackground(background.assetId)) {
        state.scene.background = {
          source: "catalogue",
          assetId: background.assetId,
          focusX: TAS.clamp(background.focusX == null ? 50 : background.focusX, 0, 100),
          focusY: TAS.clamp(background.focusY == null ? 50 : background.focusY, 0, 100),
          scale: TAS.clamp(background.scale == null ? 1 : background.scale, 1, 3)
        };
      }
      (data.scene.layers || []).forEach(function (layer) {
        const artworkId = TAS.resolveArtworkId ? TAS.resolveArtworkId(layer.artworkId) : layer.artworkId;
        if (!allowedArtwork(artworkId)) return;
        const found = TAS.findArtwork(artworkId);
        if (!found || found.artwork.placeable === false) return;
        state.scene.layers.push({
          id: layer.id || TAS.uid(),
          artworkId: found.artwork.id,
          x: TAS.clamp(layer.x, -20, 120),
          y: TAS.clamp(layer.y, -20, 120),
          heightPct: TAS.clamp(layer.heightPct, 8, 140),
          flip: !!layer.flip,
          rotation: TAS.clamp(layer.rotation || 0, -18, 18),
          shadow: layer.shadow !== false
        });
      });
      if (data.selectedLayerId && state.scene.layers.some(function (layer) { return layer.id === data.selectedLayerId; })) {
        state.selectedLayerId = data.selectedLayerId;
      }
      return !!(state.scene.background || state.scene.layers.length);
    } catch (error) {
      return false;
    }
  }

  function layerById(id) {
    return state.scene.layers.find(function (layer) { return layer.id === id; }) || null;
  }

  function selectedLayer() {
    return layerById(state.selectedLayerId);
  }

  function copiesOf(artworkId) {
    return state.scene.layers.filter(function (layer) { return layer.artworkId === artworkId; }).length;
  }

  function placeableLayer(artworkId, x, y, heightPct) {
    const found = TAS.findArtwork(artworkId);
    if (!found) return null;
    return {
      id: TAS.uid(),
      artworkId: found.artwork.id,
      x: x,
      y: y,
      heightPct: heightPct,
      flip: false,
      rotation: 0,
      shadow: true
    };
  }

  function seedStarterComposition() {
    state.scene.format = "landscape";
    state.scene.name = "My First Picture";
    state.scene.background = {
      source: "catalogue",
      assetId: STARTER_BACKGROUND,
      focusX: 50,
      focusY: 46,
      scale: 1
    };
    const turbo = placeableLayer("turbo_selfie", 34, 70, 52);
    const bubbles = placeableLayer("bubbles", 70, 72, 56);
    state.scene.layers = [turbo, bubbles].filter(Boolean);
    state.selectedLayerId = bubbles ? bubbles.id : (turbo ? turbo.id : null);
    persist();
  }

  /* ----- Discovery welcome (not part of the scene editor) ----- */

  function welcomeSeen() {
    try {
      if (localStorage.getItem(WELCOME_KEY) === "1") return true;
    } catch (error) { /* treat as unseen */ }
    return false;
  }

  function markWelcomeSeen() {
    try { localStorage.setItem(WELCOME_KEY, "1"); } catch (error) { /* ignore */ }
  }

  function forceWelcomeReplay() {
    try {
      const params = new URLSearchParams(location.search);
      return params.get("welcome") === "1";
    } catch (error) {
      return false;
    }
  }

  function showWelcome() {
    choose.hidden = true;
    arrange.hidden = true;
    welcome.hidden = false;
    const found = TAS.findArtwork("bubbles");
    const img = document.getElementById("play-welcome-img");
    if (img && found) {
      img.src = TAS.thumbUrl ? TAS.thumbUrl(found.artwork.file) : TAS.fileUrl(found.artwork.file);
      img.alt = "Bubbles";
    }
  }

  function startFromWelcome() {
    markWelcomeSeen();
    welcome.hidden = true;
    seedStarterComposition();
    showArrange();
    notify("Drag Turbo and Bubbles to arrange your picture.");
  }

  /* ----- Choose / Arrange (scene editor UI) ----- */

  function paintFooter() {
    arrangeButton.textContent = ja()
      ? "シーンを並べよう！（" + state.scene.layers.length + "）"
      : "Arrange My Scene (" + state.scene.layers.length + ")";
    const background = state.scene.background && TAS.findBackground(state.scene.background.assetId);
    backgroundNote.textContent = background
      ? (ja() ? "背景" : "Stage")
      : (ja() ? "背景を選ぼう！" : "Choose a stage!");
    paintBgTools();
  }

  function paintBgTools() {
    const panel = document.getElementById("play-bg-tools");
    if (!panel) return;
    panel.hidden = !state.scene.background || !choose.hidden || !welcome.hidden;
  }

  function paintSelection() {
    const layer = selectedLayer();
    tools.hidden = !layer;
    paintBgTools();
    if (!layer) return;
    const found = TAS.findArtwork(layer.artworkId);
    selectedName.textContent = found ? found.character.name : "Character";
    const index = state.scene.layers.findIndex(function (item) { return item.id === layer.id; });
    const back = arrange.querySelector("[data-action='send-backward']");
    const forward = arrange.querySelector("[data-action='bring-forward']");
    if (back) back.disabled = index <= 0;
    if (forward) forward.disabled = index < 0 || index >= state.scene.layers.length - 1;
  }

  function ja() {
    return (document.documentElement.lang || "ja").toLowerCase() !== "en";
  }

  function allowedArtwork(id) {
    if (creatorTest) return true;
    if (demoMode) return !!demoArt[id];
    return ownedIds().indexOf(id) !== -1;
  }

  function allowedBackground(id) {
    if (creatorTest) return true;
    if (demoMode) return !!demoBg[id];
    return ownedIds().indexOf(id) !== -1;
  }

  function installDemo(config) {
    const originalUrl = TAS.fileUrl;
    TAS.fileUrl = function (file) {
      if (file && file.charAt(0) === "/") return file;
      return originalUrl(file);
    };
    (config.characters || []).forEach(function (item) {
      if (!item || !item.id || !item.file || item.file.indexOf("/media/create-demo/") !== 0) return;
      const artwork = {
        id: item.id,
        label: ja() ? (item.label || item.name) : (item.labelEn || item.label || item.nameEn || item.name),
        file: item.file,
        width: item.width || 1024,
        height: item.height || 1024,
        placeable: true,
        alpha: true
      };
      demoArt[item.id] = {
        character: { id: item.id, name: ja() ? item.name : (item.nameEn || item.name) },
        artwork: artwork
      };
    });
    (config.backgrounds || []).forEach(function (item) {
      if (!item || !item.id || !item.file || item.file.indexOf("/media/create-demo/") !== 0) return;
      demoBg[item.id] = {
        id: item.id,
        name: ja() ? item.name : (item.nameEn || item.name),
        file: item.file,
        width: item.width || 1600,
        height: item.height || 900,
        format: item.format || "landscape"
      };
    });
    const findArtwork = TAS.findArtwork;
    const findBackground = TAS.findBackground;
    TAS.findArtwork = function (id) {
      if (demoArt[id]) return demoArt[id];
      if (demoMode) return null;
      return findArtwork(id);
    };
    TAS.findBackground = function (id) {
      if (demoBg[id]) return demoBg[id];
      if (demoMode) return null;
      return findBackground(id);
    };
  }

  function ownedIds() {
    try {
      var data = JSON.parse(localStorage.getItem("turbo.playerInventory.v1") || "");
      return data && data.ids ? data.ids : [];
    } catch (error) {
      return [];
    }
  }

  function playerCards() {
    var owned = ownedIds();
    return testCards().filter(function (card) { return owned.indexOf(card.id) !== -1; });
  }

  function testCards() {
    const cards = [];
    (TAS.backgrounds || []).forEach(function (background) {
      cards.push({
        kind: "background",
        id: background.id,
        file: background.file,
        name: background.name,
        pose: "Background",
        current: !!(state.scene.background && state.scene.background.assetId === background.id)
      });
    });
    (TAS.characters || []).forEach(function (character) {
      (character.artworks || []).forEach(function (artwork) {
        if (artwork.placeable === false) return;
        cards.push({
          kind: "character",
          id: artwork.id,
          file: artwork.file,
          name: character.name,
          pose: artwork.label === character.name ? "" : artwork.label,
          current: false,
          added: copiesOf(artwork.id) > 0,
          count: copiesOf(artwork.id)
        });
      });
    });
    return cards;
  }

  function starterCards() {
    const cards = [];
    const background = TAS.findBackground(STARTER_BACKGROUND);
    if (background) {
      cards.push({
        kind: "background",
        id: background.id,
        file: background.file,
        name: "Stage",
        pose: "Background",
        current: !!(state.scene.background && state.scene.background.assetId === background.id)
      });
    }
    STARTER_ARTWORK.forEach(function (artworkId) {
      const found = TAS.findArtwork(artworkId);
      if (!found) return;
      cards.push({
        kind: "character",
        id: found.artwork.id,
        file: found.artwork.file,
        name: found.character.name,
        pose: found.artwork.label === found.character.name ? "" : found.artwork.label,
        current: false,
        added: copiesOf(found.artwork.id) > 0,
        count: copiesOf(found.artwork.id)
      });
    });
    return cards;
  }

  function cardShell(item) {
    const action = item.kind === "background" ? "use-background" : "add-artwork";
    const actionLabel = item.kind === "background"
      ? (item.current ? (ja() ? "使用中" : "Using this") : (ja() ? "この背景" : "Use this"))
      : (ja() ? "加える" : "Add to Scene");
    const badge = item.added
      ? '<span class="play-badge">' + (item.count > 1 ? "Added ×" + item.count : "Added") + "</span>"
      : "";
    const thumb = TAS.thumbUrl ? TAS.thumbUrl(item.file) : TAS.fileUrl(item.file);
    const full = TAS.fileUrl(item.file);
    return '<article class="play-card' + (item.kind === "background" ? " is-place" : "") + (item.current ? " is-current" : "") + (item.added ? " is-added" : "") + '" data-kind="' + item.kind + '" data-id="' + TAS.esc(item.id) + '">'
      + '<div class="play-figure">'
      + '<button type="button" class="play-pick" data-action="' + action + '" data-id="' + TAS.esc(item.id) + '" aria-label="' + TAS.esc(item.name) + '">'
      + '<img alt="" loading="lazy" decoding="async" src="' + TAS.esc(thumb) + '" data-full="' + TAS.esc(full) + '">'
      + "</button>"
      + '<button type="button" class="play-look" data-action="preview" data-kind="' + item.kind + '" data-id="' + TAS.esc(item.id) + '">' + (ja() ? "見る" : "See") + "</button>"
      + badge
      + "</div>"
      + '<p class="play-name">' + TAS.esc(item.name) + "</p>"
      + (item.pose ? '<p class="play-pose">' + TAS.esc(item.pose) + "</p>" : "")
      + '<button type="button" class="play-add" data-action="' + action + '" data-id="' + TAS.esc(item.id) + '">' + actionLabel + "</button>"
      + "</article>";
  }

  function demoCards() {
    const cards = [];
    Object.keys(demoBg).forEach(function (id) {
      const background = demoBg[id];
      cards.push({
        kind: "background",
        id: background.id,
        file: background.file,
        name: background.name,
        pose: ja() ? "背景" : "Background",
        current: !!(state.scene.background && state.scene.background.assetId === background.id)
      });
    });
    Object.keys(demoArt).forEach(function (id) {
      const found = demoArt[id];
      cards.push({
        kind: "character",
        id: found.artwork.id,
        file: found.artwork.file,
        name: found.character.name,
        pose: found.artwork.label,
        current: false,
        added: copiesOf(found.artwork.id) > 0,
        count: copiesOf(found.artwork.id)
      });
    });
    return cards;
  }

  function emptyPicker() {
    var frames = "";
    var i;
    for (i = 0; i < 4; i += 1) frames += '<div class="art-frame"></div>';
    var href = ja() ? "/map/?map=turbo" : "/map/index-en.html?map=turbo";
    var lead = ja() ? "お気に入りの絵で遊ぼう！" : "Let's play with your favorite pictures!";
    var body = ja()
      ? "冒険で集めた絵を使って、オリジナル作品をつくろう！"
      : "Use the pictures you collect on your adventures to make something of your own!";
    var nudge = ja()
      ? "まだ絵を集めていない？<br>さっそく冒険に出かけよう！"
      : "Haven't collected any pictures yet?<br>Let's head out on an adventure!";
    var button = ja() ? "🗺️ 冒険に出かける" : "🗺️ Let's go on an adventure!";
    var practiceHref = ja() ? "/create/?mode=demo" : "/create/index-en.html?mode=demo";
    var practice = ja() ? "🎨 おためし体験" : "🎨 Try It Out";
    return '<div class="play-empty"><p class="art-subtitle">' + lead + "</p><p class=\"art-invite\">" + body +
      '</p><div class="art-grid">' + frames + '</div><p class="art-invite">' + nudge +
      '</p><a class="art-create art-practice" href="' + practiceHref + '">' + practice + "</a>" +
      '<a class="art-create" href="' + href + '">' + button + "</a></div>";
  }

  function paintGrid() {
    const cards = demoMode ? demoCards() : (creatorTest ? testCards() : playerCards());
    var empty = cards.length === 0;
    grid.innerHTML = empty ? emptyPicker() : cards.map(cardShell).join("");
    if (arrangeButton) arrangeButton.hidden = empty;
    if (backgroundNote) backgroundNote.hidden = empty;
    var foot = choose.querySelector(".play-foot");
    if (foot) foot.hidden = empty;
    var sub = choose.querySelector(".play-subhead");
    if (sub) sub.hidden = empty;
    grid.querySelectorAll("img[data-full]").forEach(function (img) {
      img.addEventListener("error", function onThumbError() {
        img.removeEventListener("error", onThumbError);
        const full = img.getAttribute("data-full");
        if (full && img.src !== full) img.src = full;
        else img.classList.add("is-broken");
      });
    });
  }

  function refreshCards() {
    if (!choose.hidden) paintGrid();
  }

  function applyFormat(format) {
    state.scene.format = format === "portrait" ? "portrait" : "landscape";
    document.body.dataset.sceneFormat = state.scene.format;
    const stage = document.getElementById("stage");
    if (stage) stage.dataset.format = state.scene.format;
    var landBtn = document.getElementById("play-format-land");
    var portBtn = document.getElementById("play-format-port");
    if (landBtn) landBtn.setAttribute("aria-pressed", state.scene.format === "portrait" ? "false" : "true");
    if (portBtn) portBtn.setAttribute("aria-pressed", state.scene.format === "portrait" ? "true" : "false");
    document.querySelectorAll(".play-format-note").forEach(function (note) {
      note.textContent = state.scene.format === "portrait"
        ? (ja() ? "たて" : "Portrait")
        : (ja() ? "よこ" : "Landscape");
    });
    persist();
    if (window.TASEditor) TASEditor.sync({ stage: true });
  }

  function useBackground(id) {
    if (!allowedBackground(id)) return;
    const background = TAS.findBackground(id);
    if (!background) return;
    const current = state.scene.background;
    const same = current && current.source === "catalogue" && current.assetId === id;
    if (!same) {
      remember();
      state.scene.background = { source: "catalogue", assetId: id, focusX: 50, focusY: 46, scale: 1 };
      persist();
      TASEditor.sync({ stage: true });
    }
    paintFooter();
    refreshCards();
    notify(background.name + " is the background.");
  }

  function addArtwork(id) {
    if (!allowedArtwork(id)) return;
    const found = TAS.findArtwork(id);
    if (!found || found.artwork.placeable === false) {
      notify(ja() ? "この絵はまだ加えられないよ。" : "That picture cannot be added yet.");
      return;
    }
    const now = Date.now();
    if (found.artwork.id === lastPlaceId && now - lastPlaceAt < 500) return;
    lastPlaceId = found.artwork.id;
    lastPlaceAt = now;
    remember();
    const layer = TAS.newLayer(state.scene, found.artwork);
    state.scene.layers.push(layer);
    state.selectedLayerId = layer.id;
    persist();
    TASEditor.sync({ stage: true });
    paintFooter();
    paintSelection();
    refreshCards();
    notify("Added " + found.character.name + ".");
  }

  function showArrange() {
    welcome.hidden = true;
    choose.hidden = true;
    arrange.hidden = false;
    document.body.dataset.sceneFormat = state.scene.format || "landscape";
    paintFooter();
    requestAnimationFrame(function () {
      TASEditor.sync({ stage: true });
      paintSelection();
    });
  }

  function showChoose() {
    welcome.hidden = true;
    arrange.hidden = true;
    choose.hidden = false;
    paintFooter();
    paintGrid();
  }

  function nudgeBackground(scaleDelta) {
    if (!state.scene.background) return;
    remember();
    const current = state.scene.background.scale == null ? 1 : state.scene.background.scale;
    state.scene.background.scale = TAS.clamp(current + scaleDelta, 1, 3);
    persist();
    TASEditor.sync({ stage: true });
  }

  function resetBackgroundFrame() {
    if (!state.scene.background) return;
    remember();
    state.scene.background.focusX = 50;
    state.scene.background.focusY = 46;
    state.scene.background.scale = 1;
    persist();
    TASEditor.sync({ stage: true });
    notify(ja() ? "背景を戻したよ。" : "Stage reset.");
  }

  function openPreview(kind, id) {
    let file = "";
    let name = "";
    if (kind === "background") {
      const background = TAS.findBackground(id);
      if (!background) return;
      file = background.file;
      name = background.name;
      preview.classList.add("is-place");
      previewAdd.textContent = ja() ? "この背景にしよう！" : "Use this stage!";
      previewAdd.dataset.kind = "background";
    } else {
      const found = TAS.findArtwork(id);
      if (!found) return;
      file = found.artwork.file;
      name = found.character.name;
      preview.classList.remove("is-place");
      previewAdd.textContent = ja() ? "シーンに加えよう！" : "Add to my scene!";
      previewAdd.dataset.kind = "character";
    }
    previewAdd.dataset.id = id;
    previewImg.alt = name;
    previewImg.src = TAS.fileUrl(file);
    previewName.textContent = name;
    preview.hidden = false;
  }

  function closePreview() {
    preview.hidden = true;
    previewImg.removeAttribute("src");
  }

  function onChooseClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button || !choose.contains(button)) return;
    if (button.dataset.action === "preview") openPreview(button.dataset.kind, button.dataset.id);
    if (button.dataset.action === "use-background") useBackground(button.dataset.id);
    if (button.dataset.action === "add-artwork") addArtwork(button.dataset.id);
  }

  function onArrangeClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button || !arrange.contains(button)) return;
    if (button.dataset.action === "bg-zoom-in") nudgeBackground(0.15);
    if (button.dataset.action === "bg-zoom-out") nudgeBackground(-0.15);
    if (button.dataset.action === "bg-reset") resetBackgroundFrame();
    if (button.dataset.action === "resize-up" || button.dataset.action === "resize-down") {
      const layer = selectedLayer();
      if (!layer) return;
      remember();
      layer.heightPct = TAS.clamp(layer.heightPct + (button.dataset.action === "resize-up" ? 8 : -8), 8, 140);
      persist();
      TASEditor.sync({ stage: true });
    }
  }

  const api = {
    state: state,
    notify: notify,
    remember: remember,
    persistDraft: persist,
    onSelectionChange: paintSelection,
    selectLayer: function (id) {
      state.selectedLayerId = id && layerById(id) ? id : null;
      persist();
      paintSelection();
    },
    selectedLayer: selectedLayer,
    layerById: layerById,
    backgroundUrl: function () {
      const background = state.scene.background;
      if (!background || background.source !== "catalogue") return "";
      const found = TAS.findBackground(background.assetId);
      return found ? TAS.fileUrl(found.file) : "";
    },
    backgroundLabel: function () {
      const background = state.scene.background && TAS.findBackground(state.scene.background.assetId);
      return background ? background.name : "";
    },
    toggleFlip: function () {
      const layer = selectedLayer();
      if (!layer) return;
      layer.flip = !layer.flip;
      persist();
    },
    toggleShadow: function () {
      const layer = selectedLayer();
      if (!layer) return;
      layer.shadow = layer.shadow === false;
      persist();
    },
    reorderLayer: function (direction) {
      const layers = state.scene.layers;
      const index = layers.findIndex(function (layer) { return layer.id === state.selectedLayerId; });
      const next = index + direction;
      if (index < 0 || next < 0 || next >= layers.length) return;
      remember();
      const item = layers.splice(index, 1)[0];
      layers.splice(next, 0, item);
      persist();
      paintSelection();
    },
    removeSelectedLayer: function () {
      if (!state.selectedLayerId) return;
      remember();
      state.scene.layers = state.scene.layers.filter(function (layer) {
        return layer.id !== state.selectedLayerId;
      });
      state.selectedLayerId = null;
      persist();
      paintFooter();
      paintSelection();
      refreshCards();
    }
  };

  choose.addEventListener("click", onChooseClick);
  arrange.addEventListener("click", onArrangeClick);
  arrangeButton.addEventListener("click", showArrange);
  document.getElementById("play-add-btn").addEventListener("click", showChoose);
  document.getElementById("play-welcome-start").addEventListener("click", startFromWelcome);
  preview.addEventListener("click", function (event) {
    if (event.target === preview || event.target.closest("[data-action='close-preview']")) {
      closePreview();
      return;
    }
    if (!event.target.closest("#play-preview-add")) return;
    if (previewAdd.dataset.kind === "background") useBackground(previewAdd.dataset.id);
    else addArtwork(previewAdd.dataset.id);
    closePreview();
  });
  window.addEventListener("orientationchange", function () {
    window.setTimeout(function () { TASEditor.sync({ stage: true }); }, 180);
  });

  var land = document.getElementById("play-format-land");
  var port = document.getElementById("play-format-port");
  if (land) land.addEventListener("click", function () { applyFormat("landscape"); });
  if (port) port.addEventListener("click", function () { applyFormat("portrait"); });
  const gate = document.getElementById("play-gate");
  function begin() {
    if (gate) gate.hidden = true;
    const hadDraft = restoreDraft();
    TASEditor.mountPlay(arrange, api);
    if (!creatorTest) TAS.exportJpegQuality = 0.92;
    if (creatorTest) {
      var saveButton = arrange.querySelector("[data-action='export-jpeg']");
      if (saveButton && !arrange.querySelector("[data-action='export-png']")) {
        var png = document.createElement("button");
        png.type = "button";
        png.className = "play-bar-btn";
        png.dataset.action = "export-png";
        png.textContent = "PNG";
        saveButton.insertAdjacentElement("afterend", png);
      }
      applyFormat(state.scene.format || "landscape");
    }
    var title = document.querySelector("#play-choose h1");
    if (title) {
      title.textContent = demoMode
        ? (ja() ? "おためし体験コーナー" : "Try It Out")
        : (ja() ? "マイアトリエ" : "My Art Studio");
    }
    if (hadDraft) showArrange();
    else showChoose();
    paintFooter();
  }

  if (!creatorTest && !demoMode && !collectionMode) {
    choose.hidden = true;
    arrange.hidden = true;
    if (welcome) welcome.hidden = true;
  } else if (demoMode) {
    var home = document.createElement("a");
    home.className = "play-home";
    home.href = ja() ? "/create/?mode=collection" : "/create/index-en.html?mode=collection";
    home.textContent = ja() ? "マイアトリエへ戻る" : "Back to My Art Studio";
    document.body.insertBefore(home, document.body.firstChild);
    fetch("/data/create/demo.json", { cache: "no-store" })
      .then(function (response) { return response.ok ? response.json() : { characters: [], backgrounds: [] }; })
      .then(function (config) {
        installDemo(config);
        begin();
      })
      .catch(function () {
        installDemo({ characters: [], backgrounds: [] });
        begin();
      });
  } else {
    begin();
  }
})();
