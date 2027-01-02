# Separate ThinkPad operations checkout

This procedure is for the ThinkPad only. Do not run it until it is approved. It does not publish, and it does not change the live website.

The existing folder `/home/sjnelson/johren-adventure-site` stays intact. The new checkout is `/home/sjnelson/johren-adventure-operations`. Do not run Admin from both folders. The two copies must not share mutable files, and they must not both listen on ports 8765 or 8770.

## Why a separate checkout

A normal `git pull` in the current ThinkPad folder is not safe while that working tree is dirty. Updating that folder in place risks mixing local edits with the recovered Admin tools. A new clone leaves the old folder untouched, so rollback is simply: stop the new servers and start the old folder again.

## What the repository already resolves by itself

- `tools/start.sh`, `tools/publish-site.sh`, `tools/check-operations.sh`, and the Admin scripts find the repository from their own location. They do not require the folder to be named `johren-adventure-site`.
- Admin listens on `127.0.0.1:8770`. The player site listens on `127.0.0.1:8765`.
- Publish preflight checks that the `origin` remote contains `johren-adventure-site`. A clone of that repository satisfies the check. The folder name does not matter.
- Creator Studio reads `artwork/` inside the checkout. Copy that folder. Do not leave it only in the old checkout.

## What still depends on the old machine layout

- `docs/THINKPAD_UPDATE.md` and some older notes hard-code `/home/sjnelson/johren-adventure-site`. Use the commands in this file for the new checkout.
- `tools/start.sh` writes `/tmp/turbo-site.pid`, `/tmp/turbo-admin.pid`, `/tmp/turbo-site.log`, and `/tmp/turbo-admin.log`. Those paths are shared by every checkout. Stop the old servers before starting the new ones. `sh tools/start.sh restart` stops any Python listener on ports 8765, 8770, and 8791.
- `site/media/source-map.json` records old `/home/sjnelson/japanese.jp/...` source paths. Those paths are an audit record. Serving the site does not open them.
- Publication still uses `/usr/bin/netlify` and the existing Netlify login on the ThinkPad. Do not publish as part of this move.
- Private files are gitignored. A clone does not contain `admin.secret`, `artwork/`, the QR registry, the private sidecar, private media, the merchant register, or merchant backups.

## Disk space

Measure before copying:

```sh
du -sh /home/sjnelson/johren-adventure-site
du -sh /home/sjnelson/johren-adventure-site/artwork 2>/dev/null || true
df -h /home/sjnelson
```

The new checkout needs room for a full clone plus a second copy of every private folder listed below. Keep at least that much free space, and keep the old folder until the new one has been accepted.

## Before approval

Do not create the new checkout, copy private files, or stop the current Admin until this procedure is approved.

## Synchronization, after approval

1. Stop the current servers from the old folder. Do not delete that folder.

   ```sh
   cd /home/sjnelson/johren-adventure-site
   sh tools/check-operations.sh
   # Stop Admin and the player site with Ctrl+C in their terminals,
   # or, only if those terminals are gone:
   # sh tools/start.sh restart
   # then stop the newly started processes before continuing.
   ```

   Confirm ports 8765 and 8770 are stopped.

2. Back up the old folder without changing it.

   ```sh
   STAMP=$(date +%Y%m%d-%H%M%S)
   BACKUP=/home/sjnelson/johren-adventure-backups/${STAMP}-before-operations-checkout
   mkdir -p "$BACKUP"
   cp -a /home/sjnelson/johren-adventure-site "$BACKUP/johren-adventure-site"
   ```

   Confirm the backup contains `admin.secret` if the old folder has that file. Do not print the password.

3. Clone a clean checkout of `main`. PR #12 is merged, so `main` is the reviewed merchant-administration branch. Do not clone over the old folder.

   ```sh
   git clone --branch main \
     git@github.com:sansymeon/johren-adventure-site.git \
     /home/sjnelson/johren-adventure-operations
   cd /home/sjnelson/johren-adventure-operations
   git rev-parse HEAD
   git status --porcelain
   ```

   The working tree must be clean. Record the commit. It must contain the recovered Admin tools, the restoration journal, and `tools/publish-site.sh`.

4. Copy private operational files. Copy; do not symlink. Do not copy the old `.git` directory, and do not copy an unfinished `restore-journal.json`.

   ```sh
   OLD=/home/sjnelson/johren-adventure-site
   NEW=/home/sjnelson/johren-adventure-operations

   copy_private() {
     if [ -e "$OLD/$1" ]; then
       mkdir -p "$NEW/$(dirname "$1")"
       cp -a "$OLD/$1" "$NEW/$1"
     fi
   }

   copy_private admin.secret
   copy_private artwork
   copy_private tools/postcard-studio/data
   copy_private tools/merchant-register
   copy_private tools/puzzle-admin/data
   copy_private tools/puzzle-admin/backups
   rm -f "$NEW/tools/puzzle-admin/backups/restore-journal.json"
   rm -rf "$NEW/tools/puzzle-admin/backups/restore-stage"
   chmod 600 "$NEW/admin.secret"
   ```

   If the old folder has an unfinished restoration journal, stop and recover it in the old folder before copying backups.

5. Verify the copies.

   ```sh
   cd /home/sjnelson/johren-adventure-operations
   for item in admin.secret artwork tools/postcard-studio/data tools/merchant-register tools/puzzle-admin/data tools/puzzle-admin/backups; do
     if [ -e "/home/sjnelson/johren-adventure-site/$item" ]; then
       diff -rq "/home/sjnelson/johren-adventure-site/$item" "$item"
     fi
   done
   sha256sum site/data/merchants/merchants.json site/data/qr/destinations.json
   sha256sum /home/sjnelson/johren-adventure-site/site/data/merchants/merchants.json \
     /home/sjnelson/johren-adventure-site/site/data/qr/destinations.json
   stat -c '%a %n' admin.secret
   sh tools/check-operations.sh
   ```

   `diff -rq` must print nothing. The merchant and destination checksums must match the old folder unless a later approved data change says otherwise. `admin.secret` must be mode `600`.

6. Test the new environment without publishing.

   ```sh
   cd /home/sjnelson/johren-adventure-operations
   node tools/player-data/persistence-test.js
   node tools/player-data/merchant-puzzle-test.js
   python3 tools/puzzle-admin/test_restore_transaction.py
   sh tools/publish-site.sh --dry-run
   sh tools/start.sh
   ```

   Sign in at http://127.0.0.1:8770/ and confirm TS-000004 and TA-000099. Open http://127.0.0.1:8765/ and confirm the player site loads. Do not publish.

7. Adopt the new checkout only after those checks pass. Leave `/home/sjnelson/johren-adventure-site` in place, unused, with its servers stopped.

## Rollback

1. Stop the new servers.

   ```sh
   cd /home/sjnelson/johren-adventure-operations
   sh tools/start.sh restart
   ```

   Then stop the processes that restart just started, and confirm ports 8765 and 8770 are free. Do not leave the new Admin running.

2. Start the old folder again.

   ```sh
   cd /home/sjnelson/johren-adventure-site
   sh tools/start.sh
   ```

3. If the old folder itself was damaged, restore it from the whole-folder backup made in step 2 of synchronization. Do not copy files from the new checkout back over the old folder unless that copy has been compared and approved.

4. Do not publish during rollback.

## Do not

- modify, reset, clean, or pull the existing `/home/sjnelson/johren-adventure-site` working tree as part of this move
- symlink private files between the two checkouts
- run two Admin servers
- start the new checkout while the old Admin or player site is still listening
- copy `admin.secret` into Git
- publish, restore production data, or change the live website
