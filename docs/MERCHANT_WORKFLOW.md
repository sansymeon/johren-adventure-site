# Merchant workflow

This is the short path for Steve and ChatGPT. It uses the existing Admin screens. It does not require reading the source code.

Start Admin from the Johren folder:

```sh
sh tools/start.sh
```

- Shop preview: http://127.0.0.1:8765/
- Admin: http://127.0.0.1:8770/

Do not publish unless Steve has approved that publish.

## Tools by stage

| Stage | Tool | What to do there |
| --- | --- | --- |
| Enquiry | LINE or email, then the private register | Record the shop. Do not open a map pin yet. |
| Plan and payment | Private register, and an invoice prepared by hand | Follow `docs/PAYMENT_RENEWAL.md`. |
| Shop record | Admin → Merchant rewards | Create or open the shop. Save names, plan, and place id. |
| Map pin | Admin → Map Manager | Add the place. Copy the permanent id back to Merchant rewards. |
| QR | Admin → Merchant rewards, then QR Registry | Issue or check the code. Write the public QR file. |
| Sticker, calendar, puzzle | Admin → Merchant rewards | Save the monthly edition and upload the pictures. |
| Postcard | Admin → Postcard Studio | Design and export the card. This does not publish. |
| Local review | Shop preview | Open the shop page, the QR page, and the map. |
| Publish | Admin home, or `tools/publish-site.sh` | Only after approval. |
| Monthly renewal | Private register, then Merchant rewards | Confirm payment, prepare next month, publish after approval. |
| Suspension | Merchant rewards | Turn off **Accepting guests**. Keep the ids. |

Postcard Studio, QR Registry, Map Manager, and Merchant rewards are pages inside Admin. They do not need a second launcher.

## Simple path for a new shop

1. Record the enquiry in the private register.
2. Agree the plan. For a paid plan, wait for the payment rules Steve has approved.
3. In Merchant rewards, press **New merchant**. Keep the new `TS-` id.
4. Fill in the Japanese and English details and save.
5. In Map Manager, add the place and save it locally.
6. Copy the permanent place id into Merchant rewards and save.
7. Issue the customer QR. If a recruitment card is needed, issue that as a separate code.
8. In QR Registry, write `site/data/qr/destinations.json`.
9. Add the sticker and, if the plan includes them, the calendar and puzzle.
10. Open the local shop page and the local map.
11. Stop. Ask Steve before publishing.
12. After an approved publish, check the live page and live QR, then mark the private register `active`.

## What each plan can use today

| Item | Free | Light | Signature |
| --- | --- | --- | --- |
| Shop page | Yes | Yes | Yes |
| Map pin | Yes, after the pin is created | Yes, after the pin is created | Yes, after the pin is created |
| Customer QR | Yes | Yes | Yes |
| Sticker | Catalogue or shop sticker, depending on setup | Shop sticker or chosen pool | Monthly shop sticker |
| Calendar | No | No | Yes, when the month has a calendar picture |
| Shop puzzle | No | No | Yes, when the month has a puzzle picture |
| Website link | No | No | Yes, when a website is saved |
| Shop music card | No | No | Yes, when the month has music links |
| Postcard | Optional | Optional | Optional |

The demonstration plan cards also mention BGM certificates, catalogue tracks, original songs, and monthly video. Those are SanSymeon creative items. They are not completed by the Johren Admin screens.

## Bistro Mine

Use `docs/BISTRO_MINE_REHEARSAL.md`. Do not start that rehearsal until the ThinkPad has been verified. Do not create a second test merchant for it.

## If a screen is missing

Restart Admin:

```sh
sh tools/start.sh restart
```

Then sign in again. Do not use port 8791.
