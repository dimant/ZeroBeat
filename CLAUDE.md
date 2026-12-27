# ZeroBeat

A web app that teaches Morse code by ear, rebuilt from the Android app of 2017 (the tag
`android-v4.5`). SvelteKit on Node, one SQLite file, no runtime dependencies. It is set up
like `~/src/100daysofpractice`. People sign in with their diman.dev account (`~/src/diman-oauth`):
no passwords, sessions or invitations are kept here (README, "Signing in").

Read `PRODUCT.md` for what it is and whom it is for, and `PLAN.md` for the phases and where
the build stands. `mockups/` is the visual reference; edit `mockups/tools/build.mjs`, not
the pages it writes.

## Commands

```sh
pnpm dev          # run locally
pnpm check        # types
pnpm test         # builds, then runs every test, the HTTP ones against the build
pnpm release      # check, test, build, swap the live build; rolls back if it does not answer
pnpm backup       # a consistent copy of the production database
pnpm link-account # ties an account from before to a person at the sign-in service; writes to the production database
```

`pnpm release`, `pnpm backup` and `pnpm link-account` act on production. Run a release
only when asked to, or when the conversation is plainly about shipping.

## Layout

- `src/lib/morse/`: the code table, timing (PARIS and Farnsworth), the ten lessons, what each
  course plays. Pure and tested; nothing here makes sound.
- `src/lib/audio/player.ts`: renders a lesson a minute at a time into a sound file and plays
  it through a media element. Live Web Audio stops when a phone locks; this does not.
- `src/lib/streaks.ts`, `lately.ts`, `copy.ts`: streaks, every sentence the app says about
  practice, and the marking of Copy mode. Pure and tested.
- `src/lib/server/`: all SQL. `db.ts` holds the schema as numbered migrations.
- `src/lib/assets/`: photographs, voice clips and fonts as they are served, built under
  names made from their contents. Their originals are in `assets/`.
- `deploy/`: the compose file (copied to `/opt/stacks/zerobeat/`) and the backup-kit hook.

## Rules

- Never edit a released migration in `db.ts`: add one.
- Every query names the user id. The tests check that one account cannot read or change
  another's rows; keep that true for anything new.
- The server decides how much practice to credit. The browser reports seconds of sound
  played, and the server never credits more than the time that passed.
- Streaks and totals are worked out from `practice_days`, never stored.
- Everything the app says about practice goes in `lately.ts` with a test that produces it.
  Plain statements: no praise for small things, no badges, nothing about missed days.
- Sound must start inside a tap or key press, before anything is awaited.
- Signing in is the sign-in service's: `sso.ts` and `auth.ts`. Do not add a way in beside it.
  Who is an administrator is the role `admin` there, read at every request.
- The trainer is open to visitors. A page or endpoint that needs an account checks for it
  itself; `hooks.server.ts` does not.
- Hosting follows `/opt/stacks/README.md`. The app is public at `zerobeat.diman.dev` and
  also answers at `zerobeat.ts.diman.dev`.
- `/etc/backup-kit` is root-only and the owner's to change. Never read `env` or `password`
  there. After a change to `deploy/backup-kit-pre-hook` the owner installs it again.
- Ask before committing or pushing unless told to in the conversation.

## Checked by hand, not by tests

Sound is not covered by the tests. After a change to the player, play a lesson in a browser
and confirm on a real phone that it keeps going with the screen locked.
