# Living book

Approved by the product owner on 2027-01-01: solved groups come alive, moves make
a melody, the book lives by the player's clock, and a win can be sent as a small
film.

## Sprint Summary

- **Figures**: a solved group folds into one of 22 paper figures that fits its
  theme. The theme is read from label, id and cards in English, German and
  Russian (`src/figures/motifs.ts`). Unclear themes become the crane.
- **Tune**: each puzzle has its own small pentatonic piece, composed from its id
  (`src/audio/melody.ts`). Every group adds an instrument, the win plays it whole.
- **Clock**: lanterns and a moon at night, paper snow in winter, petals in
  spring, leaves in autumn, seasons reversed in the south. Only the device's own
  time and time zone are read.
- **Inhabitants**: up to six figures from the latest solved puzzles live on the
  pages. They follow from the saved list of solved puzzles and the generated
  `runtime-content/v1/figures.json`; nothing new is stored.
- **Film postcard**: 7.4 s, 720x900, recorded on the device with MediaRecorder
  while the share sheet plays it. It never shows figures of the shared puzzle.
  The picture stays after a loss, with reduced motion, without WebGL 2 or
  without recording support.
- **Together**: merged with the Owl, Golden Seam and duel (PR 5) and 60 curated
  puzzles (PR 4).
- **Manifest**: the build moved the app manifest into `assets/`, so its icons and
  start address pointed to missing files. It now stays at the root.

## Tests Run

Typecheck, lint, format, 442 unit tests, puzzle validation and uniqueness,
content, notices, audio and budget checks. Fourteen browser suites pass. Two of
them had tests corrected: the embed cases ran in an insecure blank page where Web
Crypto is missing, and the reset case did not wait for the reload.

Not passing in this Linux container: `w8-release-acceptance-qa` (fails the same
way on the live build 26fe101) and the two pilot export suites, whose assertions
pass but whose clean-up accepts Windows paths only. `w7-pilot-contract-qa` was
not run.

## Manual QA Notes

Menu book at 390 and 1280 px, the book in four seasons by day and night, the
Owl, and a film recorded after a real win were looked at with software
rendering.

## Open Risks

- Film recording, speed and battery are untested on real phones.
- Nobody has listened to the tunes yet.
- The crane stands in for about 40 % (EN, RU) to 55 % (DE) of all groups.
- The browser suites cover the flat fallback, not the paper version.

## Go / No-Go

Go for owner review. Deploying needs a new approval.

## Addendum: moving rooms (2027-01-01)

Asked for by the product owner: coals that do not fade into the wall, sparks by
the fire and leaves on the wooden desk.

- The coals were cut off and faded at the top on wide screens. They are now a
  heap with the edge of whole coals, lower in the middle where the buttons are.
- `src/fx/deskLife.ts` (2.7 KB gzip, loaded after the game): sparks, leaves that
  fall, rest and blow away, sinking chalk dust. Paths are computed once and run
  on the compositor, without animation frames. Silk sways at 20 pictures a second
  in the existing desk shader, only on a real graphics chip.
- No three.js and no video loops: the desk shader already existed, and both
  would have weighed many times more for the same effect.
- Reduced motion and hidden tabs stop everything.
- Battery use on real phones is not measured.
