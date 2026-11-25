# Games

One folder per game, holding everything it needs. The routes in `src/app/games/<game>/page.tsx` just render it. Everything runs in the browser and saves to localStorage. Engines are plain JS, so their tests run under bare Node with no test runner.

```
src/games/<game>/
  <game>.tsx        the UI, default export
  engine.mjs        rules and generation, no React
  engine.test.mjs   assert-based checks: node src/games/<game>/engine.test.mjs
  backdrop.tsx      the faint board on its /games card
```

```bash
npm run dev                                # http://localhost:3000/games
node src/games/sudoku/engine.test.mjs      # ~3 s
node src/games/crossword/engine.test.mjs
node src/games/blocks/engine.test.mjs
node src/games/minesweeper/engine.test.mjs
node src/games/stack/engine.test.mjs
node src/games/merge/engine.test.mjs
node src/games/cards/deck.test.mjs
node src/games/blackjack/engine.test.mjs
node src/games/video-poker/engine.test.mjs
node src/games/hi-lo/engine.test.mjs
```

Adding a game: make the folder, add `src/app/games/<game>/page.tsx`, and add a card in `src/app/games/page.tsx`.

## Sudoku

Daily and classic puzzles in four difficulties, with notes, auto notes, hints that explain themselves, check, undo/redo, a lens that dims cells that can't hold a digit, and per-difficulty stats.

| File | What it is |
|---|---|
| `engine.mjs` | Board geometry, human-style solver, grader, seeded generator, hints |
| `game.mjs` | Game state: placing, notes, auto notes, undo/redo, conflicts, daily streaks |
| `worker.mjs` | Web Worker that runs the generator off the main thread |
| `store.ts` | localStorage: saved games, stats, settings, pre-generated puzzles |
| `sound.ts` | Web Audio chimes (off by default) |
| `sudoku.tsx`, `dialogs.tsx`, `sudoku.css` | The UI |

**Difficulty.** The solver tries techniques easiest first and records the hardest one it needed. Easy uses only singles. Medium adds pairs, pointing pairs and box-line reduction. Hard adds triples and X-Wing. Expert needs Swordfish, XY-Wing or simple coloring, and the tests confirm the Hard set alone gets stuck. The generator removes clues in mirrored pairs, and only while the puzzle stays solvable by its tier's techniques, which also guarantees a unique solution. Daily puzzles are seeded from the local date and difficulty, so everyone gets the same puzzle on the same day.

## Crossword

A freeform crossword built fresh each time: every new word has to cross one already on the board. Easy is 7 everyday words, Hard is 14 longer ones with trickier clues, and Medium is 10 drawn from both. `words.mjs` holds the word banks, one `ANSWER clue` per line.

## Blocks

Drop pieces on an 8x8 board; full rows and columns clear. Three pieces per round, and every round dealt can be fully placed (the engine searches every order before dealing). Game over when none fit. A point per block, plus 10 x lines² per drop that clears. Each shape has its own color. Drag a piece (on touch it rides above your finger), tap a piece then a square, or press 1-3, arrows, Enter. `blocks.css` holds the clear animations.

## Minesweeper

Easy 9x9 with 10 mines, Medium 16x16 with 40, Hard 30x16 with 99. Mines are laid on the first click, never on or next to it, and only on boards that logic alone can clear from there, so there's never a forced guess (the engine solves each board before dealing it). Click to open, right-click or long-press to flag, click a number whose flags are all placed to open the rest around it. The flag button (or Space) swaps what a tap does. Arrows, Enter and F work too. Best time per difficulty.

## Stack

Blocks' shapes fall into an 8x16 well; full rows clear. Same colors and scoring as Blocks (a point per block, plus 10 x rows² per clear), and it gets faster every 10 lines. Arrows move and turn, Space drops, Esc pauses. On touch, drag to move, tap to turn, flick down to drop. It starts paused and pauses when you leave the tab. Borrows `randomPiece` and `dims` from `blocks/engine.mjs`.

## Merge

Slide every tile one way on a 4x4 board; two equal tiles that meet become one worth double, and a new 2 (sometimes a 4) appears. Each tile merges once per move. Score is the sum of every merged tile; no end goal, just your best. Arrows or WASD, or swipe. Tiles keep their ids so they slide; `merge.css` holds the grow and pop.

## Cards

What Blackjack, Video Poker and Hi-Lo share, in `cards/`. Play money only: one balance across all three, starting at 1,000, with a fresh 1,000 on the house when you can't cover the smallest bet. Shuffles are fair, so unlike the other games a round can be unwinnable. Every round is saved with its chips on each move, so a refresh resumes it and can't undo a bet.

| File | What it is |
|---|---|
| `deck.mjs` | Cards as numbers 0-51, names, shuffle |
| `chips.ts` | The balance, the bet, and `useRound`, which saves a round and settles it. An engine's round has a `bet`, a `phase` ending in `"over"`, and `net`: what it has done to your chips so far |
| `celebrate.ts` | The win: a burst of suits, and chips that fly to the balance. Scales with bets won; ten or more rains |
| `table.tsx`, `card.tsx`, `cards.css` | Header, buttons, bet chips, result, card faces and their animations |

## Blackjack

A fresh deck each round. The dealer stands on every 17 and naturals pay 3:2. Double on any two cards, including after a split; split any two cards worth the same, once, and split aces get one card each. H hits, S stands, D doubles, P splits, Enter deals.

## Video Poker

Jacks or Better with the 9/6 pay table. Tap cards (or 1-5) to hold, then draw once. Enter draws and deals.

## Hi-Lo

Call the next card higher or lower; each right call grows the pot, a wrong one loses it, a tie keeps it, and you can cash out after the first. Prices are fair odds from the cards left, less 2%. Up and Down call, Enter cashes out and deals.
