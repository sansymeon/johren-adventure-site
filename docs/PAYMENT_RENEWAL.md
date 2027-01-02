# Payment and renewal

This is the manual procedure for Free, Light, and Signature. There is no card checkout and no automatic billing.

Use Japan time. Keep money records in the private merchant register. Do not put them on the website.

Public names and prices:

| Public plan | Admin label | Monthly price |
| --- | --- | --- |
| Free | `free` | ¥0 |
| Light | `standard` | ¥2,980 tax included |
| Signature | `premium` | ¥4,980 tax included |

The public Johren shop page currently offers a free map listing. Light and Signature are planned paid plans. Do not tell a shop that a paid plan has started until Steve has approved that offer.

SanSymeon handles the commercial conversation, music, art, and SNS. Johren handles the map listing, shop page, QR, and customer collection.

## Decisions that still need Steve's approval

Do not invent these. Stop and ask.

1. Whether a paid plan may be offered to a real shop yet.
2. Which legal name issues the invoice: SanSymeon Productions, Johren / Turbo Adventures, or another name.
3. The payment method and the exact payment instructions. Do not write bank details into Git, chat logs meant for publication, or the public site.
4. Whether the first paid month is due before the listing goes live.
5. The invoice number series and whether a qualified invoice is required.
6. The late-payment grace period.
7. Whether a late or unpaid paid listing is hidden, or only the paid extras are withheld.
8. The refund rule, if any.
9. Whether a free listing uses a blue discovery pin or a gold merchant pin. The public free-listing page says a blue discovery pin. Map Manager's merchant pin is gold.
10. The exact Light and Signature items that may be promised. The demonstration plan cards include music, video, and character items that are not all produced by the Johren tools.
11. Who may confirm that money has arrived.

Until those are decided, prepare drafts only. Do not send an invoice, and do not publish a paid listing.

## 1. Initial enquiry and service selection

1. Receive the enquiry on LINE or email. The public pages already offer those two routes.
2. Record the shop in the private register as `enquiry`. Do not create a map pin yet.
3. Ask what the shop wants: a free listing, Light, Signature, or creative work from SanSymeon.
4. Explain only what Steve has approved. If paid plans are not yet approved for sale, say that the current public offer is a free listing, and that paid plans can be discussed.
5. For creative work, hand the conversation to SanSymeon. Do not add a SanSymeon price unless Steve has set one.
6. Set the private plan to `free`, `light`, or `signature`. Leave the status `enquiry` until the shop agrees.

An enquiry does not put the shop on the map.

## 2. Merchant agreement and registration

1. Write down the agreed plan, start month, and what will be delivered.
2. Keep that agreement with the private register. Do not publish the contact details.
3. For a free listing, payment is not required. Set status to `agreed`.
4. For a paid plan, set status to `awaiting payment` until money is confirmed.
5. Do not issue a public `TS-` id until Steve has agreed that this shop may be prepared. A test id such as `TS-000004` is not reused for a real shop.

## 3. Invoice preparation

There is no invoice tool. Prepare the invoice by hand, outside the website.

For a paid month, the draft invoice needs:

- Invoice number, once Steve has approved the series
- Invoice date
- Shop name and billing contact
- Plan name: Light or Signature
- Month being charged
- Amount: ¥2,980 or ¥4,980, tax included
- Payment instructions supplied by Steve
- Due date, once Steve has set one

A free listing has no invoice.

Save the invoice number and date in the private register. Keep the invoice file with the private register, not in `site/`.

Do not send the invoice until Steve has approved the decisions listed above.

## 4. Payment confirmation

1. Wait until the agreed payment can be seen.
2. Record the month, amount, date seen, and who confirmed it.
3. Do not store a card number.
4. Set `paymentConfirmed` to the confirmation date.
5. If the money has not arrived, leave the status `awaiting payment`. Do not publish a paid listing.

Free listings skip this step.

## 5. Service commencement

Start the public service only after the private record is ready, and after any required payment is confirmed.

1. In Admin, create or open the merchant. Keep the new `TS-` id.
2. Enter the Japanese and English shop details.
3. Set the Admin tier to `free`, `standard`, or `premium`.
4. Add the map pin in Map Manager. Copy the permanent place id into Merchant rewards.
5. Issue the QR codes. A customer card and a recruitment card are different codes.
6. In QR Registry, press **Write site/data/qr/destinations.json**.
7. Prepare only the items that plan includes. See `docs/MERCHANT_WORKFLOW.md`.
8. Review the local shop page, QR address, and map pin.
9. Press **Back up now**. Run `sh tools/publish-site.sh --dry-run`. Publish only after Steve approves, using `tools/publish-site.sh`. A private-data problem stops publication. Missing collectible artwork needs an explicit confirmation.
10. Open the live page and the live QR.
11. Send the shop the public page only after that check.
12. Set the private status to `active`, and record the start month.

If payment is required and not confirmed, stop before publication.

## 6. Monthly renewal

A renewal is the next paid month.

1. Before the current month ends, list private records that are `active` and paid.
2. Send the next invoice only after Steve has approved invoicing.
3. When payment for the new month is confirmed, record it.
4. Prepare the next month's public items.
5. Review locally.
6. Run the publication dry run. Publish only after approval, and only if the publish guard passes.
7. After the live page shows the new month, record `content delivered` and the new renewal month.

A free listing has no monthly payment. Still check that the listing should remain visible.

## 7. Content delivery records

Delivery means the live shop page shows the agreed items for that month.

Record in the private register:

- Month
- Plan
- What was checked: shop page, QR, sticker, and any calendar, puzzle, character, or music that the plan includes
- Live check date
- Who checked it

Do not mark delivery complete from a local preview alone.

## 8. Plan changes

1. Agree the new plan with the shop.
2. Record the change in the private register as a draft until Steve approves it.
3. If the price rises, confirm the new payment before publishing the extra paid items.
4. If the price falls, ask Steve whether the current month is refunded, credited, or left unchanged.
5. Change the private plan.
6. Change the Admin tier.
7. Add or stop only the items that belong to the new plan.
8. Publish after review.
9. Record the date the new plan became live.

Do not delete the merchant id or QR id when a plan changes.

## 9. Late payments

A missing or late payment is a payment hold for review. It is not an automatic suspension. The grace period is still unset, and Steve has not yet decided whether a later approved rule would hide a listing or only withhold paid extras. Until that decision, the hold itself changes nothing the customer can see or use.

1. Record the unpaid month and the date payment was expected in the private register.
2. Leave the private status unchanged. Leave **Accepting guests**, public visibility, QR function, and customer access unchanged.
3. Ask Steve whether to wait, send a reminder, or suspend service.
4. Do not suspend a real merchant unless Steve explicitly approves that suspension.
5. Record the approved decision in the private register.
6. Do not publish the next paid month's extras while payment is unconfirmed.
7. Keep the merchant id and QR ids. Do not delete records because a payment is late.

## 10. Suspension and cancellation

**Suspension** means the shop should stop receiving guests for now. A payment hold is not a suspension.

1. Ask Steve before suspending a real shop. Do not suspend unless he explicitly approves that suspension.
2. In Merchant rewards, turn off **Accepting guests** and save.
3. Leave the merchant id, QR id, and past customer collections in place.
4. Publish only after approval.
5. Set the private status to `suspended`, and record the approval in the private register.

**Reactivation** means a suspended shop may receive guests again.

1. Ask Steve before reactivating a real shop.
2. Turn **Accepting guests** back on and save.
3. Keep the same merchant id and QR ids.
4. Publish only after approval.
5. Set the private status to `active`, and record the decision.

**Cancellation** means the shop has left.

1. Ask Steve before cancelling a real shop.
2. Suspend the public listing as above, after that approval.
3. Archive unused future editions. Do not delete past editions.
4. Do not delete `TS-` or `TA-` ids. A printed QR must keep resolving.
5. Set the private status to `cancelled`.
6. Keep the private payment history.

A cancelled printed QR should still open a safe page. Do not remove the rewrite or the QR id.

## What not to do

- Do not take payment on the website.
- Do not publish a paid listing before payment is confirmed, unless Steve approves an exception.
- Do not put invoice files, bank details, or contact lists in Git.
- Do not use Test Bistro Mine as a paying merchant.
