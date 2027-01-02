# Notes for an AI assistant

Read these before changing Johren / Turbo Adventures.

1. `docs/SYSTEM_STATUS.md` — what is live, and what Git is allowed to represent
2. `docs/DEPLOYMENT.md` — how to publish and roll back
3. `docs/MERCHANT_ONBOARDING.md`, `docs/PAYMENT_RENEWAL.md`, `docs/MERCHANT_REGISTER.md`, `docs/MERCHANT_WORKFLOW.md`, `docs/MONTHLY_OPERATIONS.md`, and `docs/merchant-backup-recovery.md` — merchant work
4. `docs/player-data.md` — never reset player collections
5. `docs/CROSS_SITE_GUIDE.md` — SanSymeon and Johren stay distinct

Rules:

- Do not deploy Johren except with `tools/publish-site.sh`, and not until Steve approves.
- Run `sh tools/publish-site.sh --dry-run` before any publish.
- Do not change Netlify production settings without Steve's approval.
- Keep automatic Netlify production builds stopped unless Steve asks to change that.
- Do not commit `admin.secret`, artwork masters, or the private postcard registry.
- Do not delete or renumber TS-000004, TA-000099, or any other existing merchant or QR id.
- Treat GitHub `main` as the authoritative Johren repository branch. The live site is the current Netlify deploy, and it changes only after an approved manual publish.
- Keep Japanese and English public pages coordinated.
- SanSymeon owns music, art, and SNS. Johren owns maps, QR, puzzles, and customer engagement.
- The public BGM demonstration is the Business Demo Playlist.
