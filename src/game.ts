export type Grid = number[][]
export type Direction = 'up' | 'down' | 'left' | 'right'

export interface GameState {
  grid: Grid
  score: number
  best: number
  won: boolean
  over: boolean
}

function slideRow(row: number[]): { row: number[]; score: number } {
  const tiles = row.filter(v => v !== 0)
  const result: number[] = []
  let score = 0
  let i = 0
  while (i < tiles.length) {
    if (i + 1 < tiles.length && tiles[i] === tiles[i + 1]) {
      const merged = tiles[i] * 2
      result.push(merged)
      score += merged
      i += 2
    } else {
      result.push(tiles[i])
      i++
    }
  }
  while (result.length < 4) result.push(0)
  return { row: result, score }
}

function transpose(grid: Grid): Grid {
  return grid[0].map((_, c) => grid.map(row => row[c]))
}

function applyLeft(grid: Grid): { grid: Grid; score: number } {
  let total = 0
  const newGrid = grid.map(row => {
    const { row: r, score } = slideRow(row)
    total += score
    return r
  })
  return { grid: newGrid, score: total }
}

function applyRight(grid: Grid): { grid: Grid; score: number } {
  let total = 0
  const newGrid = grid.map(row => {
    const { row: r, score } = slideRow([...row].reverse())
    total += score
    return r.reverse()
  })
  return { grid: newGrid, score: total }
}

function gridsEqual(a: Grid, b: Grid): boolean {
  return a.every((row, r) => row.every((val, c) => val === b[r][c]))
}

export function addRandomTile(grid: Grid): Grid {
  const empty: [number, number][] = []
  grid.forEach((row, r) => row.forEach((val, c) => { if (val === 0) empty.push([r, c]) }))
  if (empty.length === 0) return grid
  const [r, c] = empty[Math.floor(Math.random() * empty.length)]
  const value = Math.random() < 0.9 ? 2 : 4
  const next = grid.map(row => [...row])
  next[r][c] = value
  return next
}

export function hasMovesLeft(grid: Grid): boolean {
  for (const row of grid)
    for (const val of row)
      if (val === 0) return true
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const v = grid[r][c]
      if (c + 1 < 4 && grid[r][c + 1] === v) return true
      if (r + 1 < 4 && grid[r + 1][c] === v) return true
    }
  return false
}

export function initGame(existingBest = 0): GameState {
  let grid: Grid = Array(4).fill(null).map(() => Array(4).fill(0))
  grid = addRandomTile(grid)
  grid = addRandomTile(grid)
  return { grid, score: 0, best: existingBest, won: false, over: false }
}

export function move(state: GameState, dir: Direction): GameState {
  let newGrid: Grid
  let scoreGain: number

  if (dir === 'left') {
    const r = applyLeft(state.grid); newGrid = r.grid; scoreGain = r.score
  } else if (dir === 'right') {
    const r = applyRight(state.grid); newGrid = r.grid; scoreGain = r.score
  } else if (dir === 'up') {
    const r = applyLeft(transpose(state.grid)); newGrid = transpose(r.grid); scoreGain = r.score
  } else {
    const r = applyRight(transpose(state.grid)); newGrid = transpose(r.grid); scoreGain = r.score
  }

  if (gridsEqual(state.grid, newGrid)) return state

  const gridWithTile = addRandomTile(newGrid)
  const newScore = state.score + scoreGain
  const newBest = Math.max(state.best, newScore)
  const won = state.won || gridWithTile.some(row => row.includes(2048))
  const over = !hasMovesLeft(gridWithTile)

  return { grid: gridWithTile, score: newScore, best: newBest, won, over }
}
