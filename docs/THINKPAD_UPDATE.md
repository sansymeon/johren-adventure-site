# Update the ThinkPad repository safely

Do not use this in-place update while `/home/sjnelson/johren-adventure-site` has local changes. The safer path is the separate checkout in `docs/THINKPAD_OPERATIONS_CHECKOUT.md`. That procedure is not approved to run yet. Leave the existing ThinkPad folder, its branches, and its backups intact.

Do this on the ThinkPad. Do not overwrite local work. These commands are for the operator. They are not run remotely.

The consolidated repository branch is `main`. Expected commit after Phase 1C is recorded in `docs/SYSTEM_STATUS.md`. Do not publish during this update.

## 1. Open the existing project

Use the Johren folder that is already on the ThinkPad. Do not make a fresh clone over it.

```sh
cd /home/sjnelson/johren-adventure-site
pwd
git rev-parse --abbrev-ref HEAD
git rev-parse HEAD
git status
sh tools/check-operations.sh
```

If that folder is not the Johren project, stop and use the existing project folder instead.

## 2. Back up private files and local changes

```sh
STAMP=2027-01-02-thinkpad-pre-update
BACKUP=/home/sjnelson/johren-adventure-backups/$STAMP
mkdir -p "$BACKUP/private" "$BACKUP/git"

# Private operational files. Do not copy these into Git.
cp -a admin.secret "$BACKUP/private/" 2>/dev/null || true
cp -a artwork "$BACKUP/private/" 2>/dev/null || true
cp -a tools/postcard-studio/data "$BACKUP/private/postcard-studio-data" 2>/dev/null || true
cp -a tools/merchant-register "$BACKUP/private/" 2>/dev/null || true
cp -a tools/puzzle-admin/backups "$BACKUP/private/puzzle-admin-backups" 2>/dev/null || true

# Record the current Git state.
git rev-parse --abbrev-ref HEAD > "$BACKUP/git/branch.txt"
git rev-parse HEAD > "$BACKUP/git/commit.txt"
git status > "$BACKUP/git/status.txt"
git diff > "$BACKUP/git/unstaged.diff"
git diff --cached > "$BACKUP/git/staged.diff"
git ls-files --others --exclude-standard > "$BACKUP/git/untracked.txt"

# If anything local would be lost by a later mistake, copy the whole folder.
# This copy stays outside the project and is not a Git commit.
mkdir -p /home/sjnelson/johren-adventure-backups
cp -a /home/sjnelson/johren-adventure-site "/home/sjnelson/johren-adventure-backups/${STAMP}-whole-folder"
```

Confirm the backup contains `admin.secret` if that file exists in the project. Do not print the password.

## 3. Stop if local work is present

```sh
git status --porcelain
```

If this prints any line, stop. Review those changes before switching branches or merging. Do not discard them.

## 4. Update to consolidated main

Only continue if the working tree is clean, or after the local changes have been reviewed and kept.

```sh
git fetch origin main
git checkout main
git pull --ff-only origin main
git rev-parse HEAD
sh tools/check-operations.sh
```

Keep `admin.secret`, `artwork/`, and the private QR registry in place. A normal fetch or pull does not delete those untracked private files.

Then:

1. Confirm `admin.secret`, `artwork/`, and `tools/postcard-studio/data/registry.json` are still present.
2. Start the tools with `sh tools/start.sh`.
3. Sign in to Admin and confirm TS-000004 and TA-000099.
4. Do not publish.

## Do not

- `git reset --hard`
- `git clean`
- `git checkout --` on private or locally edited files
- replace the ThinkPad folder with a fresh clone
- copy `admin.secret` into Git or into a public backup
- run `tools/publish-site.sh` without a later explicit publish approval
