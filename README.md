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
pnpm link-account # ties an account from before to a person at the sign-in service
```

The photographs (WebP) and voice clips (MP3) in `src/lib/assets/` are made from the originals in `assets/`.

`pnpm release` changes the live app, and `pnpm link-account` writes to its database
(`~/.local/share/zerobeat/zerobeat.db`). Hosting follows `/opt/stacks/README.md`; the compose
file's original is `deploy/compose.yaml`.

## Signing in

People sign in with their diman.dev account, at the sign-in service (`~/src/diman-oauth`,
<https://auth.diman.dev>). ZeroBeat keeps no passwords, sessions or invitations of its own:
`src/lib/server/sso.ts` sets up the service's client library, which answers `/auth/login`,
`/auth/callback` and `/auth/logout`.

- **Who gets in:** whoever holds a role in the app `zerobeat` at the sign-in service. `member`
  lets somebody in; `admin` also opens `/admin` here. People are invited, given roles, locked
  and given new passwords in the service's administration.
- **What is kept here:** a row for each person who has signed in, found by the service's name
  for them (`sub`), with their practice and settings. It is made the first time they open a page.
- **Settings it needs:** `AUTH_ISSUER` (the service's address), `AUTH_CLIENT_SECRET` (made at
  the service, under Apps, shown once) and `AUTH_COOKIE_SECRET` (32 or more random characters
  of this app's own). `AUTH_INTERNAL_URL` is the service's address inside the machine and
  `AUTH_ADMIN_URL` the page the admin page links to; both can be left out. The two secrets
  are in the stack's `secrets.env`.
- **Locally:** `pnpm dev` needs the same settings, and `http://localhost:5173/auth/callback`
  among the app's addresses at the service.
- **Installing:** the library comes from a private repository, which pnpm fetches over HTTPS.
  On a machine that reaches GitHub over SSH only, tell git so for the one command:
  `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0='url.git@github.com:.insteadOf' GIT_CONFIG_VALUE_0='https://github.com/' pnpm install`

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
