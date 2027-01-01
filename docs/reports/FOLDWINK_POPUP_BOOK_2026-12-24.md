# Pop-up book

Asked for by the product owner on 2026-12-24: figures that look like real paper
rising from a pop-up book, not like computer 3D, a short opening scene in the
same style, more warmth, and a theme switch that explains itself.

## Sprint Summary

- **Paper renderer** (`src/popup/`): own WebGL 2 code, no library. Die-cut cards
  with a visible core, V-folds lifted by the angle of the open book, lamp and
  sky shadows, fibres, light through thin sheets. All artwork is drawn by code
  into one 2048 px sheet.
- **Real folding**: both birds come from crease patterns folded by a small
  physical simulation (`scripts/popup/`). The motion is recorded in
  `origami.json`. In the recordings the paper keeps its size within 6 %.
- **Seven forms**: a sheet that folds a little with every game, fledgling,
  classic crane, flying, wave-printed, glowing, and a garland of small cranes.
  A new model is folded from a fresh sheet in front of the player.
- **Menu**: the book shows the crane and the Fox. The Fox peeks out from the
  trees, later sits on the page, nods off after 25 s without a touch, and sleeps
  there once beaten.
- **Fox boss**: each group found makes the Fox sleepier. Its rule is unchanged.
- **Intro**: 3.9 s once, 1.9 s on later visits, none on a reload, a shared link
  or with reduced motion. A tap or key skips it. The menu never waits more than
  1.5 s for it to load.
- **Desks**: photos on the menu; one touch changes the room.

## Fallback

Without WebGL 2, with a software renderer, or when a small trial picture takes
more than 45 ms, the earlier flat figures are shown and there is no intro. The
45 ms limit is an estimate and has not been tuned on real phones.

## Weight

The stage is a separate file of about 27 KB gzip, loaded on demand. First CSS is
25.3 of 25.6 KB.

## Tests Run

Typecheck, lint, format, unit tests, content, notices, audio and budget checks.
Browser suites run on the flat fallback, because the test browser has no
graphics chip. The paper version was looked at frame by frame with software
rendering at 390 and 1280 px: menu, intro, passport, result and boss, on five of the desks.

## Open Risks

- Speed and battery on real phones are unknown.
- The automated browser suites do not cover the paper version.

## Go / No-Go

Go for owner review on a phone. Deploying needs a new approval.
