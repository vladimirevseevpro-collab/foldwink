# Foldwink: steady taps (2027-01-01)

## Summary

Tapping two cards quickly sometimes selected only one. Two causes:

1. `Grid` remembered card places by client rect, which includes the deal
   animation and the page scroll. The first tap after the deal made the cards
   glide in from those stale places, and the next tap hit another card.
   Places now come from layout, so only a real reorder glides.
2. A press near a card's rim tilts the card, the rim leaves the finger, and the
   browser sends the click to the mat. The mat now passes it to the card whose
   cell was pressed and released. The gap between cards belongs to the nearer one.

## Changed files

`src/components/Grid.tsx`, `src/utils/gridHit.ts` and its test,
`tests/e2e/quick-taps-qa.mjs`, `tests/e2e/run-all.mjs`, `docs/TODO.md`.

## Tests

`tests/e2e/quick-taps-qa.mjs` taps 80 pairs (phone and wide board, card middles
and corners). Build `61ab490` loses a tap in 65 of them, this change in none.
On `61ab490` the first tap after the deal, or after a scroll, restarts a glide of
all 16 cards (from about 210 px away); now neither does. Measured in Chromium.

## Open risks

Not tried on a real iPhone.

## Go / No-Go

Go for review. Deployment needs the owner's approval.
