import { describe, it, expect, vi, afterEach } from 'vitest'
import type { GameState, Grid } from './game'
import { initGame, move, hasMovesLeft, addRandomTile } from './game'

function grid(values: number[][]): Grid {
  return values.map(row => [...row])
}

function countNonZero(g: Grid): number {
  return g.flat().filter(v => v !== 0).length
}

function state(g: Grid, score = 0, best = 0, won = false, over = false): GameState {
  return { grid: g, score, best, won, over }
}

afterEach(() => vi.restoreAllMocks())

describe('initGame', () => {
  it('creates a 4×4 grid with exactly 2 non-zero tiles', () => {
    const s = initGame()
    expect(s.grid).toHaveLength(4)
    expect(s.grid[0]).toHaveLength(4)
    expect(countNonZero(s.grid)).toBe(2)
  })

  it('starts with score 0, not won, not over', () => {
    const s = initGame()
    expect(s.score).toBe(0)
    expect(s.won).toBe(false)
    expect(s.over).toBe(false)
  })

  it('preserves an existing best score', () => {
    expect(initGame(1024).best).toBe(1024)
  })
})

describe('move left', () => {
  it('slides a tile to the leftmost empty cell', () => {
    const s = state(grid([[0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]))
    expect(move(s, 'left').grid[0][0]).toBe(2)
  })
})

describe('move right', () => {
  it('slides a tile to the rightmost empty cell', () => {
    const s = state(grid([[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]))
    expect(move(s, 'right').grid[0][3]).toBe(2)
  })
})

describe('move up', () => {
  it('slides a tile to the topmost empty cell', () => {
    const s = state(grid([[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [2, 0, 0, 0]]))
    expect(move(s, 'up').grid[0][0]).toBe(2)
  })
})

describe('move down', () => {
  it('slides a tile to the bottommost empty cell', () => {
    const s = state(grid([[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]))
    expect(move(s, 'down').grid[3][0]).toBe(2)
  })
})

describe('merging', () => {
  it('merges two equal tiles and adds their value to score', () => {
    const s = state(grid([[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]))
    const next = move(s, 'left')
    expect(next.grid[0][0]).toBe(4)
    expect(next.score).toBe(4)
  })

  it('does not double-merge: [2,2,2,0] merges only the first pair', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const s = state(grid([[2, 2, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]))
    const next = move(s, 'left')
    expect(next.grid[0][0]).toBe(4)
    expect(next.grid[0][1]).toBe(2)
    expect(next.score).toBe(4)
  })

  it('[2,2,2,2] produces [4,4] with score 8', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const s = state(grid([[2, 2, 2, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]))
    const next = move(s, 'left')
    expect(next.grid[0][0]).toBe(4)
    expect(next.grid[0][1]).toBe(4)
    expect(next.score).toBe(8)
  })

  it('updates best when score exceeds it', () => {
    const s = state(grid([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 1500, 1500)
    const next = move(s, 'left')
    expect(next.best).toBeGreaterThanOrEqual(next.score)
    expect(next.score).toBe(1500 + 2048)
    expect(next.best).toBe(1500 + 2048)
  })
})

describe('no-op move', () => {
  it('returns the same state reference if the move changes nothing', () => {
    // Checkerboard: all tiles at leftmost position, no adjacent equals → move left is a no-op
    const s = state(grid([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ]))
    expect(move(s, 'left')).toBe(s)
  })
})

describe('win detection', () => {
  it('sets won=true when a 2048 tile is produced', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const s = state(grid([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]))
    expect(move(s, 'left').won).toBe(true)
  })

  it('won flag stays true in subsequent moves', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const s = state(grid([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 0, 0, true)
    expect(move(s, 'left').won).toBe(true)
  })
})

describe('game over detection', () => {
  it('sets over=true when the spawned tile fills the last gap in an otherwise stuck grid', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0) // places tile at first empty cell, value=2
    // Moving left shifts row 3: [0,4,2,4] → [4,2,4,0]
    // Then new tile (value=2) fills [3][3] → grid becomes a checkerboard: game over
    const s = state(grid([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [0, 4, 2, 4],
    ]))
    expect(move(s, 'left').over).toBe(true)
  })
})

describe('hasMovesLeft', () => {
  it('returns true when there is an empty cell', () => {
    expect(hasMovesLeft(grid([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 0],
    ]))).toBe(true)
  })

  it('returns false for a full checkerboard with no adjacent equals', () => {
    expect(hasMovesLeft(grid([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ]))).toBe(false)
  })

  it('returns true when there are horizontal adjacent equals', () => {
    expect(hasMovesLeft(grid([
      [2, 2, 4, 8],
      [4, 8, 16, 32],
      [64, 128, 256, 512],
      [1024, 512, 256, 128],
    ]))).toBe(true)
  })

  it('returns true when there are vertical adjacent equals', () => {
    expect(hasMovesLeft(grid([
      [2, 4, 8, 16],
      [2, 8, 16, 32],
      [4, 32, 64, 128],
      [8, 64, 128, 256],
    ]))).toBe(true)
  })
})

describe('addRandomTile', () => {
  it('adds exactly one tile to an empty grid', () => {
    const empty = grid([[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])
    expect(countNonZero(addRandomTile(empty))).toBe(1)
  })

  it('returns the same grid when no empty cells exist', () => {
    const full = grid([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ])
    expect(addRandomTile(full)).toBe(full)
  })

  it('places a tile with value 2 or 4', () => {
    const empty = grid([[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])
    const result = addRandomTile(empty)
    const val = result.flat().find(v => v !== 0)
    expect([2, 4]).toContain(val)
  })
})
