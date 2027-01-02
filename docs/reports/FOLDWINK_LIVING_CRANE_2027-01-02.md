# Foldwink: the living crane (2027-01-02)

## Summary

The owner found the launch unclear, the touch on the book weak and the bird after
a solved group crude and gone in half a second. All four moments are now played
by one model: a sheet folded along a real crease pattern, lit and printed like
the rest of the book, whose wings bend along their length.

- **Solved group.** The four cards meet on the row that was just locked, fold
  crease by crease into a crane (1.1 s), and the crane takes the figure of the
  group away on a thread (about 2.5 s). Flights may overlap.
- **Win.** Eight to twelve cranes in the group colours climb past the result; a
  golden one comes last.
- **Touch on the menu book.** The open pages dip, the rows sway, scraps fly, and
  the crane circles the book. A sheet that is not a bird yet folds itself for one
  round and unfolds again.
- **Launch.** The book drops on the desk and opens, its rows stand up one after
  another, the crane flies out past the player, and the book moves onto its place
  on the menu. It no longer opens twice. 4.9 s the first time, 2.5 s later, and a
  touch skips it.

No 3D library: the paper renderer we have needed a better model and better
timing, which a library does not bring.

## Changed files

- New: `src/popup/flight.ts` (timing, tested), `src/popup/paperBird.ts` (the
  model), `src/fx/paperFlight.ts` (canvases above the page), sound cue `flutter`.
- `src/popup/stage.ts`, `scene.ts`, `mesh.ts`, `renderer.ts`, `art.ts`.
- `FoldCrane`, `VictoryConfetti`, `Intro`, `MenuCompanion`, `PopupCanvas`, `App`.
- Sound cue `fold` cut to the new marks. `CLAUDE.md`: the renderer may be used for
  these flights.

Slow devices keep the flat drawings; reduced motion shows none of this.

## Tests

Type check, lint, 489 unit tests, puzzle validation, build and size budget pass,
and so do 13 browser suites. They run on the flat drawings, because the test
machine has no graphics chip. The paper flights were checked separately, frame by
frame at 390x844 and 1280x800: two flights at once, and no canvas left behind
after a flight, a win or "Next puzzle".

## Open risks

- Speed on a real iPhone is not measured.
- The bird covers part of the board for a moment; it never blocks a touch.

## Go / No-Go

Go for review. Deployment needs the owner's approval.
