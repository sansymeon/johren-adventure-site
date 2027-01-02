# Merchant backup and recovery

Merchant records, QR assignments and the published QR destinations live in files in this repository. A backup is a single zip you can keep outside the repository. There is no schedule. Make one before any change you would not want to lose, and always before deploying.

Player progress is not in these files. It is stored in each player's browser and is never touched by a backup or a restore.

## Make a backup

1. Start Admin (`sh tools/start.sh`) and open Merchant rewards.
2. Press **Back up now**. Opening Merchant rewards only reads the records. It does not create the backup, the private sidecar, or private artwork.
3. The zip is written to `tools/puzzle-admin/backups/merchants/merchant-backup-YYYYMMDD-HHMMSS.zip` and the browser offers it for download. Earlier backups are listed on the same page, each with a download link.

The folder `tools/puzzle-admin/backups/` is listed in `.gitignore`. Backups are not committed and are not deployed. Copy the downloaded zip somewhere that is not this computer, for example a cloud drive or a USB stick. A backup that lives only on the machine that broke is not a backup.

## What is in the zip

| Path inside the zip | What it holds |
| --- | --- |
| `site/data/merchants/merchants.json` | Every merchant record that is public: tier, enabled flag, texts, reward pool, scheduled, active and archived editions |
| `tools/puzzle-admin/data/merchants-private.json` | Private sidecar: Premium assets kept while a shop is below Premium, and draft editions. Not part of the public site (see below) |
| `tools/postcard-studio/data/registry.json` | The QR registry: which `TA-` code belongs to which merchant, status, destination, counter |
| `site/data/qr/destinations.json` | The public list that `/q/TA-xxxxxx` reads |
| `site/data/places/overrides.json`, `overrides.js` | Map place data that merchants refer to |
| `site/media/merchants/…` | Public art the merchants uploaded |
| `tools/puzzle-admin/data/private-media/…` | Private art: draft editions, tier-hidden calendars and extra photos, photos taken off a page. Never deployed |
| `tools/postcard-studio/data/designs/…` | Saved postcard designs |
| `manifest.json` | When it was made, the git commit it was made on, and a SHA-256 for every file |

## Restore

A merchant backup contains shared records: every merchant in `merchants.json`, the QR registry, the public destinations, map overrides, postcard designs and merchant media. Restoring it can change more than one merchant.

Restoring replaces the current files with the backup's files. It does not delete files that are not in the zip. Staging alone does not make a multi-file restore atomic. The restore is a transaction:

1. The chosen backup is checked against its manifest.
2. A fresh backup of the current state is written and verified.
3. A journal is written before any active file changes.
4. Every replacement file is staged and checked.
5. Only then are active files replaced.
6. If the process stops during replacement or rollback, the next Admin start, publish, or restore rolls the unfinished transaction back from the verified fresh backup.
7. Temporary `.restore-part` files and the staging folder are removed after a successful restore or a verified rollback.

Admin editing and publication stay blocked while the journal is unfinished. One operation lock prevents a restore, an Admin write, and publication from running at the same time. Run only one Admin, and only against one checkout.

An interrupted restore is rolled back to the pre-restoration backup, even if every replacement had already been written and the process stopped before the journal was cleared.

These cases cannot be repaired automatically:

- The journal and the pre-restoration backup are both lost.
- The disk or filesystem loses writes that were reported as complete, including some network filesystems that do not honor `fsync`.
- The only copy of the fresh backup is on a disk that has failed.
- The backups folder itself is missing or unreadable.

Keep the downloaded backup somewhere other than this computer. Do not copy an unfinished journal into another checkout. Recover it in the checkout that started the restore.

1. **Stop Admin.** Press Ctrl+C in its terminal. The restore refuses to run while Admin is listening on port 8770.
2. Look first. This changes nothing:

   ```bash
   python3 tools/puzzle-admin/restore-merchant-backup.py ~/Downloads/merchant-backup-20261203-062330.zip
   ```

   It checks every file against the manifest, then lists the files that are new or different.
3. Apply it:

   ```bash
   python3 tools/puzzle-admin/restore-merchant-backup.py ~/Downloads/merchant-backup-20261203-062330.zip --apply
   ```

   Before writing, it makes and verifies a fresh merchant backup zip in `tools/puzzle-admin/backups/merchants/`. If the restore stops, recovery uses that zip. To undo a finished restore, restore that fresh zip.
4. Start Admin again and open Merchant rewards. Check the merchant list and the QR codes.
5. Do not publish the restored state until Steve approves that publish. Use `sh tools/publish-site.sh --dry-run` first. Never use a direct `netlify deploy`.

## The private sidecar

Premium assets that are switched off after a downgrade, and draft editions, are not written to the public `merchants.json`. They are kept in `tools/puzzle-admin/data/merchants-private.json`, which sits in a git-ignored folder and is never deployed. Admin merges it back in when it loads, so the Admin screens look the same as before. It is included in every backup and restored with it.

- It exists only on this computer. If you lose the computer and have no backup zip, the retained website, calendar and puzzle of downgraded shops, and unreleased drafts, are lost. The pictures stay in `site/media/merchants/`, so they can be set again by hand.
- Opening Merchant rewards does not move retained or draft data. A migration happens only when an operator saves a merchant or runs the explicit privatize command. That command writes and verifies a backup first.
- If the sidecar cannot be read, Admin stops with an error instead of writing. Fix or restore the file and start again.

## Private artwork and the publish check

Artwork that must not be public is kept outside `site/`, in `tools/puzzle-admin/data/private-media/<shop>/`. A record refers to it as `/private-media/<shop>/<file>`, which only the signed-in Admin can open.

| Artwork | Where it lives |
| --- | --- |
| Draft edition (file, wallpaper, calendar, puzzle, music) | private-media |
| Calendar kept while a shop is below Premium, extra photos kept below Standard, photos taken off a page | private-media |
| Edition calendar and puzzle kept after a downgrade, when the edition has not started | private-media |
| Scheduled edition | `site/media/merchants/` (public from the deploy, before its start date; keep it a draft until you want it published) |
| Active or archived edition, including a downgraded merchant's puzzle picture for an edition players already hold | `site/media/merchants/` so a player's saved puzzle can still be shown |

Moves are copy first, then save the records, then delete the old copy. A file that a public page also uses is never moved. Only files in the shop's own folder move by themselves.

`tools/publish-site.sh` is the only publication command. It runs the existing preflight, the player persistence test, the merchant puzzle test, and `tools/puzzle-admin/publish_guard.py`.

- A private-data problem is a hard failure. Typing `yes` cannot bypass it, and it cannot bypass the preflight.
- Missing collectible artwork is a warning. A real publish needs an explicit confirmation. A dry run reports the warning and writes nothing.
- `--dry-run` does not optimize artwork, rewrite merchant records, or deploy.

Files that were created before this check (a draft still in `site/media/merchants/`) are moved once with `python3 tools/puzzle-admin/privatize-merchant-media.py` (dry run) and `--apply` (makes and verifies a backup first, refuses while Admin is running). Restoring a backup puts private files back in `private-media`.

## Restoring one thing only

Open the zip with any unzip tool and copy out just the file you need, for example `site/data/qr/destinations.json`. Stop Admin first. After copying `merchants.json` or `registry.json` on its own, open Merchant rewards once: Admin reads both and brings them back into agreement, with the registry as the owner of QR assignments.

## If the registry is lost but destinations.json survived

Admin imports every code it finds in `site/data/qr/destinations.json` that the registry does not know, so printed codes such as `TA-000099` keep working and are never reissued. The reserved range `TA-000002` to `TA-000009` is never issued either, until that reservation is lifted on purpose in `tools/postcard-studio/store.py` (`RESERVED_IDS`).

## Checking a backup is good

Run the restore command without `--apply`. A damaged zip stops with a checksum error. A good one lists the files and says how many would change.
