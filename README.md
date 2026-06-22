# 2048

A React + TypeScript implementation of the 2048 puzzle game, styled to match the Bluedot Figma design.

## Approach & Architecture

Game logic and UI are kept strictly separate:

- **`src/game.ts`** — all game logic as pure functions with zero React imports. `GameState` holds the 4×4 grid, score, best score, and win/over flags. `move()` returns the same state reference on a no-op so the UI can skip unnecessary re-renders with a single reference check.
- **`src/App.tsx`** — a single React component that owns `AppState = { current: GameState, history: GameState[] }`. The history array is the entire undo mechanism: each valid move pushes the previous state onto the stack; undo pops it.

Key decisions:

- **Direction unification** — `up`/`down` are handled by transposing the grid, applying the same left/right slide functions, then transposing back. This keeps the core slide logic in one place (`slideRow`).
- **No-op detection** — `move()` returns the exact same object reference when the grid doesn't change. `App` uses `next === s.current` to skip history push and re-render, avoiding spurious tile spawns.
- **Best score threading** — `best` lives inside `GameState` and is passed into `initGame(existingBest)` on new game, keeping it in sync without a separate localStorage layer.
- **Swipe support** — dominant-axis detection with a 20 px threshold on `onTouchStart`/`onTouchEnd`, no third-party gesture library needed.

## Running locally

```bash
npm install
npm run dev      # starts dev server at http://localhost:5173
```

Other commands:

```bash
npm run build    # type-check + production build
npm run lint     # ESLint
npm run test     # run tests once
```

## Known limitations & future improvements

- **Won overlay** — the `won` flag is tracked in `GameState` but there is no UI overlay for it yet; only `game.over` triggers an overlay. A "You win! Keep going?" screen would need to be wired up.
- **Score persistence** — the best score resets on page refresh. Persisting it to `localStorage` would be a small addition.
- **Tile animations** — tiles appear and merge without motion. CSS transitions keyed on tile identity (rather than grid position) would require tracking tile IDs across moves.
- **Accessibility** — keyboard navigation works, but the board has no live-region announcements for screen readers.
