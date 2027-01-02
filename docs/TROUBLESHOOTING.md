# Troubleshooting

## A printed QR opens a Netlify "page not found" screen

The QR rewrite is missing from the live site. Do not print a replacement code. Restore the previous Netlify deploy, then check that the next publish still contains `site/_redirects`.

## A QR opens the shop introduction instead of the shop

The public file `site/data/qr/destinations.json` does not yet have the assigned path, or the site was not published after that file was written.

## The shop page opens, but the sticker is missing

Check the current Japan date against the edition start and end dates. A `scheduled` edition is available only inside those dates. Also check that the sticker file exists under `site/media/merchants/`.

## The shop is not on the map

A shop page does not create a pin. Add the place in Map Manager, keep the place id, then publish.

## Admin opens, but a button returns 404

The open Admin process is old. Run `sh tools/start.sh restart` and use only http://127.0.0.1:8770/.

## Publish stops before upload

The player-data test failed. Do not bypass it. Read the test output and `docs/player-data.md`.

## The live site does not match Git

Johren can be published from a local folder that was never committed. Compare the live merchant file with `site/data/merchants/merchants.json` before the next publish. Do not overwrite a newer live merchant record with an older Git copy.

## A visitor lost stamps or map visits

Progress is stored in that browser. Another phone, a private window, or cleared site data starts empty. Do not "fix" this by resetting collections.
