# ZeroBeat

Learn Morse code by ear. A web app, rebuilt from the Android app of 2017 (the tag
`android-v4.5`). Running privately at <https://zerobeat.ts.diman.dev>.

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
photographs (WebP) and voice clips (MP3) in `static/` are made from the originals in `assets/`.

`pnpm release` changes the live app, and the two link commands write to its database
(`~/.local/share/zerobeat/zerobeat.db`). Hosting follows `/opt/stacks/README.md`; the compose
file's original is `deploy/compose.yaml`.

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
Voice acting by E3OF26S on voicebunny.com.
