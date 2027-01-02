# System status

Checked 2 January 2027, Japan time. This is the current operating picture. Older audits in `docs/readiness-audit.md` and `docs/phase-2-plan.md` are historical.

## Source of truth

| What | Where it lives now |
| --- | --- |
| Live Johren / Turbo site | https://johrenadventure.com on Netlify site `johren-adventure` |
| Live SanSymeon site | https://sansymeon.com, published from GitHub `main` |
| Johren working production branch | `cursor/turbo-merchant-discovery-ac84` |
| Johren GitHub default branch `main` | Not the live site. Do not publish from it. |
| Public merchant registry | `site/data/merchants/merchants.json` |
| Public QR lookup | `site/data/qr/destinations.json` |
| Private QR registry, postcard designs, admin password, artwork masters | Only on the office computer. Not in Git. |

The Git branch above now matches the public files on the 2 January 2027 production deploy, except:

- Netlify stores a `netlify.toml` that is not served publicly. The repository copy used for local preparation is the root `netlify.toml`.
- Netlify does not list `_redirects` or `_headers` as ordinary files. Keep `site/_redirects` and `site/_headers` in every publish. The QR address `/q/TA-######` depends on that rewrite.

Do not deploy a Johren change until the pending reconciliation has been reviewed and approved.

Netlify is still configured with production branch `main` and publish directory `/`. Those settings have not been changed. See `docs/NETLIFY.md`.

The intended permanent branch is `main`, but only after automatic production deployment is stopped, the publish directory is `site`, and the consolidation is approved. Until then, `cursor/turbo-merchant-discovery-ac84` remains the working production branch.

## Commercial split

- SanSymeon Productions: merchant acquisition, music, art, and SNS promotion.
- Johren / Turbo Adventures: merchant participation, QR codes, maps, puzzles, and customer engagement.
- Public BGM demonstration: https://www.youtube.com/playlist?list=PLao9ru3iyFBw
- Individual artist playlists stay on the SanSymeon artist pages and are introduced during a merchant consultation.

Public Johren shop pages currently offer a free map listing. The planned paid plans are ¥2,980 and ¥4,980 per month, tax included. Those prices are not an automated checkout.

## Records that must be kept

| Record | Role |
| --- | --- |
| TS-000001 to TS-000003 | Fictional Bistro Turbo demonstrations |
| TS-000004 | Test Bistro Mine. Public page says it is a test shop. |
| TA-000099 | Customer QR for TS-000004 |
| TA-000011 to TA-000013 | Demonstration QR codes |
| TA-000001 and TA-000010 | Unassigned cards that open the shop introduction |

Do not delete or renumber these records.

## What is ready, and what is not

Ready for a careful operator:

- Public shop pages in Japanese and English
- QR scan through to a shop page
- January 2027 Bistro Mine sticker, calendar, and sample music link
- Local admin tools, once the ThinkPad files are present
- Player progress stays on the visitor's device

Not ready for a first paying merchant without a person following the manuals:

- No payment system. Payment is manual.
- Bistro Mine has no map pin, shop character, or shop puzzle.
- The private merchant payment register is not yet kept on the ThinkPad.
- A full ThinkPad rehearsal has not been run from this handover.

## Backup taken for this reconciliation

A copy of the live public merchant registry, QR lookup, and merchant media was saved on 2 January 2027 as `johren-production-backup-2027-01-02`. It contains public site files only. It does not contain `admin.secret` or the private postcard registry.
