# Backup and restoration

## What Git does not store

These must be copied separately from the office computer:

- `admin.secret`
- `artwork/`
- `tools/postcard-studio/data/`
- `tools/merchant-register/` once the private register exists
- `tools/puzzle-admin/backups/`
- `tools/puzzle-admin/data/` once a private merchant sidecar or private artwork exists

GitHub is not a backup of those files.

## Public files Git should store

- `site/data/merchants/merchants.json`
- `site/data/qr/destinations.json`
- `site/media/merchants/`
- the rest of `site/`

## Make a backup

1. Stop Admin.
2. Copy the private folders above to a dated backup folder outside the project.
3. From QR Registry, download the JSON backup and the zip if those buttons are available.
4. Keep the public merchant file with the same date.
5. Do not put `admin.secret` in the dated public backup that might be shared.

A public-only copy of the live merchant registry and media was taken on 2 January 2027. The downloadable archive is `johren-production-backup-2027-01-02.tar.gz`, SHA256 `eb7e05269377514ffe4ff89f4285fc8b1fd1c9739c3e06e3a0a1a3e527c4c53a`. Check it with `sha256sum -c SHA256SUMS` after unpacking. It is not a substitute for the private postcard registry.

A complete published-site backup of deploy `6b38746ec9a3c7ca393b5d76` is `johren-published-site-backup-2027-01-02.tar.gz`, SHA256 `edeea28300fbcd98cdcf3364a28684667f8cdda210608c4f6c2fb8f02aa39c35`. Unpack it outside the repository and check `SHA256SUMS`. Some English pages are rewritten when downloaded, so the deploy id is the reliable restore point for the live site.

To back up the whole published website, without deploying:

```sh
python3 tools/backup-published-site.py /path/to/backup-folder
```

That records the current Netlify deploy id. Keep that id for rollback. Some English pages are rewritten when downloaded, so the deploy id is the reliable restore point for the live site.

A merchant-system backup is separate. Merchant rewards can write `merchant-backup-*.zip`. That zip contains shared merchant, QR, map and media records, so restoring it can affect more than one merchant. Check it with the restore command and no `--apply`. A real restore writes and verifies a fresh backup of the current state first. See `docs/merchant-backup-recovery.md`. Opening Merchant rewards does not create that backup.

## Restore

1. Stop Admin.
2. Put the private folders back in the same places.
3. Start Admin with `sh tools/start.sh restart`.
4. Confirm TS-000004 and TA-000099 are still present.
5. Do not publish until the local pages look right.

Restoring a website backup must not clear a visitor's browser collection. Player progress is not in the backup.

## Puzzle backup

Puzzle Manager copies the previous puzzle settings before a change. Restore from that page if a puzzle image change was a mistake.
