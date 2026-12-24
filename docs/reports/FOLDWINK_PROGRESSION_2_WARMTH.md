# Progression step 2: Warmth, the first ability

Date: 2026-12-24.

## Sprint Summary

- Beating the Fox leaves a folded ember. In Medium games it lies by the board: touch it, then a word, and another word of the same group warms up too.
- A game keeps one special move. Wink and Warmth compete for it, and the choice is made on the board, without a selection screen.
- Players who already beat the Fox own Warmth at once.

## Changed Files

- Rules: `src/game/engine/warmth.ts`, `src/game/engine/grading.ts`, `src/game/state/store.ts`, `src/game/types/game.ts`, `src/persistence/gameRepository.ts`.
- Screens: `GameScreen`, `ResultScreen`, `Card` (`isWarm`), `FoldwinkTabs` (`moveSpent`), `FoxBoss`, new `Ember` and `src/styles/ember.css`.
- Contract: `CLAUDE.md`, `docs/PROGRESSION_RULES.md`.

## Tests Run

Typecheck, lint, puzzle validation, build and all unit tests pass. Browser suites: see the pull request.

## Manual QA Notes

Chrome at 390x844 in Russian: ember ready, armed and spent, two warm words of one group, the same state after a reload, and a win that pays 150 folds without the unaided bonus.

## Open Risks

- The ember cue is built from the existing wood and paper recordings and has not been judged by ear.
- Its strength against Wink is a guess and needs real players.
- Not checked on physical phones or by ear.

## Go / No-Go for next sprint

Go for chapter 2, the Owl and Golden Seam.
