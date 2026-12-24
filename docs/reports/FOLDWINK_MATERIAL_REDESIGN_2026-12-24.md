# Material redesign, 2026-12-24

## Summary

The painted desk stays; everything on it now looks like an object lying there.

- `src/styles/craft.css` (new): washi cards, printed patterns per solved group, felt mat and panels, menu letter, lamp / bamboo / moonlight / blinds, steam, dust.
- `src/fx/paper.ts` (new): canvas cranes and folded shards, used by both confetti components.
- `scripts/desk/textures.py` (new): regenerates every new texture in `public/textures/`.
- Alegreya Variable (OFL-1.1) for titles and numerals, Latin and Cyrillic subsets.

## Fixes found on the way

- The deal animation kept overriding card tilt and lift after it finished; cards now react to the pointer.
- The victory canvas was trapped inside an animated card, so confetti was shifted and clipped.

## Rules kept

2D only, no motion library, no JavaScript frames on an idle board, reduced motion respected, one-screen fit at 1440x900 and 390x844.

## Open risks

- Not yet tried on a physical low-end phone. With software rendering (no GPU) the idle board runs at about 35-42 fps, down from 60.
- The share card image keeps its previous design.
