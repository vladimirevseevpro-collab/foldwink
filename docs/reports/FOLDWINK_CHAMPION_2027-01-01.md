# Foldwink: the Champion level (2027-01-01)

Requested by the product owner: a level with very hard, non-obvious word sets
that stay logical and have no double readings.

## What was added

- A fourth deck, "Champion", after Master. It opens after three Master wins and
  shows how many of its boards are solved.
- 30 boards, 10 per language, ids `9901` to `9910`, written separately for
  each language. They get harder towards the end of the deck.
- Short explanations after the game where a connection is not plain.
- 400 folds for a clean win (Master pays 250).

The rules live in `docs/PROGRESSION_RULES.md`, section "Champion".

## How the boards mislead

- **False links:** a word fits a second group, but its own group has no fifth
  candidate, so it is forced back.
- **Phantom category:** four or five words look like a group (chess, birds,
  currencies) but are spread over all the real ones.
- **Word mechanics:** anagrams, hidden cities and drinks, a lost first letter.

## Review

- One independent Claude reviewer per language solved every board from shuffled
  words before seeing the answers. Two rounds: 30 boards, then 10 that were new
  or had been changed.
- The first round found real second solutions in three boards (RU "Мягкая
  посадка", DE "Viel Lärm um nichts", EN "A Bad Lot") and arguable ones in three
  more. All were fixed, or replaced.
- Five boards were replaced because they were too easy or open to argument.
- Second round: 10 of 10 matched, none with a second solution.
- After it two words changed: Sand became Teppich, because Asche and Sand mean
  nearly the same tennis surface, and Shuffle became Amble, because the game has
  a button with that name. A third round with a fresh reviewer solved both
  boards blind again: 2 of 2, no second solution.
- "Early Risers" (EN) was fair but rated 2 of 5, so "Bottoms Up" replaced it.
  Its first draft allowed a looser anagram reading with other full solutions.
  The corrected board was solved blind by another fresh reviewer: one solution.
- With that, every shipped board has been solved blind in its final wording of
  the sixteen words.
- The reviewers worked from language knowledge, without dictionaries.

## Also fixed

The Master deck was missing from the Russian and German menu after a reload
until a game had been played, because the first content payload of those
languages holds no Master board. The menu now fetches the next one.

## Open risk

No person has played these boards yet. `playtest` is `null` and the difficulty
is an estimate.
