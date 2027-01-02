# Player data

Player progress lives in the browser on that device. It is not on the Netlify server. A deploy, a new map pin, a new puzzle picture, a wallpaper, a language switch, or a CSS or JavaScript update must leave it in place.

## Keys

| Key | Contents |
|---|---|
| `turbo.locationCollection.v1` | Visited places. Puzzle progress is the count of ids in that category. |
| `turbo.gpsCheckin.v1` | Older check-in list. It is copied once into the collection and then left alone. |
| `turbo.railwayMosaic.v1` | Tile order and the picture assigned to a board. Keys `5`, `10`, `25`, and `50` are the first board of each size. A later 50-piece board uses `50:2`, `50:3`, and so on. |
| `turbo.finalReveal.v1` | Completed levels whose final reveal the player has opened. |
| `turbo.pendingCelebrations.v1` | Celebrations not yet dismissed, including the assigned picture and wallpaper. |
| `turbo.playerInventory.v1` | Collected characters and creative assets. Playable character ids stay in `ids`. Legacy merchant stickers stay in `merchantRewards` as `MR-######` ids. Edition collectibles stay in `merchantCollectibles` as `{ qty, firstAt, lastAt }` keyed by `MC-######` or `CC-` catalogue ids. `merchantDraws` records the Tokyo calendar day of a free draw. A draw adds a quantity and leaves every other field as it was. A missing key can be created. A value that is not readable is left unchanged. |
| `turbo.merchantPuzzles.v1` | Merchant-sponsored five-piece puzzles: `{ version: 1, puzzles: { "<merchantId>\|<editionId>": record } }`. A record holds the shop and edition names, the saved picture reference, its size, the website, `days` (the Tokyo calendar days a piece was collected), `startedAt`, `completedAt`, and `celebrationQueued`. The picture reference is saved when the first piece is collected, so a completed or unfinished puzzle stays viewable after the merchant downgrades, leaves, or the next monthly edition starts. Nothing removes a record. A value that is not readable is left unchanged. |
| `turbo.merchantPuzzlesPreview.v1` | Localhost preview of the merchant puzzle (`?asof=` or `?preview=`). It is not the player store. |
| `turbo.merchantPreview.v1` | Localhost preview of a future edition. It is not the player inventory. |
| `turbo.merchantRewardShow.v1` | The prospective-merchant demonstration only. |
| `turbo.demoMerchantRewards.v1` | Fictional shop demonstrations only. It is not the player inventory. The demo reset removes this key and no other. |
| `tas.playScene.v1` | The public Create draft. |

Japanese and English pages on the same host share these keys. A different host, including a local preview, an in-app browser, or another phone, has its own empty store. That is a separate copy, not a reset of the original.

## Rules

- Keep the keys above. Do not rename one and start empty.
- Keep location ids stable. A new station gets a new id. An existing pin keeps its id so a past visit still counts.
- If a stored shape has to change, read the old value and write the new shape with the same visits, pictures, and progress. Do not replace a readable store with an empty one.
- A board’s assigned picture and wallpaper stay in `scenes` inside `turbo.railwayMosaic.v1`. Changing the seasonal files must not rewrite a scene that already has an image.
- Public puzzles advance 5, then 10, then 25, then 50, and then another 50 for every further 50 newly discovered places in that category. Completed boards stay. The next 50 starts at zero. Places already stored are not collected again. The first board of each size keeps its old key so an existing picture is still found.
- The test reset button is rendered only when the map URL contains `test=1`. It is the only public control that deletes the collection. It must not run on a normal visit, and it must not be the way a new release starts.
- Puzzle Test on the local admin uses separate keys. It must not write the keys in the table above.
- A merchant GPS check-in records the place. It does not add a collectible. The customer reward QR draws from the editions available on that Tokyo calendar day.
- A quantity above one is a duplicate on that device. Gifting it to another device is not implemented. A later gift would have to decrement `qty` here and increment it on the other device. There is no shared account, so a code or QR the sender keeps can be copied. That cannot be made trustworthy without a service both devices accept. No such service is part of this store.
- A merchant puzzle piece is a separate rule from the character draw. One piece per merchant per Tokyo calendar day, whether or not the character was a duplicate or already collected. Repeated taps the same day add nothing. No piece is given for an inactive merchant, a merchant that is not Premium, or a Premium merchant whose current edition has no puzzle picture. Pieces already collected are never removed when the merchant is switched off, downgraded, or leaves.
- A completed merchant puzzle queues one celebration with fireworks, id `merchant-<merchantId>-<editionId>`, through `turbo.pendingCelebrations.v1`. `celebrationQueued` stops a second one even if the queue was cleared. Opening the completed picture again from My Collection (Shop collection, Shop puzzles) does not replay it. Merchant puzzles do not read or write `turbo.railwayMosaic.v1`, `turbo.locationCollection.v1`, or `turbo.gpsCheckin.v1`.
- A new puzzle board does not clear `merchantRewards` or `turbo.demoMerchantRewards.v1`.

## Check before every deploy

`docs/player-data.md` is the authority for these rules. `tools/publish-site.sh` runs this test and does not call Netlify when it fails:

```sh
node tools/player-data/persistence-test.js
node tools/player-data/merchant-puzzle-test.js
```

The test loads the collection, mosaic, and reward scripts against a saved store, changes the seasonal picture, loads the scripts again, and checks that the visits, assigned art, celebration, inventory, and Create draft are still there. It also checks that 90, 91, and 140 unique places produce the boards `5`, `10`, `25`, `50`, then `50:2`, and that assigning `50:2` does not replace the picture stored at `50`. The admin publish button uses the same script, so a failing test stops that deploy too. `merchant-puzzle-test.js` covers the daily piece rule with a mocked Tokyo clock, a monthly edition change, reloads, deactivation, downgrade, the independence from the character draw, and that no other key is touched. `tools/publish-site.sh` also runs `tools/puzzle-admin/publish_guard.py` (private merchant artwork and merchants with nothing to collect; see `docs/merchant-backup-recovery.md`). Do not run `netlify deploy` directly. That skips the checks.
