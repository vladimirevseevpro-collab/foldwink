# Material redesign, 2026-12-24

## Summary

The painted desk stays; everything on it now looks like an object lying there.

- `src/styles/craft.css` (new): washi cards, printed patterns per solved group, felt mat and panels, menu letter, lamp / bamboo / moonlight / blinds, steam, dust.
- `src/fx/paper.ts` (new): canvas cranes and folded shards, used by both confetti components.
- `src/fx/deskLight.ts` (new): one raw WebGL pass that lights the desk image as relief; the lamp follows pointer or tilt, solves send a ripple. Falls back to the CSS desk.
- `src/fx/crane.ts` (new): the crane as a small 3D mesh with per-facet light, painted on 2D canvas.
- `src/fx/foldCrane.ts`, `src/components/FoldCrane.tsx` (new): four solved cards glide together, fold twice and open as a crane. The `fold` cue is cut to the same timeline.
- `src/audio/ambience.ts` (new): a quiet room tone per theme, synthesised live, with its own switch in the menu. It starts with the first tap and follows mute, theme and tab visibility.
- Two new themes, open from the start: **By the Fire** (brick wall, breathing coals, sparks, crackle) and **Chalkboard** (slate cards, chalk drawings, chalk strokes instead of paper sounds). Artwork: `scripts/desk/scenes.py`.
- `scripts/desk/textures.py` (new): regenerates every new texture in `public/textures/`.
- Alegreya Variable (OFL-1.1) for titles and numerals, Latin and Cyrillic subsets.

## Fixes found on the way

- The deal animation kept overriding card tilt and lift after it finished; cards now react to the pointer.
- The victory canvas was trapped inside an animated card, so confetti was shifted and clipped.

## Second pass: screens as objects

The owner rejected the passport window ("top games don't look like this"), then asked for a review of every screen. Forms, dropdowns, emoji icons, accordions and stacks of equal boxes are gone:

- The passport is a booklet with a photo, a signed name, a wax seal and a tray of seals and pens. The album holds perforated stamps.
- The menu shows two or three decks of cards and four objects (ledger, passport, stones, letter). On screens from 1024 px it uses two columns.
- Statistics are a ledger page. The challenge is a sealed letter. Themes are photographs of each desk. Transfer and About are sheets of paper.
- The share picture is a postcard on the player's own desk, with a dated postage stamp and the player's wax seal.
- Long words on cards break by syllable with a hyphen (`src/utils/hyphenate.ts`).
- Styles of the passport and the share sheet load with those windows, which keeps the first CSS inside its 25 KiB budget.

Removed on purpose: exporting an old `FWSEAL1:` certificate and its QR code. Old codes can still be imported through "Move progress".

Bug fixed: a window opened from inside a paper sheet was trapped in that sheet, so the analytics consent buttons could not be pressed. The sheet animation no longer keeps its transform.

The loss check in `tests/visual/w3-core-ux-qa.mjs` never cleared the kept selection after a wrong guess; it does now. `w8-release-acceptance` and the cleanup step of the three `w7-pilot-*` checks need Windows and do not finish on Linux.

## Rules kept

No 3D engine or motion library (the owner asked for real light and depth, so two small hand-written effects replace one), no JavaScript frames on an idle board, reduced motion respected, one-screen fit at 1440x900 and 390x844.

## Open risks

- Sound was checked by level and spectrum only; nobody has listened to it yet.
- Not yet tried on a physical low-end phone. With software rendering (no GPU) the idle board runs at about 35-42 fps, down from 60.
- The share card image keeps its previous design.
