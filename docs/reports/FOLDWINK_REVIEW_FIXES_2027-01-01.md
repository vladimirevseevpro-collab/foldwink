# Review fixes

Four faults found in the review of 6c28d36, each reproduced before it was fixed.

## Sprint Summary

- **Clock set back during a game.** The game was saved as ended before it
  started, and the next start refused the whole profile. The end can no longer
  lie before the start, profiles damaged this way open again, and the
  repository refuses to write a profile it could not read back. The game that
  just ended also stays in the bounded history whatever the clock says.
- **Content-only releases.** The service worker version was made from file
  names only, so returning players kept the old puzzles and calendar. It now
  covers the contents of every shipped file.
- **Master retry.** A retry allowed four mistakes instead of two. It now keeps
  the rules of the lost game.
- **Daily calendar.** It ended on 2027-02-10. New schedules run from 2027-02-11
  to 2027-04-11 in EN, RU and DE.

## Changed Files

`src/game/state/store.ts`, `src/persistence/gameRepository.ts`,
`src/persistence/gamePersistenceCoordinator.ts`,
`scripts/generate-service-worker.ts`, `scripts/build-daily-calendar.mjs`, the
three `daily.*.2027-02-11.json` manifests, editorial records, runtime manifests
and tests.

## Tests Run

Typecheck, lint, format, 449 unit tests, puzzle validation and uniqueness, build
and budget checks. Browser suites `gameplay-smoke`, `r4-retention-qa`,
`pwa-offline-qa` and `results-next-flow` pass; the others were not run again.
In a real browser a change in the puzzle manifest alone now offers an update, and
the Daily opens on 2027-02-11 in all three languages.

## Manual QA Notes

All 180 new Daily boards were read once by Claude. Boards with two fair readings,
wrong or cut-off wording, or an unfitting tone are listed in `NOT_FOR_DAILY` in
the calendar script and were replaced.

## Open Risks

- The new boards stay `unreviewed`: no independent blind solve, no players.
- German has five Medium boards in 60 days, like the schedule before it.
- Players see a new version only after they accept the update or close the game.

## Go / No-Go

Go for owner review. Not deployed.
