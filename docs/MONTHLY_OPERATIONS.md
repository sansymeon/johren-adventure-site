# Monthly merchant operations

Use Japan time. Prepare the next month before the current month ends.

Payment, invoices, late payments, and renewals are in `docs/PAYMENT_RENEWAL.md`. The private register fields are in `docs/MERCHANT_REGISTER.md`.

This sheet is for an active shop. Test Bistro Mine may be used for a rehearsal, but its ids stay test ids.

## Each month

1. Open the private merchant register. List shops that are `active`.
2. For each paid shop, confirm the month has been paid. If payment is missing or late, open a payment hold for review. Do not change the private status, **Accepting guests**, public visibility, QR function, or customer access because of the hold. Do not publish the next month's paid content while payment is unconfirmed. Ask Steve whether to wait, send a reminder, or suspend. Record the approved decision in the private merchant register. Keep the merchant id and QR ids unchanged.
3. Press **Back up now**. Opening Merchant rewards only reads the records.
4. In Admin → Merchant rewards, check **This month and next**.
5. Prepare the next collectible, calendar, puzzle, and music links only where that shop's plan includes them.
6. Save the next edition as `scheduled`, with start and end dates in that month. A scheduled edition's artwork is public from the next deploy, before its start date.
7. Review the local shop page.
8. Run `sh tools/publish-site.sh --dry-run`. Publish only after approval. Do not publish while a restoration journal is unfinished.
9. After the live page shows the new month, record `content delivered` in the private register.

## Payment confirmation

There is no automatic billing.

For each paid shop, record:

- Month being paid
- Amount: ¥2,980 or ¥4,980
- Date the payment was seen
- Who confirmed it

Do not store card numbers.

## Renewal

A renewal is the next paid month.

1. Confirm payment for the new month.
2. Confirm the next edition is ready.
3. Run the publication dry run, then publish only after approval.
4. Update the private register renewal month.

If the shop does not renew, open a payment hold and ask Steve whether to wait, send a reminder, or suspend. Do not suspend the shop unless Steve explicitly approves that suspension. Record the decision in the private register. Do not delete the merchant id or QR id.

## Plan changes

1. Agree the new plan with the shop.
2. If the price rises, confirm the new payment before publishing the extra paid items.
3. Change the private register plan.
4. Change the public merchant plan in Admin.
5. Publish after review.

## Payment hold

A missing or late payment is a hold for review. It is not a suspension.

- Leave the private status as it is, usually `active`.
- Leave **Accepting guests**, the public page, the QR, and customer access unchanged.
- Do not publish the next paid month's extras while payment is unconfirmed.
- Ask Steve whether to wait, send a reminder, or suspend.
- Record the unpaid month, the date payment was expected, and Steve's decision in the private register.
- Keep the merchant id and QR ids.

## Suspension and cancellation

**Suspension** means the shop should stop receiving guests for now. Do not suspend a real merchant unless Steve explicitly approves that suspension.

- Ask Steve before suspending a real shop.
- After that approval, turn off **Accepting guests** in Admin.
- Leave the merchant id, QR id, and past customer collections in place.
- Publish the suspension only after approval.
- Mark the private register `suspended`, and record who approved it and when.

**Reactivation** means a suspended shop may receive guests again.

- Ask Steve before reactivating a real shop.
- After that approval, turn **Accepting guests** back on.
- Keep the same merchant id and QR ids.
- Publish the reactivation only after approval.
- Mark the private register `active`, and record the decision.

**Cancellation** means the shop has left.

- Ask Steve before cancelling a real shop.
- After that approval, suspend the public listing as above.
- Set any unused future edition to `archived`.
- Do not delete TA- or TS- ids. A printed QR must keep resolving.
- Mark the private register `cancelled`, and keep the private payment history.

## Content delivery

Delivery means the live shop page shows the agreed items for that month.

Check:

- Shop page opens in Japanese and English
- Customer QR opens that shop
- Current stamp can be received
- Calendar, puzzle, or music appear only if that plan includes them
- SanSymeon music link, when used, opens the agreed page

Record the check date in the private register.
