# Turbo Adventures Japan

The public website is `site/`. Japanese is the default. English pages are under `/en/`.

Live site: https://johrenadventure.com

SanSymeon Productions is a separate site. The split is in `docs/CROSS_SITE_GUIDE.md`.

## Start here

| Need | Document |
| --- | --- |
| Current status and source of truth | `docs/SYSTEM_STATUS.md` |
| Add a merchant | `docs/MERCHANT_ONBOARDING.md` |
| Payment and renewal | `docs/PAYMENT_RENEWAL.md` |
| Private merchant register | `docs/MERCHANT_REGISTER.md` |
| Simple merchant workflow | `docs/MERCHANT_WORKFLOW.md` |
| Bistro Mine rehearsal | `docs/BISTRO_MINE_REHEARSAL.md` |
| Monthly renewal and content | `docs/MONTHLY_OPERATIONS.md` |
| Start Admin | `docs/ADMIN_TOOLS.md` |
| Publish or roll back | `docs/DEPLOYMENT.md` |
| Backup | `docs/BACKUP_RESTORE.md` |
| Netlify settings | `docs/NETLIFY.md` |
| Merchant backup and restore | `docs/merchant-backup-recovery.md` |
| Separate ThinkPad checkout | `docs/THINKPAD_OPERATIONS_CHECKOUT.md` |
| Update the ThinkPad | `docs/THINKPAD_UPDATE.md` |
| If something fails | `docs/TROUBLESHOOTING.md` |
| Player progress | `docs/player-data.md` |

## Local preview

```sh
sh tools/start.sh
```

- Player site: http://127.0.0.1:8765/
- Admin: http://127.0.0.1:8770/

Check the office computer with `sh tools/check-operations.sh`.

## Publish

Publish Johren only with `tools/publish-site.sh`, after a successful `sh tools/publish-site.sh --dry-run` and after review. Do not use a direct `netlify deploy` command. GitHub `main` is the authoritative repository branch. The live site changes only after an approved manual publish.

## Private files

`artwork/`, `admin.secret`, and `tools/postcard-studio/data/` stay on the office computer. They are not in Git and must not be deployed.

## Older notes

`docs/readiness-audit.md` and `docs/phase-2-plan.md` describe November 2026. Use `docs/SYSTEM_STATUS.md` for the current state.
