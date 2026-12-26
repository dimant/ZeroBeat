# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

SvelteKit on Node, one project, SQLite (`node:sqlite`), hand-written SQL and one
hand-written stylesheet, set up like `~/src/100daysofpractice`. The trainer's audio runs in
the browser on the Web Audio API. Hosted on the owner's VPS behind Traefik, at
zerobeat.diman.dev. Mockups are static HTML/CSS with no build step.

## Users

Somebody learning to copy Morse code by ear, typically for amateur radio. They practise
on their phone with headphones, hands-free: the phone is in a pocket or on a desk, often
with the screen off, as with the Android app this replaces. Now and then they do a short
typed session to check what they can actually copy. Desktop is secondary.

A visitor without an account can use the trainer; nothing is tracked for them.

A second user is the site owner as administrator, who makes invite links and wants to see
how much the app is used.

## Product Purpose

ZeroBeat teaches Morse code by ear and keeps people practising daily. A user picks a
course and a lesson, listens, and the app records the practice: a daily goal in minutes,
a streak of days that met it, and, from Copy mode, how accurately each character is
copied. Success is a user who practises most days and works through all ten lessons.

## Positioning

A hands-free Morse trainer: it plays the code and then says the answer aloud, so it can
be used without looking at a screen. The record of practice is added around that, not
instead of it.

## Operating Context

- Daily listening sessions of several minutes on a phone, eyes elsewhere. The screen is
  looked at to start, to change lesson, and afterwards to see the day's progress.
- Occasional Copy mode sessions: hear a group, type it, see what was right.
- Settings are changed rarely, mostly speed as the learner improves.
- Users travel; the day boundary follows a saved timezone, as in 100 Days of Practice.

## Capabilities and Constraints

Carried over from the Android app (version 4.5):

- Four courses. **Beginner**: one symbol repeated, then named by voice. **Intermediate**:
  a random group in Morse, then spelled by voice. **Advanced**: Morse only. **Sending
  Practice**: a group, then a pause to key it back.
- Ten lessons, each a set of characters, 40 characters in all: `tean`, `teanois14`,
  `ois14rhd25`, `14rhd25luc`, `25lucmw36?`, `mw36?fy`, `36?fypg79/`, `pg79/bv`, `bvkj80`,
  `kj80xqz`. Titles: Telegraph Boy, Wichita Lineman, Lend Me Your Ears, Radio Relay,
  Communication Breakdown, New Paragraph, Persistence Prevails, Lake Erie Swing, Final
  Countdown, Graduation.
- Settings: words per minute (default 15), Farnsworth words per minute (default 5), tone
  frequency (default 701 Hz), group size (default 5), noise level (default 0).

New in the web app:

- **Copy mode**: hear a group, type what was heard, get it scored. Gives accuracy per
  character.
- **Practice tracking** per user: minutes listened count toward a daily goal; a day that
  meets the goal extends the streak. Copy mode counts too.
- A missed day resets the streak; total minutes, days practised and characters learned
  never go down.
- A signed-in user's first screen resumes the lesson they were on in one tap, with today's
  minutes and the streak beside it.
- **Encouragement**: streak and longest streak, milestones, characters learned out of 40,
  a summary after a session. No emails and no reminders: no email address is stored.
- **Accounts** by invitation, with usernames, the same one-time-link system as 100 Days of
  Practice and the interview prep app. Reset links are made by an administrator.
- The trainer works without an account; tracking, history and saved settings need one.
- An admin area: invites, people, usage.

Terminology: **course**, **lesson**, **group**, **Copy mode**, **daily goal**, **streak**.

Undecided:

- Whether the ten lessons and their titles stay exactly as they are.
- The default daily goal (10 minutes proposed).
- Whether audio can keep playing with the phone's screen locked; to be tested on a real
  phone before the player is built.

No tracking or analytics scripts. Nothing from other sites on any page.

## Brand Commitments

- Name: ZeroBeat. Address: zerobeat.diman.dev.
- The phonetic voice recordings (40 clips, `mobile/src/main/res/raw/` in the tag
  `android-v4.5`) are kept, with their attribution: voice acting by E3OF26S on
  voicebunny.com.
- The look follows the Android app (owner's decision, 2026-12-26): a washed-out sepia and
  black-and-white palette, its grey shell with light sheets, and its lesson rows with a
  large serif numeral.
- The Android app's four course photographs are kept, one per course: `telegraph_boy`
  (Beginner), `telegraph_lesson` (Intermediate), `marine_field_telegraph` (Advanced),
  `sending_practice` (Sending Practice), from `mobile/src/main/res/mipmap-xhdpi/`.
- Encouragement states what the learner did. No badges, points, levels, confetti or
  mascot, and no praise for small things.

## Evidence on Hand

- The Android source, as the reference for behaviour: courses, lessons, timing.
- The 40 voice clips and four course icons (`course icons/`).
- No usage data, testimonials or screenshots. Names, streaks and numbers in mockups are
  illustrative and labelled as sample data where they could be mistaken for real.

## Product Principles

1. Listening comes first: every course can be run without looking at the screen.
2. Practice is recorded without being asked for: starting a lesson is the only step.
3. Encouragement is specific and earned: it reports what the learner did, never nags.
4. Simplicity is a requirement: no feature that needs a dependency or a second service.

## Accessibility & Inclusion

The player must be fully usable by keyboard and screen reader, since the product is used
by ear. Light and dark appearance. Reduced motion is honoured.
