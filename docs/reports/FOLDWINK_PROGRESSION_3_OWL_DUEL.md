# Progression, step 3: the Owl, the Golden Seam and the friend duel

2027-01-01, branch `claude/progression-owl-duel` (contains step 2, Warmth).

## Summary

- **The Owl**, boss of chapter two: three boards in a row, four mistakes for all of them. Nine new boards, three per language, each with words that tempt into a second group.
- **The Golden Seam**, its gift: mends one mistake during a Medium game. Shares the one move of a game with Wink and Warmth.
- **Friend duel**: the challenge link now carries the moves, both games are shown side by side, and an answer link brings the comparison back to the sender. An unfinished duel survives a reload.

## Changed files

- Engine: `seam.ts`, `moves.ts`, `duel.ts` (replaces `duelResponse.ts`), `result.ts`, `warmth.ts`, store.
- Content: `src/puzzles/owlNight.ts`.
- UI: `components/progression/{OwlBoss,BossBoard,OwlFigure,FlatOwl,Seam}.tsx`, `components/duel/*`. `BossBoard` is shared with the Fox.
- Storage: optional fields `owlSession`, `seam`, `moves`, `challenge`. Older records stay valid, and older builds ignore the new fields.
- Sound: cue `seam`.

## Decisions

- Speed no longer decides a duel, in line with the folds.
- Links from before 2027 still open. They show the number of mistakes without moves.
- The boards were written and checked in one pass by the same author. The test proves one solution against the listed temptations only.

## Open risks

- Difficulty of the three boards and of four shared mistakes is not tested on players.
- The seam cue was checked only as a generated file, not by ear.
- The Owl in the pop-up book and in the fight was seen with software WebGL only, not on a phone.
