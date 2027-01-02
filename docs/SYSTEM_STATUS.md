# System status

Checked 2 January 2027, Japan time. This is the current operating picture. Older audits in `docs/readiness-audit.md` and `docs/phase-2-plan.md` are historical.

## Source of truth

| What | Where it lives now |
| --- | --- |
| Live Johren / Turbo site | https://johrenadventure.com on Netlify site `johren-adventure` |
| Live SanSymeon site | https://sansymeon.com, published from GitHub `main` |
| Johren authoritative Git branch | `main` |
| Johren live website | Still Netlify deploy `6b38746ec9a3c7ca393b5d76`. A Git merge does not publish it. |
| Public merchant registry | `site/data/merchants/merchants.json` |
| Public QR lookup | `site/data/qr/destinations.json` |
| Private QR registry, postcard designs, admin password, artwork masters | Only on the office computer. Not in Git. |

The Git branch above now matches the public files on the 2 January 2027 production deploy, except:

- Netlify stores a `netlify.toml` that is not served publicly. The repository copy used for local preparation is the root `netlify.toml`.
- Netlify does not list `_redirects` or `_headers` as ordinary files. Keep `site/_redirects` and `site/_headers` in every publish. The QR address `/q/TA-######` depends on that rewrite.

Do not publish a Johren change until Steve approves that publish.

Netlify production branch is `main`, the publish directory is `site`, and automatic builds are stopped. See `docs/NETLIFY.md`.

`main` is the permanent authoritative branch for future Johren work. The consolidation merge is `ad9b7c6f96b035e6518d1e540d3bf1ec690ec36e`. The older branches were kept. The live website remains the 2 January 2027 deploy until a later approved publish.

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

- No payment system. Payment is manual. The operating procedure is in `docs/PAYMENT_RENEWAL.md`. Several payment decisions still need Steve's approval.
- Bistro Mine has no map pin, shop character, or shop puzzle.
- The private merchant payment register is not yet kept on the ThinkPad. A blank template and a fictional example are in `docs/templates/`.
- A full ThinkPad rehearsal has not been run from this handover. The checklist is `docs/BISTRO_MINE_REHEARSAL.md`. Do not start it until the ThinkPad has been verified.

## Backup taken for this reconciliation

A copy of the live public merchant registry, QR lookup, and merchant media was saved on 2 January 2027 as `johren-production-backup-2027-01-02`. Archive SHA256: `eb7e05269377514ffe4ff89f4285fc8b1fd1c9739c3e06e3a0a1a3e527c4c53a`.

A complete published-site backup of deploy `6b38746ec9a3c7ca393b5d76` was also taken the same day as `johren-published-site-backup-2027-01-02`. Archive SHA256: `edeea28300fbcd98cdcf3364a28684667f8cdda210608c4f6c2fb8f02aa39c35`.

Both backups contain public site files only. They do not contain `admin.secret` or the private postcard registry. The deploy id remains the reliable live-site restore point.
