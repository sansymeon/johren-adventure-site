# Update the ThinkPad repository safely

Do this on the ThinkPad. Do not overwrite local work.

## Before any Git update

1. Run `sh tools/check-operations.sh`.
2. Copy these private items to a dated folder outside the repository:
   - `admin.secret`
   - `artwork/`
   - `tools/postcard-studio/data/`
   - `tools/merchant-register/` if it exists
   - `tools/puzzle-admin/backups/`
3. Record `git status` and `git rev-parse --abbrev-ref HEAD`.
4. If the working tree has local changes, copy the whole project folder to a second dated backup. Do not discard those changes.

## Update

1. Fetch the approved branch. Do not reset or clean the working tree.
2. If local changes exist, stop and review them before merging or switching branches.
3. Keep the private files in place. A normal fetch or pull does not delete untracked private files, but a clean or reset would.
4. Run `sh tools/check-operations.sh` again.
5. Confirm `admin.secret`, `artwork/`, and the private QR registry are still present.
6. Start the tools with `sh tools/start.sh` and sign in to Admin.
7. Do not publish during this update.

## Do not

- `git reset --hard`
- `git clean`
- replace the ThinkPad folder with a fresh clone
- copy `admin.secret` into Git or into a public backup
