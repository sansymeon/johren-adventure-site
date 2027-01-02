# Merchant onboarding

This is the manual path from a shop enquiry to a published listing. There is no automatic signup and no card payment on the website.

The payment steps are in `docs/PAYMENT_RENEWAL.md`. The private register is in `docs/MERCHANT_REGISTER.md`. The short operator path is in `docs/MERCHANT_WORKFLOW.md`.

SanSymeon handles the commercial conversation, music, art, and SNS. Johren / Turbo handles the map listing, QR codes, shop page, and customer collection.

## Plans

| Public plan | Monthly price | What the shop is buying |
| --- | --- | --- |
| Free | ¥0 | Basic map listing, shop information, and GPS check-in |
| Light | ¥2,980 tax included | The free listing plus the Light items agreed in the consultation |
| Signature | ¥4,980 tax included | The free listing plus the Signature items agreed in the consultation |

The public shop pages currently invite a free listing. Do not promise a paid plan on the website until Steve has agreed the offer with the shop.

Internal admin labels `standard` and `premium` mean Light and Signature. Keep the public names in the private merchant register.

## Two kinds of record

Keep these apart.

**Private merchant register.** Shop contact, plan, payment, and renewal. Stays on the office computer. Never publish it.

**Public Turbo data.** Shop name, page, map pin, QR destination, and collectible files. These become public only after review and publish.

A test record such as TS-000004 / TA-000099 is not a real merchant. Do not reuse a test id for a paying shop.

## Private register fields

Create one private record per shop:

- Merchant id, once issued, for example `TS-000005`
- Shop name in Japanese and English
- Contact name, LINE or email, and telephone if given
- Plan: free, light, or signature
- Status: enquiry, awaiting payment, active, suspended, cancelled
- Payment method and the date payment was confirmed
- Subscription start month, in Japan time
- Next renewal month
- Public page path and QR ids
- Notes that must not appear on the website

Suggested private file, not in Git:

`tools/merchant-register/register.json`

Copy `docs/templates/merchant-register.blank.json` to that path when the office register is first created. Do not put real contacts in Git.

## Onboarding steps

1. Receive the enquiry on LINE or email. Do not add a map pin yet.
2. Agree the plan. For a paid plan, send the amount and the payment instructions Steve uses. Do not invent a new payment channel in the website.
3. Record the enquiry in the private register as `enquiry` or `awaiting payment`.
4. When a paid plan is used, wait until payment is confirmed. Then set `payment confirmed` and the start month.
5. In Admin, create the public merchant record and keep the new `TS-` id. Do not reuse TS-000001 to TS-000004.
6. Issue QR ids from the QR registry. A recruitment card and a customer card are different codes. Printed codes stay `https://johrenadventure.com/q/TA-######`.
7. Add the map pin with the map manager. A free listing uses the ordinary discovery pin. A gold pin is not automatic.
8. Write the public QR file with **Write site/data/qr/destinations.json**.
9. Review the local shop page, QR address, and map pin.
10. Press **Back up now**. Run `sh tools/publish-site.sh --dry-run`. Publish only after Steve approves, using `tools/publish-site.sh`. Opening Merchant rewards does not create or rewrite the merchant records.
11. Send the shop the public page and QR only after the live page has been checked.
12. Set the private register status to `active`.

If payment is not confirmed, do not publish a paid listing. A missing or late payment is a hold for review. It does not itself suspend the shop, hide the page, or change the QR. Ask Steve before any suspension, and record that decision in the private register.

## What the shop should be told

- An enquiry does not itself put a pin on the map.
- A printed QR keeps the same address after the shop is assigned.
- Customer collection stays on the visitor's phone.
- Music, art, and SNS work, when requested, is arranged with SanSymeon.
- The public music sample is the Business Demo Playlist. Individual artist playlists are chosen later in consultation.
