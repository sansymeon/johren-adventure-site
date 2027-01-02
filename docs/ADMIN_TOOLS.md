# Admin tools

The public website does not include Admin. Admin runs only on the office computer.

## Start everything

From the Johren project folder:

```sh
sh tools/start.sh
```

- Player site: http://127.0.0.1:8765/
- Admin: http://127.0.0.1:8770/

That one script starts both. Postcard Studio, the QR registry, the map manager, and merchant rewards are pages inside Admin. They do not need a second launcher.

If a page is missing after an update:

```sh
sh tools/start.sh restart
```

Do not open Admin on port 8791. That old port can serve an out-of-date program.

## Sign in

Admin asks for the password in `admin.secret`. That file stays on the office computer. Do not copy the password into chat, Git, or email.

## Admin pages

| Page | Use |
| --- | --- |
| Admin home | Links to every tool, and the publish button |
| Map Manager | Add or edit a map place. The place id must not change. |
| Merchant rewards | Merchant ids, plans, QR roles, monthly editions |
| QR Registry | Postcard status and destination |
| Postcard Studio | Design and export a printed card |
| Puzzle Manager | Default puzzle picture |
| Backup / Restore | Puzzle settings backup |

Merchant rewards does not publish the site. Opening it only reads the merchant records. After a change, review the local site, then publish from Admin home. A merchant backup from that page contains shared records and can affect more than one merchant.

## Check the computer first

```sh
sh tools/check-operations.sh
```

The check reports whether required files and tools are present. It does not print the admin password.

## ThinkPad rehearsal check

Do not start this check by updating the dirty `/home/sjnelson/johren-adventure-site` folder. After the separate checkout is approved, use `/home/sjnelson/johren-adventure-operations` as described in `docs/THINKPAD_OPERATIONS_CHECKOUT.md`.

On the ThinkPad, in the checkout that is allowed to run Admin:

1. Run `sh tools/check-operations.sh`.
2. Confirm `admin.secret`, `artwork/`, and `tools/postcard-studio/data/` are present.
3. Confirm the branch is `main`, the working tree is clean, and no restoration journal is unfinished.
4. Start the tools with `sh tools/start.sh`.
5. Sign in at http://127.0.0.1:8770/.
6. Open Merchant rewards and confirm TS-000004 and TA-000099 are still present.
7. Do not publish during the check.

If a private file is missing, stop and restore it from the office backup. Do not invent a replacement registry.
