# Bistro Mine rehearsal checklist

Use this only after the separate ThinkPad operational checkout has been approved, created, and verified. Do not start the rehearsal in the old `/home/sjnelson/johren-adventure-site` folder, and do not update that folder in place. Do not start the rehearsal from this document alone, and do not publish during the rehearsal. The checkout procedure is `docs/THINKPAD_OPERATIONS_CHECKOUT.md`.

Test Bistro Mine is fictional. Keep `TS-000004` and `TA-000099`. Do not reuse those ids for a real shop. Do not invoice this shop.

Checked against the repository and the live test page on 2 January 2027, Japan time. The live site was not changed.

## Is `demo=false` intentional?

Yes. Keep it.

| Record | `demo` | Role |
| --- | --- | --- |
| TS-000001 to TS-000003 | `true` | Built-in Bistro Turbo demonstrations |
| TS-000004 Test Bistro Mine | `false` | Fictional test of the real-merchant path |

`demo=false` is appropriate because the real-merchant tools refuse several rehearsal steps when `demo` is true:

- monthly editions
- custom sticker upload
- map place id
- date preview
- the Signature shop puzzle

The public page still says it is a fictional test merchant because `fictional` is `true`. That label should stay. `demo=false` does not make Bistro Mine a paying shop.

Do not change `demo` during the rehearsal unless a later review finds a specific fault.

## Current test record

| Item | Current state |
| --- | --- |
| Merchant | TS-000004, Signature / `premium`, accepting guests |
| Public page | https://johrenadventure.com/shops/TS-000004/ |
| Customer QR | TA-000099 opens that shop |
| Place id on the merchant | `test_bistro_mine` |
| Map pin | Missing. No place with that id is on the map. |
| Shop character field | Empty |
| Shop sticker | Chef Minou artwork is present |
| January edition MC-000001 | Scheduled, with sticker, wallpaper, calendar, and sample music links |
| January puzzle | Empty. A puzzle picture file exists but is not assigned. |
| February edition MC-000002 | Scheduled shell. Same sticker. No calendar, puzzle, or music. |
| Private register | Not yet kept as an office file |
| Merchant backup | Use **Back up now** before any local rehearsal change. Opening Merchant rewards only reads the records. |
| Restoration | If `tools/puzzle-admin/backups/restore-journal.json` exists, stop and recover it before editing. |

## How to mark a check

- **Existing**: the tool or page can already do this.
- **Missing**: the rehearsal cannot finish this with the current tools or current test content.
- **Hold**: do not do this until the separate ThinkPad operational checkout is verified, or until Steve approves a publish.

## 1. Merchant registration

| Check | Kind | Pass when |
| --- | --- | --- |
| Separate operational checkout has been approved and verified | Hold | `/home/sjnelson/johren-adventure-operations` is the running checkout. The old folder is intact and its servers are stopped. |
| ThinkPad check has already confirmed `admin.secret`, `artwork/`, and the private QR registry | Hold | `sh tools/check-operations.sh` shows those files present, and no unfinished restoration journal |
| Admin opens at http://127.0.0.1:8770/ | Existing | Sign-in works. Only one Admin is running. |
| Merchant rewards shows TS-000004 | Existing | Name is Test Bistro Mine, tier `premium`, marked Real merchant. Opening the page does not rewrite the records. |
| Merchant backup | Existing | **Back up now** writes a zip and checks its checksums. Keep the download off this computer. |
| The page still says it is a fictional test merchant | Existing | Japanese and English local pages show the test label |
| A private rehearsal note can be kept without using a real contact | Existing procedure | Use the fictional example only |
| New merchant button | Existing, do not use for this rehearsal | Bistro Mine already has its id |

## 2. Map pin creation

| Check | Kind | Pass when |
| --- | --- | --- |
| Merchant record already stores place id `test_bistro_mine` | Existing record, incomplete link | The id is present |
| A map place with that id | Missing | Map search does not find it today |
| Map Manager can add a merchant place | Existing tool | A new place can be saved locally |
| New place id | Existing behaviour | Map Manager assigns an id such as `p_...` if the form does not keep a chosen id |
| Merchant rewards accepts the place id | Existing | The copied id saves on TS-000004 |
| Local map shows the pin | Existing, after the local save | Merchant filter shows the new pin |
| Gold or blue pin for this test shop | Needs Steve's decision | Do not treat pin colour as settled |
| Live map shows the pin | Hold | Only after an approved publish |

During the later rehearsal, create the pin locally, copy the permanent id, and save that id on TS-000004. Do not publish.

## 3. Shop character

| Check | Kind | Pass when |
| --- | --- | --- |
| Signature plan copy mentions the shop's own character | Planned offer | Not the same as the current Admin screen |
| Merchant `character` field | Empty | No catalogue character is assigned |
| Admin character picker | Missing from the current Merchant rewards screen | The save form does not offer a character choice |
| Custom sticker artwork | Existing | Chef Minou sticker is already on the January and February editions |
| Catalogue characters | Existing for demonstration shops | Real-merchant editions award the edition sticker, not the catalogue character |

For this rehearsal, treat Chef Minou as the shop sticker. Record the dedicated character step as missing until Steve decides whether a catalogue character, the sticker, or a new character workflow is the Signature character.

## 4. Shop puzzle

| Check | Kind | Pass when |
| --- | --- | --- |
| Puzzle engine for a non-demo Signature shop | Existing | The shop page can show a puzzle when the current edition has a picture |
| January puzzle picture on the edition | Missing | MC-000001 `puzzle` is empty |
| Puzzle picture file | Present but unused | `site/media/merchants/bistro_mine/bistro_mine_cafe_puzzle.jpg` |
| Assigning the picture in Merchant rewards | Existing | Upload or path can be saved on the edition |
| One piece per Tokyo day | Existing | Local preview can be used later |
| Live puzzle | Hold | Only after an approved publish |

## 5. QR generation and validation

| Check | Kind | Pass when |
| --- | --- | --- |
| TA-000099 exists and is assigned to `/shops/TS-000004/` | Existing | Public lookup and the live QR already work |
| Merchant rewards can show and print the QR | Existing | Print TA-000099 |
| A new customer QR or recruitment QR can be issued | Existing | Do not issue a replacement for TA-000099 during the rehearsal |
| Write `site/data/qr/destinations.json` | Existing | Needed after a local QR change |
| Live QR still opens Bistro Mine | Existing | https://johrenadventure.com/q/TA-000099 |
| Changing the live QR | Hold | Do not publish |

## 6. January and February calendars

| Check | Kind | Pass when |
| --- | --- | --- |
| January calendar on MC-000001 | Existing | Local January page shows the calendar |
| February calendar on MC-000002 | Missing | February calendar path is empty |
| Calendar upload in Merchant rewards | Existing | A February picture can be added later |
| Date preview | Existing | Local page can be opened with a chosen Tokyo date |

## 7. Sticker collection

| Check | Kind | Pass when |
| --- | --- | --- |
| January sticker MC-000001 | Existing | Local shop page can award Chef Minou |
| February sticker MC-000002 | Existing artwork, same picture | The February edition already points at the Chef Minou sticker |
| Collection stays on the visitor's phone | Existing | Do not clear browser collections |
| Live sticker check | Hold | Only after the ThinkPad rehearsal, and only on the already published test page unless a new publish is approved |

## 8. BGM delivery

| Check | Kind | Pass when |
| --- | --- | --- |
| Public demonstration playlist | Existing | Business Demo Playlist |
| January shop music links | Existing | MC-000001 has sample music links to the SanSymeon music pages |
| February music links | Missing | MC-000002 has no music links |
| Admin music upload | Partial | Merchant rewards can store an audio file path |
| Shop music card | Existing, but it reads the edition music links | An uploaded audio file alone does not put the music card on the shop page |
| Setting those music links from Admin | Existing | The edition form has **Music video Japanese** and **Music video English** |

Record BGM delivery as partly ready. The music links can be set in Admin. Do not promise that an Admin music upload alone completes the shop music card. February still has no music links. Its shared Chef Minou artwork is already the scheduled-edition picture and must not be replaced during this preparation.

## 9. Postcard production

| Check | Kind | Pass when |
| --- | --- | --- |
| Postcard Studio opens | Existing, after ThinkPad files are present | A design can be saved locally |
| Printed address stays `https://johrenadventure.com/q/TA-000099` | Existing | The QR id does not change |
| Export PNG, JPEG, or PDF | Existing | A print file can be made locally |
| Private postcard registry backup | Existing | Download the registry backup before changes. Also press **Back up now** on Merchant rewards. |
| Publication dry run | Existing | `sh tools/publish-site.sh --dry-run` writes nothing. Do not run a real publish. |
| Publication guard | Existing | A private-data problem stops publication. Missing collectible artwork is reported as a warning. |
| Printing a new real-shop card | Hold | Not part of this preparation |

The rehearsal may open the existing TA-000099 design if it is on the ThinkPad. Do not allocate a new id for Bistro Mine.

## 10. Monthly renewal

| Check | Kind | Pass when |
| --- | --- | --- |
| Private register month records | Procedure ready, office file not yet created | Use the fictional example only |
| Payment confirmation | Not applicable | Bistro Mine is not a paying shop. A missing payment on a real shop is a hold, not an automatic suspension. |
| February content prepared | Incomplete | Sticker exists. Calendar, puzzle, and music do not. |
| This month and next overview | Existing | Merchant rewards lists current and upcoming editions |
| Live renewal publish | Hold | Not approved |

## 11. Cancellation and deactivation

| Check | Kind | Pass when |
| --- | --- | --- |
| Accepting guests can be turned off | Existing, local test only | Local page shows that the shop is not receiving guests. This rehearsal switch is not a payment suspension. |
| Merchant id and QR id remain | Existing rule | Do not delete TS-000004 or TA-000099 |
| QR can be set inactive | Existing | Do not do this on the live test QR during preparation |
| Private status cancelled | Procedure ready | Use only on a rehearsal copy |
| Live deactivation | Hold | Requires a later approved publish |

After a local deactivation test, turn **Accepting guests** back on before leaving the rehearsal, unless Steve asks to leave it off. Do not publish either state during the rehearsal.

## Rehearsal stop points

Stop and do not continue if:

- the ThinkPad private files are missing
- the old ThinkPad folder and the new checkout would both run Admin
- a restoration journal is unfinished and cannot be recovered
- TS-000004 or TA-000099 is missing
- a step would publish the site
- the publication guard reports private merchant data in `site/`
- a step would use a real shop's contact or payment details
- a step would delete a merchant id, QR id, or visitor collection
