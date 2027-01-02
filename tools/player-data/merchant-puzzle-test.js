/**
 * Merchant five-piece puzzle rules. Uses a fake clock and a fake localStorage.
 * Run: node tools/player-data/merchant-puzzle-test.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const root = path.resolve(__dirname, "../..");
const results = [];

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

function makeStorage(initial) {
  const bag = new Map(Object.entries(initial || {}));
  return {
    bag,
    removed: [],
    getItem(key) { return bag.has(key) ? bag.get(key) : null; },
    setItem(key, value) { bag.set(key, String(value)); },
    removeItem(key) { this.removed.push(key); bag.delete(key); }
  };
}

/** A fresh page load against the same storage, like a browser reload. */
function page(storage) {
  const window = { localStorage: storage };
  const context = vm.createContext({ window, localStorage: storage, console, Date, Math, JSON, Promise, setTimeout });
  context.global = window;
  ["site/js/merchant-editions.js", "site/js/merchant-rewards.js", "site/map/js/puzzle-reward.js", "site/js/merchant-puzzle.js"].forEach((rel) => {
    vm.runInContext(read(rel), context, { filename: rel });
  });
  return window;
}

function day(text) {
  return new Date(text + "T03:00:00.000Z");
}

function shop(extra) {
  return Object.assign({
    id: "TS-000004",
    plan: "premium",
    enabled: true,
    name: { ja: "ミヌー", en: "Minou" },
    website: "https://example.com/minou",
    rewardMode: "single",
    drawsPerPeriod: 1,
    rewardId: "MR-000001",
    sticker: "",
    editions: [
      { id: "MC-000001", month: "2027-01", status: "scheduled", file: "/media/merchants/ts-000004/jan.webp", puzzle: "/media/merchants/ts-000004/puzzle-jan.webp", title: { ja: "一月", en: "January" }, edition: { ja: "一月号", en: "Jan" } },
      { id: "MC-000002", month: "2027-02", status: "scheduled", file: "/media/merchants/ts-000004/feb.webp", puzzle: "/media/merchants/ts-000004/puzzle-feb.webp", title: { ja: "二月", en: "February" }, edition: { ja: "二月号", en: "Feb" } }
    ]
  }, extra || {});
}

const queue = [];

function test(name, fn) {
  queue.push({ name, fn });
}

async function runAll() {
  for (const item of queue) {
    try {
      await item.fn();
      results.push("ok   " + item.name);
    } catch (error) {
      results.push("FAIL " + item.name + ": " + error.message);
      process.exitCode = 1;
    }
  }
}

const OTHER_KEYS = {
  "turbo.locationCollection.v1": JSON.stringify({ version: 1, migrated: true, railway: { a: { at: "2026-01-01T00:00:00.000Z" } }, airport: { b: { at: "2026-01-02T00:00:00.000Z" } }, scenic: { c: { at: "2026-01-03T00:00:00.000Z" } } }),
  "turbo.railwayMosaic.v1": JSON.stringify({ version: 1, orders: { "5": [2, 0, 4, 1, 3] }, scenes: { "5": { image: "/media/puzzles/assigned.jpg" } } }),
  "turbo.finalReveal.v1": JSON.stringify({ seen: { "5": "/media/puzzles/reveal.jpg" } }),
  "turbo.gpsCheckin.v1": JSON.stringify([{ id: "x" }]),
  "turbo.playerInventory.v1": JSON.stringify({ ids: ["turbo"], merchantRewards: ["MR-000001"], merchantCollectibles: { "MC-000001": { qty: 1, firstAt: "2027-01-01T00:00:00.000Z", lastAt: "2027-01-01T00:00:00.000Z" } }, merchantDraws: { "TS-000004": { day: "2027-01-01", count: 1, lastId: "MC-000001" } } }),
  "tas.playScene.v1": JSON.stringify({ scene: { name: "My picture", layers: [{ id: "a" }] } }),
  "turbo.pendingCelebrations.v1": JSON.stringify({ version: 1, items: [{ id: "railway-5", image: "/media/puzzles/assigned.jpg", viewed: true }] })
};

function snapshotOthers(storage, ignore) {
  const out = {};
  Object.keys(OTHER_KEYS).forEach((key) => {
    if (ignore && ignore.indexOf(key) >= 0) return;
    out[key] = storage.getItem(key);
  });
  return JSON.stringify(out);
}

function record(storage) {
  return JSON.parse(storage.getItem("turbo.merchantPuzzles.v1")).puzzles["TS-000004|MC-000001"];
}

test("one piece per Tokyo day; repeat taps add nothing", () => {
  const storage = makeStorage(OTHER_KEYS);
  const w = page(storage);
  const first = w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-03") });
  assert.strictEqual(first.ok, true);
  assert.strictEqual(first.newPiece, true);
  assert.strictEqual(first.pieces, 1);
  const again = w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-03") });
  assert.strictEqual(again.newPiece, false);
  assert.strictEqual(again.alreadyToday, true);
  assert.strictEqual(again.pieces, 1);
  assert.strictEqual(record(storage).days.length, 1);
});

test("Tokyo midnight, not UTC midnight, starts a new day", () => {
  const storage = makeStorage();
  const w = page(storage);
  const evening = new Date("2027-01-03T14:59:00.000Z");
  const night = new Date("2027-01-03T15:01:00.000Z");
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: evening }).newPiece, true);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: new Date("2027-01-03T10:00:00.000Z") }).newPiece, false);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: night }).newPiece, true);
  assert.deepStrictEqual(record(storage).days, ["2027-01-03", "2027-01-04"]);
});

test("record identifies merchant + edition and snapshots the picture at the first piece", () => {
  const storage = makeStorage();
  const w = page(storage);
  w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-03") });
  const saved = record(storage);
  assert.strictEqual(saved.merchantId, "TS-000004");
  assert.strictEqual(saved.editionId, "MC-000001");
  assert.strictEqual(saved.image, "/media/merchants/ts-000004/puzzle-jan.webp");
  assert.strictEqual(saved.shopName.en, "Minou");
  const changed = shop();
  changed.editions[0].puzzle = "/media/merchants/ts-000004/replaced.webp";
  w.TURBO_MERCHANT_PUZZLE.collect(changed, { now: day("2027-01-09") });
  assert.strictEqual(record(storage).image, "/media/merchants/ts-000004/puzzle-jan.webp");
});

test("five separate days complete it; fireworks are queued exactly once", async () => {
  const storage = makeStorage(OTHER_KEYS);
  let w = page(storage);
  const days = ["2027-01-03", "2027-01-09", "2027-01-15", "2027-01-21", "2027-01-27"];
  const outcomes = days.map((text) => w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day(text) }));
  assert.deepStrictEqual(outcomes.map((item) => item.pieces), [1, 2, 3, 4, 5]);
  assert.strictEqual(outcomes[4].justCompleted, true);
  assert.strictEqual(outcomes.filter((item) => item.justCompleted).length, 1);
  await w.TURBO_MERCHANT_PUZZLE.syncCelebrations();
  await w.TURBO_MERCHANT_PUZZLE.syncCelebrations();
  w = page(storage);
  await w.TURBO_MERCHANT_PUZZLE.syncCelebrations();
  const queue = JSON.parse(storage.getItem("turbo.pendingCelebrations.v1")).items;
  const mine = queue.filter((item) => item.id === "merchant-TS-000004-MC-000001");
  assert.strictEqual(mine.length, 1);
  assert.strictEqual(mine[0].fireworks, true);
  assert.strictEqual(mine[0].viewed, false);
  assert.strictEqual(mine[0].image, "/media/merchants/ts-000004/puzzle-jan.webp");
  assert.strictEqual(queue.length, 2);
  const sixth = w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-28") });
  assert.strictEqual(sixth.newPiece, false);
  assert.strictEqual(sixth.complete, true);
  assert.strictEqual(record(storage).days.length, 5);
});

test("viewing the finished puzzle again never queues another celebration", async () => {
  const storage = makeStorage();
  let w = page(storage);
  ["2027-01-03", "2027-01-09", "2027-01-15", "2027-01-21", "2027-01-27"].forEach((text) => w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day(text) }));
  await w.TURBO_MERCHANT_PUZZLE.syncCelebrations();
  const items = JSON.parse(storage.getItem("turbo.pendingCelebrations.v1")).items;
  items.forEach((item) => { item.viewed = true; });
  storage.setItem("turbo.pendingCelebrations.v1", JSON.stringify({ version: 1, items }));
  storage.removeItem("turbo.pendingCelebrations.v1");
  w = page(storage);
  await w.TURBO_MERCHANT_PUZZLE.syncCelebrations();
  assert.strictEqual(storage.getItem("turbo.pendingCelebrations.v1"), null);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.list().length, 1);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.isComplete(w.TURBO_MERCHANT_PUZZLE.list()[0]), true);
});

test("a reload keeps progress", () => {
  const storage = makeStorage();
  let w = page(storage);
  w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-03") });
  w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-04") });
  w = page(storage);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.get("TS-000004", "MC-000001").days.length, 2);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-04") }).newPiece, false);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-05") }).pieces, 3);
});

test("a new monthly edition starts a new puzzle and keeps the unfinished one", () => {
  const storage = makeStorage();
  const w = page(storage);
  w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-20") });
  w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-21") });
  const afterMonth = w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-02-02") });
  assert.strictEqual(afterMonth.record.editionId, "MC-000002");
  assert.strictEqual(afterMonth.pieces, 1);
  const rows = w.TURBO_MERCHANT_PUZZLE.list();
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.get("TS-000004", "MC-000001").days.length, 2);
  const archived = shop();
  archived.editions[0].status = "archived";
  const again = w.TURBO_MERCHANT_PUZZLE.collect(archived, { now: day("2027-02-03") });
  assert.strictEqual(again.record.editionId, "MC-000002");
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.get("TS-000004", "MC-000001").days.length, 2);
});

test("a day with no puzzle picture or no current edition awards nothing", () => {
  const storage = makeStorage();
  const w = page(storage);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2026-12-03") }).reason, "no-edition");
  const bare = shop();
  bare.editions.forEach((edition) => { edition.puzzle = ""; });
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(bare, { now: day("2027-01-03") }).reason, "no-picture");
  assert.strictEqual(storage.getItem("turbo.merchantPuzzles.v1"), null);
});

test("inactive, below Premium and demo merchants award nothing", () => {
  const storage = makeStorage();
  const w = page(storage);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop({ enabled: false }), { now: day("2027-01-03") }).reason, "inactive");
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop({ plan: "standard" }), { now: day("2027-01-03") }).reason, "not-premium");
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop({ plan: "free" }), { now: day("2027-01-03") }).reason, "not-premium");
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop({ demo: true }), { now: day("2027-01-03") }).reason, "demo");
  const dropped = shop({ plan: "standard" });
  dropped.editions.forEach((edition) => { edition.puzzle = ""; });
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(dropped, { now: day("2027-01-03") }).ok, false);
  assert.strictEqual(storage.getItem("turbo.merchantPuzzles.v1"), null);
});

test("deactivation, downgrade and reactivation keep what the player holds", () => {
  const storage = makeStorage();
  const w = page(storage);
  w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-03") });
  w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-04") });
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(shop({ enabled: false }), { now: day("2027-01-05") }).ok, false);
  const downgraded = shop({ plan: "standard", website: "" });
  downgraded.editions.forEach((edition) => { edition.puzzle = ""; });
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(downgraded, { now: day("2027-01-06") }).ok, false);
  const kept = w.TURBO_MERCHANT_PUZZLE.list()[0];
  assert.strictEqual(kept.days.length, 2);
  assert.strictEqual(kept.image, "/media/merchants/ts-000004/puzzle-jan.webp");
  assert.strictEqual(kept.shopName.en, "Minou");
  const back = w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-07") });
  assert.strictEqual(back.pieces, 3);
});

test("a finished puzzle survives the merchant leaving entirely", () => {
  const storage = makeStorage();
  const w = page(storage);
  ["2027-01-03", "2027-01-09", "2027-01-15", "2027-01-21", "2027-01-27"].forEach((text) => w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day(text) }));
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(null, { now: day("2027-03-01") }).ok, false);
  const row = w.TURBO_MERCHANT_PUZZLE.list()[0];
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.isComplete(row), true);
  assert.strictEqual(row.image, "/media/merchants/ts-000004/puzzle-jan.webp");
});

test("the daily piece is independent of the character reward and its duplicate prevention", () => {
  const storage = makeStorage();
  const w = page(storage);
  const store = shop();
  const characters = [];
  const rewards = w.TURBO_MERCHANT_REWARDS;
  // Day 1: the character and the first piece.
  const d1 = rewards.draw(store, characters, { now: day("2027-01-03"), random: 0 });
  assert.strictEqual(d1.ok, true);
  assert.strictEqual(d1.awarded, true);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(store, { now: day("2027-01-03") }).pieces, 1);
  // Same day again: the draw is a replay, the piece is not repeated.
  assert.strictEqual(rewards.draw(store, characters, { now: day("2027-01-03"), random: 0 }).replay, true);
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(store, { now: day("2027-01-03") }).newPiece, false);
  // Later days: the player already owns the monthly character. The draw is a duplicate.
  // The puzzle still gains a piece every new day.
  let pieces = 1;
  ["2027-01-10", "2027-01-17", "2027-01-24", "2027-01-31"].forEach((text) => {
    const draw = rewards.draw(store, characters, { now: day(text), random: 0 });
    assert.strictEqual(draw.duplicate, true, "character should be a duplicate on " + text);
    const piece = w.TURBO_MERCHANT_PUZZLE.collect(store, { now: day(text) });
    pieces += 1;
    assert.strictEqual(piece.pieces, pieces, "piece count on " + text);
    assert.strictEqual(piece.newPiece, true);
  });
  assert.strictEqual(pieces, 5);
  assert.strictEqual(record(storage).days.length, 5);
});

test("the piece is awarded even when the character draw has nothing to give or is a replay", () => {
  const storage = makeStorage();
  const w = page(storage);
  const store = shop();
  w.TURBO_MERCHANT_REWARDS.draw(store, [], { now: day("2027-01-03"), random: 0 });
  // The merchant's draw record already says today was drawn, but no piece was ever counted.
  const piece = w.TURBO_MERCHANT_PUZZLE.collect(store, { now: day("2027-01-03") });
  assert.strictEqual(piece.newPiece, true);
  // A rewards-side limit of one draw per day has no bearing on the puzzle.
  const many = shop({ drawsPerPeriod: 3 });
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.collect(many, { now: day("2027-01-03") }).newPiece, false);
});

test("an unreadable value is left exactly as it was", () => {
  const storage = makeStorage({ "turbo.merchantPuzzles.v1": "{not json" });
  const w = page(storage);
  const result = w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-03") });
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.reason, "unreadable");
  assert.strictEqual(storage.getItem("turbo.merchantPuzzles.v1"), "{not json");
  assert.strictEqual(w.TURBO_MERCHANT_PUZZLE.list().length, 0);
});

test("every other player key stays byte-identical; only pendingCelebrations may gain one item", async () => {
  const storage = makeStorage(OTHER_KEYS);
  const before = snapshotOthers(storage, ["turbo.pendingCelebrations.v1"]);
  const w = page(storage);
  ["2027-01-03", "2027-01-09", "2027-01-15", "2027-01-21", "2027-01-27", "2027-02-02"].forEach((text) => w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day(text) }));
  await w.TURBO_MERCHANT_PUZZLE.syncCelebrations();
  assert.strictEqual(snapshotOthers(storage, ["turbo.pendingCelebrations.v1"]), before);
  const queue = JSON.parse(storage.getItem("turbo.pendingCelebrations.v1")).items;
  assert.strictEqual(queue.length, 2);
  assert.deepStrictEqual(queue[0], JSON.parse(OTHER_KEYS["turbo.pendingCelebrations.v1"]).items[0]);
  assert.strictEqual(storage.removed.length, 0);
});

test("previews use their own key and never touch the player store or the queue", () => {
  const storage = makeStorage(OTHER_KEYS);
  const before = snapshotOthers(storage);
  const w = page(storage);
  const done = [1, 2, 3, 4, 5].map((n) => w.TURBO_MERCHANT_PUZZLE.collect(shop(), { now: day("2027-01-0" + n), storage: "preview" }));
  assert.strictEqual(done[4].complete, true);
  assert.strictEqual(storage.getItem("turbo.merchantPuzzles.v1"), null);
  assert.ok(storage.getItem("turbo.merchantPuzzlesPreview.v1"));
  assert.strictEqual(snapshotOthers(storage), before);
});

test("the stored values of the five existing player puzzles are not rewritten when puzzles are read", () => {
  const storage = makeStorage(OTHER_KEYS);
  const before = snapshotOthers(storage);
  const w = page(storage);
  w.TURBO_MERCHANT_PUZZLE.list();
  w.TURBO_MERCHANT_PUZZLE.get("TS-000004", "MC-000001");
  w.TURBO_MERCHANT_PUZZLE.eligible(shop(), day("2027-01-03"));
  assert.strictEqual(snapshotOthers(storage), before);
  assert.strictEqual(storage.getItem("turbo.merchantPuzzles.v1"), null);
});

runAll().then(() => {
  console.log(results.join("\n"));
  const failed = results.filter((line) => line.startsWith("FAIL")).length;
  console.log(failed ? failed + " failed" : "merchant puzzle tests: ok (" + results.length + ")");
});
