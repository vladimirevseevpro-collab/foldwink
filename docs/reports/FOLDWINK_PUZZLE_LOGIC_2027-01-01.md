# Logic review of every board, 2027-01-01

Asked for by the product owner. Scope: all 3061 boards in the three pools (1021 EN, 1020 RU, 1020 DE), including the unreviewed archive.

## How
1. Each board was read with its answer by an AI reviewer working in the board's language (21 reviewers). They looked for a second valid split, cards that do not belong, false facts, cut-off or broken text, labels that do not describe their cards.
2. Fixes were applied by script, which checks card names, 16 distinct cards and card length.
3. All boards were then solved blind: shuffled cards, no labels, a different reviewer. 3033 of 3061 came back with the intended groups. The mismatches and the boards where the solver had a real objection were fixed, and those boards were solved blind once more.

## Result
- 1066 boards changed. First findings by main reason: 377 second solution, 250 wrong card or false fact, 212 wording, 161 label or hint, 25 title, 13 no findable link. Severity: 381 high, 396 medium, 261 low.
- Ids, difficulty and the published Daily calendar are unchanged. A game in progress keeps its own copy of the board, so an update does not alter it.
- 18 boards kept out of the Daily for ambiguity or wording were fixed and taken off `NOT_FOR_DAILY`. This only affects the next schedule.
- New test `poolLogic.test.ts`: no repeated hint on a medium board, no repeated label on any board.

## Patterns worth avoiding in new boards
- Two groups that are one category ("concepts" and "methods"), or one containing the other.
- A full grid: four topics by four cultures gives two perfect answers (gods of war, love, wisdom, death from Greece, Rome, Norse, Egypt).
- Groups separated only by dates or rank (EU accession waves, prize decades).
- A fourth card made up to fill a group, and cards cut to fit the width.

## Open risks
- Facts were judged from the reviewers' knowledge, without systematic web checks.
- No people have played the changed boards yet.
- A few hard boards stay knowledge-heavy on purpose (for example battles by century, `puzzle-0329`).
