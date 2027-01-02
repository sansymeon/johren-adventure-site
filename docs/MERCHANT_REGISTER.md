# Private merchant register

The register is the office record of enquiries, plans, payments, and renewals. It is not part of the public website.

## Where it lives

On the office computer, create:

`tools/merchant-register/register.json`

That folder is gitignored. Do not commit it. Do not publish it. `tools/publish-site.sh` refuses a publish that contains it.

Blank template, safe to copy:

`docs/templates/merchant-register.blank.json`

Fictional example, using Test Bistro Mine only:

`docs/templates/merchant-register.bistro-mine.example.json`

The example is not a real commercial record. Do not copy real shop contacts into Git.

## Schema

The file is one JSON object.

| Field | Meaning |
| --- | --- |
| `version` | `1` |
| `updated` | Date of the last edit, `YYYY-MM-DD`, Japan time |
| `merchants` | List of shop records |

Each shop record:

| Field | Meaning |
| --- | --- |
| `merchantId` | Public id once issued, for example `TS-000005`. Empty while the shop is only an enquiry. |
| `shopNameJa` / `shopNameEn` | Shop name |
| `contactName` | Person to contact |
| `contactLine` | LINE name or id, if given |
| `contactEmail` | Email, if given |
| `contactPhone` | Telephone, if given |
| `plan` | `free`, `light`, or `signature` |
| `adminPlan` | Matching Admin label: `free`, `standard`, or `premium` |
| `status` | `enquiry`, `agreed`, `awaiting payment`, `active`, `suspended`, or `cancelled`. A payment hold does not change this status. |
| `fictional` | `true` for a test record |
| `paymentMethod` | Method Steve has approved. Empty until then. |
| `paymentConfirmed` | Date money was confirmed, or empty |
| `paymentConfirmedBy` | Who confirmed it |
| `invoiceNumber` | Invoice id, or empty |
| `startMonth` | First service month, `YYYY-MM` |
| `renewalMonth` | Next month to confirm, `YYYY-MM` |
| `pagePath` | Public path, for example `/shops/TS-000005/` |
| `placeId` | Map place id, once the pin exists |
| `qrIds` | QR ids kept by this shop |
| `months` | List of monthly payment and delivery records |
| `notes` | Private notes, including a payment-hold decision. Never publish these. |

Each month record:

| Field | Meaning |
| --- | --- |
| `month` | `YYYY-MM` |
| `amountYen` | `0`, `2980`, or `4980` |
| `invoiceNumber` | Invoice for that month, or empty |
| `paymentConfirmed` | Date, or empty |
| `contentDelivered` | Date the live page was checked, or empty |
| `checkedBy` | Who checked the live page |
| `notes` | Private note for that month |

Do not store card numbers, passwords, or `admin.secret`.

## Editing procedure

1. Stop if the file is open in another program.
2. Copy the current register to a dated backup before editing.
3. Edit `tools/merchant-register/register.json` in a text editor.
4. Change one shop at a time.
5. Keep `merchantId`, once issued, unchanged.
6. Set `updated` to today's Japan date.
7. Save the file.
8. Open it again and confirm the JSON is still valid.
9. Do not copy the register into `site/`.

A simple validity check, from the Johren folder:

```sh
python3 -m json.tool tools/merchant-register/register.json > /dev/null
```

If that command fails, restore the backup. Do not publish.

## Backup requirements

GitHub is not a backup of this file.

After each editing day, and before any ThinkPad checkout change:

1. Stop Admin.
2. Copy `tools/merchant-register/` to a dated folder outside the project.
3. Keep that copy with the other private backups: `admin.secret`, `artwork/`, `tools/postcard-studio/data/`, and `tools/puzzle-admin/data/`.
4. The merchant **Back up now** zip does not replace this register copy. The register is an office file, not a public merchant record.
5. Do not put the register in a public website backup.
6. Do not copy the register into a second running Admin checkout.

## Monthly operating workflow

1. Open the private register.
2. List shops whose status is `active`.
3. For each paid shop, confirm the current month is paid. If it is not, open a payment hold and follow `docs/PAYMENT_RENEWAL.md`. Do not change the status to `suspended` unless Steve explicitly approves a suspension. Record the decision in `notes`.
4. Prepare the next public month only for shops whose payment is confirmed, or for a free listing that should remain visible. A payment hold does not by itself hide the shop or change its QR.
5. After an approved publish, and after the live page is checked, set `contentDelivered` for that month.
6. Update `renewalMonth`.
7. Back up the register.

## Test Bistro Mine

`TS-000004` may appear in a rehearsal copy of the register. Mark it `fictional: true`. It is not a paying shop, and it has no invoice.
