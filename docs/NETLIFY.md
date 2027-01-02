# Netlify configuration

Checked 2 January 2027, Japan time, after the approved Phase 1C settings change. The live site was not republished.

| Setting | Current value |
| --- | --- |
| Project | johren-adventure |
| Site id | 71c8b581-dddf-4a87-9365-d84c37559d55 |
| Live address | https://johrenadventure.com |
| Linked repository | sansymeon/johren-adventure-site |
| Production branch | main |
| Publish directory | site |
| Build command | none |
| Automatic builds stopped | yes |
| Published deploy | 6b38746ec9a3c7ca393b5d76 |
| Published at | 2 January 2027, 12:52 Japan time |

The live site is still the earlier manual upload of the local `site/` folder. GitHub `main` is now the consolidated repository branch. A push to `main` must not publish while automatic builds remain stopped.

## Manual publication

Publish only with:

```sh
sh tools/publish-site.sh --dry-run
sh tools/publish-site.sh
```

Do not use a direct `netlify deploy` command. Do not turn automatic builds back on unless Steve asks.

## How to verify

After a settings change, and before any new publish:

1. Open https://johrenadventure.com/shops/ and confirm the current page is unchanged.
2. Open https://johrenadventure.com/q/TA-000099 and confirm it still opens Bistro Mine.
3. In Netlify, confirm the published deploy is still `6b38746ec9a3c7ca393b5d76`, unless a later approved publish has replaced it.
4. Confirm automatic builds are stopped and the publish directory is `site`.

Changing these settings does not itself upload a new site. The live deployment changes only when a new deploy is published.
