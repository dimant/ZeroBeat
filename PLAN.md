# Build plan

Builds the web app described in `PRODUCT.md`, looking like `mockups/`. The Android app it
replaces is the tag `android-v4.5`. Set up like `~/src/100daysofpractice` on purpose: same
layout, same release pattern, and its accounts copied, not redesigned.

Each phase ends with the app released and something that can be tried on a phone. A box is
ticked when the thing was seen working, not when it was written.

```
src/lib/morse/      the trainer: code table, timing, groups, courses. Pure, tested.
src/lib/audio/      what makes sound in the browser (Web Audio). Thin, not unit-tested.
src/lib/*.ts        rules: days, streaks, goals, encouragement. Pure, tested.
src/lib/server/     db.ts (schema, migrations), auth.ts, practice.ts, admin.ts. SQL by hand.
src/routes/         (public) sign-in, join · (app) practice, lessons, progress, settings · (admin)
static/             voice clips, photographs, fonts. Nothing is loaded from other sites.
deploy/             compose file (copied to /opt/stacks/zerobeat/) and the backup hook
mockups/            visual reference (static), built by mockups/tools/build.mjs
```

## Rules

- No ORM, component library, CSS framework or runtime dependency beyond the framework.
- Every query names the user id; somebody else's rows are "not found". New queries get an
  isolation test.
- Practice time is credited by the server: never more than the time that passed since the
  session's last report, whatever the browser claims.
- Days are `YYYY-MM-DD` strings in the user's timezone; timestamps are UTC.
- Streaks, totals and accuracy are computed from the recorded sessions, never stored.
- Migrations are added to the end of `MIGRATIONS`; a released one is never edited.
- Hosting follows the `hosting` skill and `/opt/stacks/README.md`. Private until phase 7.

## Phase 0 · Repository

- [x] Tag the Android app `android-v4.5`; work on the branch `web`.
- [x] Product brief and mockups committed.
- [x] Android sources removed from the tree; the voice clips and photographs kept, moved to
      `static/`.
- [x] SvelteKit project in place (Node adapter, strict TypeScript, vitest), `pnpm check` and
      `pnpm test` pass.

## Phase 1 · The trainer, for a visitor

The riskiest part first: sound in a phone's browser.

- [x] `morse/`: the 40 characters, PARIS timing with Farnsworth spacing, a real word space,
      random groups, the ten lessons. Tests for the timing of known strings.
- [x] `audio/`: a tone with a short ramp at both ends (no clicks), noise, the voice clips,
      scheduled ahead of time so playback does not stutter.
- [x] The four courses as in the Android app: Beginner, Intermediate, Advanced, Sending
      Practice.
- [x] Pages from the mockups: Practice (visitor), Courses, Lessons with the now-playing bar,
      Settings for sound (kept in the browser for a visitor). Checked in desktop Chromium at
      phone, iPad and desktop sizes, not yet on a phone.
- [x] Released at `zerobeat.ts.diman.dev`; the mockup stack stays until phase 7.
- [ ] **Tried on a real iPhone and Android phone**: starts on tap, no clicks, survives a
      locked screen or does not. The answer decides whether the player needs the media
      session work in phase 6.

Done when: a visitor can pick a lesson and listen to it on a phone.

## Phase 2 · Accounts

- [x] `db.ts`, `auth.ts`, sign-in, join, sign-out and `pnpm admin-link`, copied from 100 Days:
      invitations, usernames, scrypt, no email. `pnpm invite-link` stands in for the admin page
      until phase 6.
- [x] Signed-out visitors keep the trainer; everything else asks them to sign in. (So far
      "everything else" is saving settings, which answers 401.)
- [x] Sound settings and the daily goal saved per user. What a visitor's browser kept goes
      into their new account. The goal cannot be changed after joining yet (phase 3).
- [x] HTTP tests: redirects, cookies, headers, one user cannot read another's rows.

Done when: an invited person can join, sign in on two devices and find the same settings.

## Phase 3 · Practice tracking

- [x] `practice_sessions`: user, day, course, lesson, speed, seconds credited. The browser
      reports every 15 seconds, when the lesson stops and when the page is hidden; it reports
      seconds of sound actually played, and the server never credits more than the time that
      passed since the last report (at most 10 minutes for one report).
- [x] `practice_days`: seconds and the goal in force per user and day. Streak, longest streak,
      days practised and total time are worked out from it (`streaks.ts`), never stored.
- [x] Practice shows today's minutes, the streak and the week; Lessons shows time per
      lesson; the first screen resumes the last lesson.
- [x] Daily goal and timezone in Settings. A new goal holds from today on.
- [x] Timezone prompt when the device's zone differs from the saved one. Not yet seen in a
      browser: the test account's zones matched.

Done when: ten minutes of listening shows as ten minutes, and the next day extends the streak.
Checked by tests with a controlled clock, and 30 seconds of real playing in Chromium. Not yet
checked: a phone with the screen locked.

## Phase 4 · Copy mode

- [x] A round of 20 groups at `/copy`: hear, type, see what was wrong; hear it again, skip, end
      early. Tried with a real keyboard in Chromium. Not yet tried with a phone's keyboard.
- [x] `copy_rounds` (groups, characters sent, characters right, per round) and `copy_chars`
      (per learner and character). The server marks each group itself. What was typed is not
      kept, only the marks: accuracy per character and per lesson comes from these.
- [x] Copy mode counts toward the day's minutes; thinking over one group counts up to 90 seconds.
- [x] Open to visitors, marked in their browser and not recorded.

Done when: a round can be finished on a phone and its score is still there tomorrow.

## Phase 5 · Encouragement

- [x] What is said after stopping a lesson, on Practice: the minutes heard against the day's
      goal. A line on the page, not the separate summary screen of the mockup. Copy mode ends
      on its own summary.
- [x] Progress (a fourth tab, for accounts): the last five weeks, how well each of the 38
      characters is copied, "Lately". The two newest notes are on Practice too.
- [x] `lately.ts`: the notes, as plain statements of what happened (today against the goal,
      streak lengths, a lesson's Copy mode accuracy and when it went up, a lesson passing 90%,
      the character missed most). No praise for small things, nothing about days missed.
- [ ] Not done: which character a missed one is "usually heard as" (the mockup's "C, usually
      heard as K"). What was typed is not kept, so it cannot be said yet.

Done when: every sentence the app can say has a test that produces it. `lately.test.ts` does.

## Phase 6 · Finish

- [x] Admin (`/admin`, for administrators, 404 for everybody else): usage over 7 days, people,
      invite links, password reset links, lock, delete.
- [x] Settings: change password, export everything as JSON, delete account.
- [x] Voice clips as MP3 (360 KB in all instead of 2.4 MB); the WAV originals are in
      `assets/voice/`.
- [x] Lock-screen playback: a lesson stopped when the phone locked (reported from a real
      phone, 26 December 2026). It is now rendered a minute at a time into a sound file and
      played by a media element, with the lesson's title and a pause button on the lock screen.
      Confirmed on the owner's phone the same day: it plays with the screen locked and the
      cover is sharp.
- [x] Accessibility pass over every page, by script: names, labels, headings, target sizes,
      contrast, keyboard reach. Not tried with a real screen reader.
- [ ] Each screen compared with its mockup on a phone, an iPad and a desktop.
- [x] Long caching: photographs, clips and fonts are built under names made from their
      contents and kept by the browser for a year.

## Phase 7 · Public

- [x] Backup: `scripts/backup.mjs` and `deploy/backup-kit-pre-hook`. The hook was run by hand
      and its copy matched the live database table for table.
- [x] The owner installed the hook as root on 26 December 2026. A restore from the nightly
      backup itself has not been tried.
- [x] Public at `zerobeat.diman.dev` since 26 December 2026, with the owner's go-ahead. The
      hosting README is updated and the `zerobeat-mockups` stack is removed.
- [x] `CLAUDE.md` and `README.md` for the project.
- [x] The fonts' licence (OFL) beside them in `src/lib/assets/fonts/`; the voice clips are MP3 since
      phase 6. The photographs are WebP since phase 2; their originals
      are in `assets/photos/`.

## Open questions

- Sending Practice leaves 1.5 times the group's length to key it back. The Android app
  meant 2 times and, through a bug, gave 1.

- Do the ten lessons and their titles stay exactly as they are? (Assumed yes.)
- Default daily goal: 10 minutes, chosen when joining. (Assumed.)
- A Copy mode round: 20 groups. (Assumed.)

## Sign-in through the diman.dev account (2026-12-27)

- [x] People sign in at the sign-in service (`~/src/diman-oauth`). The password form, the join
      and reset links, the lock, the sessions table and the two link commands are gone;
      migration 4 drops what they kept.
- [x] A visitor's settings in the browser become the account's the first time they sign in.
- [ ] A new account's day starts in UTC until the person picks their timezone on the Practice
      page; the join form used to take the browser's.

