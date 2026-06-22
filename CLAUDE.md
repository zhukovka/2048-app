# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # start dev server (localhost:5173)
npm run build      # type-check + production build
npm run lint       # ESLint
npm run test       # run tests once (vitest)
npm run test:watch # run tests in watch mode
```

## Architecture

The app is intentionally flat — no component subdirectories.

**`src/game.ts`** — all game logic as pure functions, zero React imports.
- `GameState` holds `grid` (4×4 number[][]), `score`, `best`, `won`, `over`.
- `move(state, direction)` returns a new state or the same reference if the move was a no-op (used as the changed-check in App).
- Direction unification: `up`/`down` are handled by transposing the grid, applying `applyLeft`/`applyRight`, then transposing back.
- `best` score lives inside `GameState` (not localStorage directly); `initGame(existingBest)` carries it across new games.

**`src/App.tsx`** — all React code in a single component.
- `AppState = { current: GameState, history: GameState[] }` — the history stack is the undo mechanism; each valid move pushes the previous state onto it.
- Keyboard handling via `useEffect` + `window.addEventListener('keydown')`.
- Swipe handling via `onTouchStart`/`onTouchEnd` on the board `div`; dominant-axis threshold is 20 px.
- `won` overlay is not implemented yet — only `game.over` triggers an overlay.

**`src/game.test.ts`** — Vitest unit tests covering all game logic. Uses `vi.spyOn(Math, 'random')` to make tile spawning deterministic.

## Key invariants

- A tile merges at most once per move (`slideRow` processes pairs left-to-right with a single pass).
- `move()` returns the exact same state reference on no-op — `App` uses `next === s.current` to skip history push and re-render.
- `best` is never lower than `score` after any move.
