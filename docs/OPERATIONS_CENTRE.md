# Operations Centre proposal

Keep this simple. The existing Admin home already lists the tools. A new system is not required before the Bistro Mine rehearsal.

## What already works

`sh tools/start.sh` starts both local servers:

- player site on port 8765
- Admin on port 8770

Admin home already links to Creator Studio, Puzzle Manager, Artwork Library, Map Manager, Postcard Studio, QR Registry, Merchant Manager, Merchant rewards, Settings, and Backup / Restore.

## Proposed first version

Add one private Admin page, **Operations**, that only links to:

- the existing Admin tools
- the operating manuals in `docs/`
- the local check `sh tools/check-operations.sh`
- the live shop pages

The page should stay on the office computer, behind the existing Admin password. It should not publish, take payment, or edit merchant records by itself.

## What not to build yet

- A second merchant database
- Online payments
- A public dashboard
- Automatic LINE intake

## Decision needed

Approve the Operations page only after the ThinkPad rehearsal shows that the current Admin home and these manuals are not enough.
