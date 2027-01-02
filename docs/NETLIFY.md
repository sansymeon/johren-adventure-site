# Netlify configuration

Checked 2 January 2027, Japan time. These settings were read from the live Netlify project. They were not changed.

| Setting | Current value |
| --- | --- |
| Project | johren-adventure |
| Site id | 71c8b581-dddf-4a87-9365-d84c37559d55 |
| Live address | https://johrenadventure.com |
| Linked repository | sansymeon/johren-adventure-site |
| Production branch | main |
| Publish directory | / (repository root) |
| Build command | none |
| Automatic builds stopped | no |
| Published deploy | 6b38746ec9a3c7ca393b5d76 |
| Published at | 2 January 2027, 12:52 Japan time |

The live site was published by uploading the local `site/` folder. GitHub `main` is still the old root-level site and is not what visitors currently see.

## Recommended settings, not yet applied

These changes need Steve's approval. Do not make them until that approval is given.

1. Stop automatic production deployments.
2. Keep the manual publish: `sh tools/publish-site.sh`.
3. Set the publish directory to `site`, not the repository root.
4. After the repository is consolidated, set the production branch to `main`.

## How to make the changes later

In the Netlify project `johren-adventure`:

1. Open Site configuration, then Build and deploy.
2. Stop automatic builds, or turn off continuous deployment for the production branch.
3. Set the publish directory to `site`.
4. Leave the current live deploy published.

## How to verify

After a settings change, and before any new publish:

1. Open https://johrenadventure.com/shops/ and confirm the current page is unchanged.
2. Open https://johrenadventure.com/q/TA-000099 and confirm it still opens Bistro Mine.
3. In Netlify, confirm the published deploy is still `6b38746ec9a3c7ca393b5d76`, unless a later approved publish has replaced it.

Changing these settings does not itself upload a new site. The live deployment changes only when a new deploy is published.
