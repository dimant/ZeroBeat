# ZeroBeat

Learn Morse code by ear. A web app, rebuilt from the Android app of 2017 (the tag
`android-v4.5`). Running at <https://zerobeat.diman.dev>, and at <https://zerobeat.ts.diman.dev> inside the
private network.

- `PRODUCT.md` says what it is and for whom. `PLAN.md` is the phased build plan and where
  the build stands. `mockups/` is the visual reference.

```sh
pnpm dev          # run locally
pnpm check        # types
pnpm test         # builds, then runs every test
pnpm release      # check, test, build, swap the live build, roll back if it does not answer
pnpm invite-link  # a one-time link that makes an account (7 days)
pnpm admin-link   # a one-time link that makes an administrator (24 hours)
```

Once there is an administrator, invitations and password resets are made at `/admin`. The
photographs (WebP) and voice clips (MP3) in `src/lib/assets/` are made from the originals in `assets/`.

`pnpm release` changes the live app, and the two link commands write to its database
(`~/.local/share/zerobeat/zerobeat.db`). Hosting follows `/opt/stacks/README.md`; the compose
file's original is `deploy/compose.yaml`.

## Backup

```sh
pnpm backup
```

writes a consistent copy of the database to `~/.local/share/zerobeat/backup/zerobeat.db`,
replacing the one before. `deploy/backup-kit-pre-hook` runs the same thing in the container
before each nightly backup-kit run; install it once, as root:

```sh
sudo install -m 755 deploy/backup-kit-pre-hook /etc/backup-kit/pre.d/zerobeat
```

To restore: stop the container, put the copy at `~/.local/share/zerobeat/zerobeat.db`,
delete `zerobeat.db-wal` and `zerobeat.db-shm` beside it, and start the container.

## Fonts

Libre Franklin and Old Standard TT are served by the app from `src/lib/assets/fonts` under
the SIL Open Font License (the two `OFL-*.txt` files there).

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
Voice acting by E3OF26S on voicebunny.com.
