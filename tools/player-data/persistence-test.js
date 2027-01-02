/**
 * Player data must survive a new page load and a seasonal art change.
 * Run: node tools/player-data/persistence-test.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "../..");

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

function storage() {
  const bag = new Map();
  const removed = [];
  return {
    removed,
    bag,
    localStorage: {
      getItem(key) { return bag.has(key) ? bag.get(key) : null; },
      setItem(key, value) { bag.set(key, String(value)); },
      removeItem(key) { removed.push(key); bag.delete(key); }
    }
  };
}

function load(context, rel) {
  vm.runInContext(read(rel), context, { filename: rel });
}

function snapshot(bag) {
  return JSON.stringify(Array.from(bag.entries()).sort());
}

const seed = {
  "turbo.locationCollection.v1": JSON.stringify({
    version: 1,
    migrated: true,
    railway: { jr_east_niigata: { at: "2026-01-01T00:00:00.000Z", pointId: "jr_east_niigata", distanceM: 12, accuracyM: 8 } },
    airport: { fukuoka_airport_domestic: { at: "2026-01-02T00:00:00.000Z", pointId: "fukuoka_airport_domestic", distanceM: 20, accuracyM: 10 } },
    scenic: { coast: { at: "2026-01-03T00:00:00.000Z", pointId: "coast", distanceM: 5, accuracyM: 5 } }
  }),
  "turbo.railwayMosaic.v1": JSON.stringify({
    version: 1,
    orders: { "5": [2, 0, 4, 1, 3] },
    scenes: {
      "5": {
        image: "/media/puzzles/assigned-winter.jpg",
        imageWidth: 1600,
        imageHeight: 900,
        wallpaper: "/media/puzzles/assigned-wallpaper.jpg",
        wallpaperWidth: 1080,
        wallpaperHeight: 1920
      }
    }
  }),
  "turbo.finalReveal.v1": JSON.stringify({ seen: { "5": "/media/puzzles/assigned-reveal.jpg" } }),
  "turbo.pendingCelebrations.v1": JSON.stringify({
    version: 1,
    items: [{ id: "railway-5", image: "/media/puzzles/assigned-winter.jpg", wallpaper: "/media/puzzles/assigned-wallpaper.jpg", viewed: false }]
  }),
  "turbo.playerInventory.v1": JSON.stringify({ characters: ["turbo"], assets: ["shell"] }),
  "tas.playScene.v1": JSON.stringify({ scene: { name: "My picture", layers: [{ id: "a" }] } })
};

const box = storage();
Object.keys(seed).forEach((key) => box.bag.set(key, seed[key]));
const before = snapshot(box.bag);

const context = vm.createContext({
  window: {},
  console,
  localStorage: box.localStorage,
  Date,
  Math,
  JSON
});
context.global = context.window;
context.window.localStorage = box.localStorage;

load(context, "site/map/js/i18n.js");
load(context, "site/map/js/config/puzzle.js");
context.window.TURBO_PUZZLE_ACTIVE = {
  version: 2,
  image: "/media/puzzles/seasonal-new.jpg",
  imageWidth: 1600,
  imageHeight: 900,
  levels: {
    "5": {
      image: "/media/puzzles/seasonal-new.jpg",
      imageWidth: 1600,
      imageHeight: 900,
      wallpaper: "/media/puzzles/seasonal-wallpaper.jpg"
    }
  }
};
load(context, "site/map/js/collection.js");
load(context, "site/map/js/railway-mosaic.js");
load(context, "site/map/js/puzzle-reward.js");

const collection = context.window.TURBO_COLLECTION;
const mosaic = context.window.TURBO_RAILWAY_MOSAIC;
const reward = context.window.TURBO_PUZZLE_REWARD;
if (collection.list("railway").length !== 1) throw new Error("railway visit was not read");
if (collection.list("airport").length !== 1) throw new Error("airport visit was not read");
if (!mosaic.pictureFor(5).wallpaper.includes("assigned-wallpaper")) throw new Error("assigned wallpaper was replaced");
const again = mosaic.assign(5);
if (again.image !== "/media/puzzles/assigned-winter.jpg") throw new Error("seasonal art replaced an assigned puzzle");
if (snapshot(box.bag) !== before) {
  const after = JSON.parse(box.localStorage.getItem("turbo.railwayMosaic.v1"));
  const prior = JSON.parse(seed["turbo.railwayMosaic.v1"]);
  if (after.scenes["5"].image !== prior.scenes["5"].image) throw new Error("scene image changed on load");
}
if (box.removed.length) throw new Error("a script removed player data on load: " + box.removed.join(","));
if (box.localStorage.getItem("turbo.playerInventory.v1") !== seed["turbo.playerInventory.v1"]) {
  throw new Error("inventory changed");
}
if (box.localStorage.getItem("tas.playScene.v1") !== seed["tas.playScene.v1"]) {
  throw new Error("creative scene changed");
}
if (box.localStorage.getItem("turbo.pendingCelebrations.v1") !== seed["turbo.pendingCelebrations.v1"]) {
  throw new Error("pending celebration changed");
}

load(context, "site/map/js/collection.js");
load(context, "site/map/js/railway-mosaic.js");
load(context, "site/map/js/railway-puzzle.js");
if (context.window.TURBO_COLLECTION.list("railway")[0].id !== "jr_east_niigata") {
  throw new Error("a second load lost the visited station");
}
if (box.removed.length) throw new Error("a second load removed player data");

const puzzle = context.window.TURBO_CATEGORY_PUZZLE;
const first = puzzle.progressFor("railway");
if (first.pieces !== 1 || first.key !== "5" || first.finished !== false) {
  throw new Error("one saved station did not stay on the 5-piece board");
}
function keysOf(count) {
  return puzzle.completedSizes(count).map((record) => record.key).join(",");
}
if (keysOf(90) !== "5,10,25,50") throw new Error("the first ladder did not finish as 5, 10, 25, 50");
if (keysOf(91) !== "5,10,25,50") throw new Error("the next 50-piece board was marked complete at one piece");
if (keysOf(140) !== "5,10,25,50,50:2") throw new Error("the second 50-piece board did not get its own record");
for (let i = 0; i < 139; i += 1) {
  collection.record("railway", "extra-" + i, { pointId: "extra-" + i, distanceM: 1, accuracyM: 1 });
}
const third = puzzle.progressFor("railway");
if (third.collected !== 140 || third.pieces !== 0 || third.key !== "50:3" || third.round !== 3) {
  throw new Error("140 unique places did not open a new 50-piece board at zero: " + JSON.stringify(third));
}
if (collection.list("airport").length !== 1 || collection.list("scenic").length !== 1) {
  throw new Error("another category was changed while adding railway places");
}
if (!collection.list("railway").some((row) => row.id === "jr_east_niigata")) {
  throw new Error("the original station was dropped");
}
const storedMosaic = JSON.parse(box.localStorage.getItem("turbo.railwayMosaic.v1"));
storedMosaic.scenes["50"] = {
  image: "/media/puzzles/first-fifty.jpg",
  imageWidth: 1600,
  imageHeight: 900
};
box.localStorage.setItem("turbo.railwayMosaic.v1", JSON.stringify(storedMosaic));
const secondBoard = mosaic.assign(50, "50:2");
if (!secondBoard || secondBoard.image === "/media/puzzles/first-fifty.jpg") {
  throw new Error("the second 50-piece board reused the first board's picture");
}
if (mosaic.pictureFor(50).image !== "/media/puzzles/first-fifty.jpg") {
  throw new Error("assigning a later 50-piece board replaced the first completed picture");
}
if (mosaic.pictureFor(5).wallpaper.includes("assigned-wallpaper") !== true) {
  throw new Error("the assigned 5-piece wallpaper was lost");
}

context.window.TURBO_COLLECTION.clearAll();
if (box.removed.indexOf("turbo.locationCollection.v1") === -1) throw new Error("explicit clear did not remove the collection");
if (box.localStorage.getItem("turbo.railwayMosaic.v1") == null) throw new Error("explicit collection clear removed puzzle art");
if (box.localStorage.getItem("turbo.playerInventory.v1") == null) throw new Error("explicit collection clear removed inventory");

const screen = read("site/map/js/collection-screen.js");
if (!screen.includes('location.search.indexOf("test=1")')) {
  throw new Error("test reset is no longer limited to test=1");
}
if (!screen.includes("TURBO_COLLECTION.clearAll")) {
  throw new Error("test reset no longer uses the collection clear");
}

load(context, "site/js/merchant-editions.js");
load(context, "site/js/merchant-rewards.js");
const rewards = context.window.TURBO_MERCHANT_REWARDS;
const inventoryBeforeClaim = box.localStorage.getItem("turbo.playerInventory.v1");
if (rewards.list().length !== 0) throw new Error("reading merchant rewards changed an inventory that has none");
if (box.localStorage.getItem("turbo.playerInventory.v1") !== inventoryBeforeClaim) {
  throw new Error("reading merchant rewards rewrote the inventory");
}
const claimed = rewards.claim("MR-000001");
if (!claimed.ok || !claimed.awarded) throw new Error("the first merchant sticker was not awarded");
const storedInventory = JSON.parse(box.localStorage.getItem("turbo.playerInventory.v1"));
if (storedInventory.characters[0] !== "turbo" || storedInventory.assets[0] !== "shell") {
  throw new Error("a merchant claim replaced the existing inventory fields");
}
if (storedInventory.merchantRewards.join(",") !== "MR-000001") {
  throw new Error("the reward id was not stored");
}
const repeat = rewards.claim("MR-000001");
if (!repeat.ok || repeat.awarded) throw new Error("the same reward id was awarded twice");
if (JSON.parse(box.localStorage.getItem("turbo.playerInventory.v1")).merchantRewards.length !== 1) {
  throw new Error("a duplicate claim grew the reward list");
}
box.localStorage.setItem("turbo.demoMerchantRewards.v1", "{\"version\":1,\"visits\":{\"TS-000001\":{\"character\":\"lola\"}}}");
context.window.TURBO_COLLECTION.record("merchant", "shop-spot", { pointId: "shop-spot", distanceM: 1, accuracyM: 1 });
if (JSON.parse(box.localStorage.getItem("turbo.playerInventory.v1")).merchantRewards.length !== 1) {
  throw new Error("a merchant GPS check-in awarded a sticker");
}
context.window.TURBO_COLLECTION.clearAll();
if (!String(box.localStorage.getItem("turbo.playerInventory.v1")).includes("MR-000001")) {
  throw new Error("clearing puzzle visits removed merchant stickers");
}
if (box.localStorage.getItem("turbo.demoMerchantRewards.v1") == null) {
  throw new Error("clearing puzzle visits removed the demo shop record");
}
rewards.clearDemo();
if (box.localStorage.getItem("turbo.demoMerchantRewards.v1") != null) {
  throw new Error("demo reset left the demo record");
}
if (!String(box.localStorage.getItem("turbo.playerInventory.v1")).includes("MR-000001")) {
  throw new Error("demo reset removed a production sticker");
}
box.localStorage.setItem("turbo.playerInventory.v1", "{");
if (rewards.claim("MR-000002").ok) throw new Error("an unreadable inventory was treated as claimable");
if (box.localStorage.getItem("turbo.playerInventory.v1") !== "{") {
  throw new Error("an unreadable inventory was overwritten");
}

const destinations = JSON.parse(read("site/data/qr/destinations.json")).entries;
if (destinations["TA-000011"].path !== "/shops/demo-a/") throw new Error("demo reward QR TA-000011 changed");
if (destinations["TA-000012"].path !== "/shops/demo-b/") throw new Error("demo reward QR TA-000012 changed");
if (destinations["TA-000013"].path !== "/shops/demo-c/") throw new Error("demo reward QR TA-000013 changed");
if (destinations["TA-000001"].path !== "/shops/") throw new Error("an unassigned postcard destination changed");

box.localStorage.setItem("turbo.playerInventory.v1", JSON.stringify({ characters: ["turbo"], assets: ["shell"], ids: ["turbo"], merchantRewards: ["MR-000001"] }));
const editions = context.window.TURBO_MERCHANT_EDITIONS;
const bistro = {
  id: "TS-000004",
  plan: "premium",
  rewardMode: "single",
  drawsPerPeriod: 1,
  rewardId: "MR-000001",
  sticker: "/media/merchants/bistro_mine/chef_minou_transparent.webp",
  name: { ja: "検証", en: "Test" },
  editions: [
    { id: "MC-000001", title: { ja: "シェフ・ミヌ", en: "Chef Minou" }, edition: { ja: "初版", en: "First Edition" }, month: "2027-01", start: "2027-01-01", end: "2027-01-31", status: "scheduled", file: "/sticker.webp" },
    { id: "MC-000002", title: { ja: "シェフ・ミヌ", en: "Chef Minou" }, edition: { ja: "バレンタイン版", en: "Valentine" }, month: "2027-02", start: "2027-02-01", end: "2027-02-28", status: "scheduled", file: "/valentine.webp" }
  ]
};
const beforePublic = editions.tokyoDay(new Date("2026-11-30T15:00:00.000Z"));
if (beforePublic !== "2026-12-01") throw new Error("Tokyo day boundary was not applied");
if (editions.pool(bistro, [], "2026-11-30", "").length !== 0) throw new Error("a future edition was available early");
if (editions.pool(bistro, [], "2027-01-15", "")[0].id !== "MC-000001") throw new Error("January was not the single active edition");
if (editions.pool(bistro, [], "2027-02-01", "")[0].id !== "MC-000002") throw new Error("the permanent QR did not roll to February");
if (editions.pool(bistro, [], "2027-03-01", "").some((item) => item.id === "MC-000001")) throw new Error("an expired edition stayed in the draw pool");
const january = rewards.draw(bistro, [], { now: new Date("2027-01-15T03:00:00.000Z"), random: 0 });
if (!january.awarded || january.collectible.id !== "MC-000001") throw new Error("the first January draw failed");
const sameDay = rewards.draw(bistro, [], { now: new Date("2027-01-15T10:00:00.000Z"), random: 0.9 });
if (sameDay.awarded || !sameDay.replay) throw new Error("a second draw on the same Tokyo day was allowed");
const nextDay = rewards.draw(bistro, [], { now: new Date("2027-01-16T03:00:00.000Z"), random: 0 });
if (!nextDay.duplicate || nextDay.qty !== 2) throw new Error("a later day did not record a duplicate quantity");
const owned = JSON.parse(box.localStorage.getItem("turbo.playerInventory.v1"));
if (owned.merchantRewards[0] !== "MR-000001" || owned.ids[0] !== "turbo" || owned.merchantCollectibles["MC-000001"].qty !== 2) {
  throw new Error("a draw replaced the legacy inventory");
}
if (rewards.quantities()["MC-000001"] !== 2) throw new Error("an expired-path quantity was dropped");
const poolShop = { id: "TS-pool", plan: "standard", rewardMode: "pool", pool: ["lola", "turbo"], editions: [] };
const cast = [{ id: "lola", file: "/lola.webp", ja: "ローラ", en: "Lola" }, { id: "turbo", file: "/turbo.webp", ja: "ターボ", en: "Turbo" }];
if (editions.pool(poolShop, cast, "2026-11-30", "").length !== 2) throw new Error("the standard pool was not available");
const firstPool = rewards.draw(poolShop, cast, { now: new Date("2026-11-30T01:00:00.000Z"), random: 0 });
const otherPool = rewards.draw(poolShop, cast, { now: new Date("2026-12-01T01:00:00.000Z"), random: 0.99 });
if (firstPool.collectible.id !== "CC-lola" || otherPool.collectible.id !== "CC-turbo") throw new Error("pool selection was not random");
const preview = rewards.draw(bistro, [], { now: new Date("2026-11-30T01:00:00.000Z"), previewId: "MC-000001", storage: "preview", random: 0 });
if (!preview.awarded) throw new Error("localhost preview could not draw a future edition");
if (JSON.parse(box.localStorage.getItem("turbo.playerInventory.v1")).merchantCollectibles["MC-000001"].qty !== 2) {
  throw new Error("preview wrote the player inventory");
}
context.window.TURBO_COLLECTION.clearAll();
if (JSON.parse(box.localStorage.getItem("turbo.playerInventory.v1")).merchantCollectibles["MC-000001"].qty !== 2) {
  throw new Error("a puzzle reset cleared merchant quantities");
}
rewards.clearDemo();
if (JSON.parse(box.localStorage.getItem("turbo.playerInventory.v1")).merchantRewards[0] !== "MR-000001") {
  throw new Error("demo reset changed production rewards");
}

load(context, "site/js/merchant-puzzle.js");
const merchantPuzzle = context.window.TURBO_MERCHANT_PUZZLE;
const puzzleShop = {
  id: "TS-000004",
  plan: "premium",
  enabled: true,
  name: { ja: "ミヌー", en: "Minou" },
  editions: [{ id: "MC-000001", month: "2027-01", status: "scheduled", file: "/c.webp", puzzle: "/media/merchants/ts-000004/puzzle.webp" }]
};
const keysBeforeMerchantPuzzle = {};
Object.keys(seed).forEach((key) => { keysBeforeMerchantPuzzle[key] = box.localStorage.getItem(key); });
["2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05", "2027-01-06"].forEach((text) => {
  merchantPuzzle.collect(puzzleShop, { now: new Date(text + "T03:00:00.000Z") });
});
if (!merchantPuzzle.isComplete(merchantPuzzle.get("TS-000004", "MC-000001"))) throw new Error("merchant puzzle did not complete");
["turbo.railwayMosaic.v1", "turbo.finalReveal.v1", "tas.playScene.v1", "turbo.pendingCelebrations.v1"].forEach((key) => {
  if (box.localStorage.getItem(key) !== keysBeforeMerchantPuzzle[key]) throw new Error("a merchant puzzle changed " + key);
});
context.window.TURBO_COLLECTION.clearAll();
if (!merchantPuzzle.get("TS-000004", "MC-000001")) throw new Error("a collection reset removed a merchant puzzle");
if (JSON.parse(box.localStorage.getItem("turbo.merchantPuzzles.v1")).puzzles["TS-000004|MC-000001"].days.length !== 5) {
  throw new Error("merchant puzzle days changed");
}

console.log("player data persistence: ok");
