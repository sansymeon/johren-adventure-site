# Deployment

## SanSymeon Productions

The live site is https://sansymeon.com.

A merge or push to GitHub `main` publishes it. After the Netlify deploy finishes, open the page that changed.

## Johren / Turbo Adventures

The live site is https://johrenadventure.com.

GitHub does not publish this site. Publishing uploads the local `site/` folder.

Use only:

```sh
sh tools/publish-site.sh --dry-run
sh tools/publish-site.sh
```

The dry run checks the repository, the `site/` folder, private-file rules, the public merchant and QR records, player persistence, merchant puzzle rules, and private merchant artwork. It does not optimize artwork, rewrite merchant records, or publish. A failed check stops publication. A private-data problem cannot be confirmed away. Missing collectible artwork can be confirmed only for a real publish.

The publish script then checks player progress and uploads `site/` only. Do not run `netlify deploy` yourself.

Netlify's current Git settings are recorded in `docs/NETLIFY.md`. Automatic builds are stopped, the production branch is `main`, and the publish directory is `site`. A push to `main` does not publish the live site while automatic builds remain stopped.

Admin home can run the same script after the word `PUBLISH` is typed.

### Before any Johren publish

1. Confirm the working branch is `main`, or a reviewed branch that will be merged to `main`.
2. Confirm `site/data/qr/destinations.json` still contains every printed QR, including TA-000099.
3. Confirm `site/_redirects` is present.
4. Run `node tools/player-data/persistence-test.js`.
5. Review the local pages.
6. Wait for approval. The consolidated `main` branch must not be published until Steve approves that publish.

### After a publish

Open:

- https://johrenadventure.com/shops/
- https://johrenadventure.com/en/shops/
- https://johrenadventure.com/q/TA-000099
- the page that was meant to change

## Rollback

Netlify keeps earlier Johren deploys.

If a publish is wrong:

1. Do not reset player collections.
2. In the Netlify project `johren-adventure`, restore the previous successful production deploy.
3. Check the QR address and the shop pages again.
4. Repair Git afterwards so the next publish does not repeat the mistake.

The 2 January 2027 production deploy before any later approved publish is `6b38746ec9a3c7ca393b5d76`.

SanSymeon rollback is a Git restore of the last good `main` commit, then a new publish from `main`. Do that only when Steve asks.
