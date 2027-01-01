# Foldwink: 60 curated boards (2027-01-01)

Requested by the product owner on 2027-01-01: more hand-picked boards with sly
false links and a real "oh, that's it!" moment.

## What was added

- 20 new boards per language (EN, RU, DE): 12 Medium and 8 Hard each, ids
  `9801` to `9820`, batch `curated-2027-01`. Nothing is translated; each
  language uses its own idioms, homophones and hidden words.
- Editorially `ready` boards go from 30 to 50 per language. The gap was in the
  interesting tiers: RU and DE had no ready Hard board and only 6 and 2 ready
  Medium boards.
- Why 20 and not more: every board was solved blind and reviewed item by item,
  and the review still sent 15 of 60 back. A larger batch would have
  outrun that bar.

## How the boards work

- **Undercover group.** Most of its members look at home in the three other
  groups, and one odd item gives it away.
- **Chain.** One forced card pushes the next, which pushes the next.

An item may fit a second group only when that is declared in `meta.alsoFits`.
`src/puzzles/__tests__/curatedBoards.test.ts` counts every partition those links
allow and requires exactly one. The links are authoring data and are stripped
from the shipped payload.

## Archive order

Practice prefers reviewed boards, but only among chunks already fetched, and
the archive was ordered by id. `build-runtime-content.mjs` now puts reviewed
boards first, so the new ones arrive in the first archive chunk. That also gives
RU and DE reviewed Hard boards early.

The published Daily calendar (through 2027-02-10) is unchanged.

## Review

- Three independent Claude reviewers, one per language, solved all 60 boards
  from shuffled words before seeing the answers: 60/60 matched.
- 15 boards were revised for second solutions, loose labels, spoiler titles and
  spelling. Every RU and DE board whose items changed was then reviewed again and
  passed. EN needed only one item swap (Lizard to Gecko), which cannot move to
  another group.
- These are model reviews. `playtest` stays `null` until people have played
  the boards, so the difficulty bands (B2 to B4) are estimates.

## Checks

- 390x844 render: 60/60 boards fit, no clipped words.
- Lint, typecheck, unit tests, all three validators, corpus uniqueness, build.
- Browser e2e: every suite passes except `w8-release-acceptance-qa`. It fails on
  the base branch on this machine too, with the same two messages (artifact ZIP
  signature, and Node 22 here instead of the pinned 24.14.1).

## Open risk

Felt difficulty is untested. `puzzle-9820` (words that are their own opposite)
is the hardest board and the first one to watch in a playtest.
