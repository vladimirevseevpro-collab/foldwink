# Foldwink: an easier first game and duel entry (2027-01-01)

Follows the advice of the outside review (GPT, Gemini, DeepSeek), approved by
the product owner. The rule stays: the player learns by doing, no instructions.

## Sprint summary

**A friend opens a duel link**

- The board is the first thing on the screen: no tutorial flash while the puzzle
  loads, no opening scene, no "open in full size" question inside another app.
- Under the title stands what the friend did ("Your friend solved it with 1
  mistake. You?") instead of "MEDIUM · Friend's challenge".
- Who has never finished a game reads one line under the board: four groups of
  four, the fourth mistake ends the game. It leaves with the first group or
  mistake and the board does not move. The long Wink note waits for later.
- The language changes only when the duel really starts and returns afterwards,
  also after a reload. A broken link changes nothing.
- "Send your result to your friend" is now the main button of the result.
- "Next puzzle" leads a player without Medium to the starter puzzles. Before, it
  opened another board of the friend's level, past the Medium lock.
- Old `?vs=` links load their puzzle; before, only the 30 boards of the first
  load worked. A retried duel keeps the friend's result over a reload.

**The first game and the desk**

- The very first game shows its title and the cards, no "EASY · Standard".
- The Master deck and the Challenge letter appear together with Medium. Until
  then the desk holds two decks and three objects. Medium stays visible.

## Not changed on purpose

Timer, length of the finale, an earlier Medium and the book before the first
game: the reviewers disagreed or asked for real players first.

## Changed files

`App.tsx`, `GameScreen.tsx`, `ResultScreen.tsx`, `MenuScreen.tsx`,
`FoldwinkTabs.tsx`, `EmbeddedMobileLaunch.tsx`, `LanguageToggle.tsx`,
`DuelSheet.tsx`, `languageLoan.ts` (new), `duel.ts`, `store.ts`, `appStore.ts`,
`challengeLink.ts`, `byLang.ts`, `progressionStrings.ts`, `sheets.css`,
`docs/PROGRESSION_RULES.md`, unit and browser tests.

## Tests run

460 unit tests, typecheck, lint, all three puzzle validators and the build
budget pass. Browser suites: duel and sharing 7/7, first run 12/12, menu and
progression 8/8, results 5/5, retention 4/4, tabs 12/12, embed 5/5, language 1/1.
By hand in a browser: a reload in the middle of a borrowed-language duel keeps
today's solved Daily solved, and a duel inside an embedded phone page opens the
board without the full-size question. The long `w3-core-ux-qa` picture run was
not finished; only its changed keyboard part was run.

## Manual QA notes

Looked at in EN, DE and RU at 390 and 320 px: first game, duel board, duel
result, menu before and after Medium opens.

## Open risks

- A friend who does not read the language of the puzzle still gets it in that
  language: a puzzle exists in one language only.
- A duel link replaces an unfinished game, as any new game does.
- Not yet tried by real newcomers or on a real phone.

## Go / No-Go

Go for a phone check. A public release needs the owner's own word.

## Follow-up: where nothing may be saved

Found by the owner on an iPhone, in the game embedded in another app: Russian
menu, German daily puzzle. The browser refused to save there. The screen kept
the chosen language, the puzzles asked the storage, found nothing and fell back
to the language of the phone. Older than the duel change.

- The language on the screen is now the only source, for the puzzles too.
- Blocked browser storage is replaced by memory, so settings last until the game
  is closed. A storage that throws on access no longer stops the game at start.
- Without a database the same saving rules run in memory. Before, a finished
  game waited for a tap on the warning instead of opening its result.
- The warning on every screen became one quiet line at the foot of the menu. The
  alarm stays for a save that fails in the middle and for a second tab.

`tests/e2e/no-storage-qa.mjs` covers all of it; it fails on the earlier build.
