# Progression step 1: folds, the crane and the Fox

Date: 2026-12-24.

## Sprint Summary

- One currency, folds, replaces XP, levels and ranks in the interface. Existing XP carries over one to one.
- A paper crane on the menu grows through seven forms and answers to touch.
- The Palimpsest became the first chapter boss, the Fox. It creeps closer with every solved puzzle, needs no explanation text and folds flat group by group.
- The result screen shows the folds earned while the crane folds a little further, after losses too.

## Changed Files

- Rules: `src/game/application/rewardPolicy.ts`, `src/progression/{bosses,companion,archivistProfile}.ts`, `src/persistence/*`, `src/game/state/store.ts`.
- Figures: `src/progression/figures/*`, `src/components/progression/*`.
- Screens: `MenuScreen`, `ResultScreen`, `ArchivistPassportModal`, `IronContractModal`; `PalimpsestModal` is replaced by `FoxBoss`.
- Text: `src/i18n/progressionStrings.ts` (EN, RU, DE). One Russian boss group is now "Птицы", because "ТЕТЕРЕВ" is not a bird of prey.
- Contract: `CLAUDE.md` twist rule, `docs/PROGRESSION_RULES.md`.

## Tests Run

- Typecheck, lint, puzzle validation and build pass; 399 unit tests pass.
- 11 of 13 browser suites pass, including the Fox fight with a reload halfway.
- `responsive-smoke`: "mobile embed: offers a direct full-size launch" times out. It fails the same way on the base branch.
- `w4-feedback-motion-qa`: two timing checks (card tilt settles, result within 700 ms) fail now and then. Run alternately in a container without a GPU, the base branch failed 2 of 3 runs and this branch 0 of 3; earlier runs of this branch failed too.

## Manual QA Notes

Inspected at 390x844 in Chrome: the crane at every form, the fox approaching, the whole Fox fight in Russian from first group to reward, a won and a lost game, the passport.

## Open Risks

- Fold values and growth pace are calculated, not measured with players.
- Chapter 1 counts any solved puzzle; themed chapter sets need reviewed content.
- The Fox has one board per language, so a rematch repeats the same words.
- Not checked on physical phones or by ear.

## Go / No-Go for next sprint

Go for step 2 (first ability), after the owner has seen this step.
