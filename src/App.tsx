import { useEffect, useCallback } from 'react'
import { useState } from 'react'
import type { GameState, Direction } from './game'
import { initGame, move } from './game'
import logoSrc from './assets/Logo.svg'
import './App.css'

type AppState = {
  current: GameState
  history: GameState[]
}

function App() {
  const [app, setApp] = useState<AppState>(() => ({
    current: initGame(),
    history: [],
  }))

  const handleMove = useCallback((dir: Direction) => {
    setApp(s => {
      const next = move(s.current, dir)
      if (next === s.current) return s
      return { current: next, history: [...s.history, s.current] }
    })
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Direction> = {
        ArrowLeft: 'left', ArrowRight: 'right',
        ArrowUp: 'up', ArrowDown: 'down',
      }
      const dir = map[e.key]
      if (dir) { e.preventDefault(); handleMove(dir) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleMove])

  const [touchStart, setTouchStart] = useState<[number, number] | null>(null)

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]
    setTouchStart([t.clientX, t.clientY])
  }

  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart) return
    const t = e.changedTouches[0]
    const dx = t.clientX - touchStart[0]
    const dy = t.clientY - touchStart[1]
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return
    handleMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'))
    setTouchStart(null)
  }

  const { current: game, history } = app
  const canUndo = history.length > 0

  const [keepGoing, setKeepGoing] = useState(false)

  const handleNewGame = () => {
    setKeepGoing(false)
    setApp(s => ({ current: initGame(s.current.best), history: [] }))
  }

  const handleUndo = () =>
    setApp(s => {
      if (s.history.length === 0) return s
      return { current: s.history[s.history.length - 1], history: s.history.slice(0, -1) }
    })

  return (
    <div className="game-page">
      <header className="game-header">
        <div className="logo">
          <img src={logoSrc} alt="Bluedot 2048" className="logo-image" />
        </div>

        <div className="score-group">
          <div className="score-box score-box--filled">
            <span className="score-label">SCORE</span>
            <span className="score-value">{game.score}</span>
          </div>
          <div className="score-box score-box--outlined">
            <span className="score-label">BEST</span>
            <span className="score-value">{game.best}</span>
          </div>
        </div>

        <button className="btn-new-game" onClick={handleNewGame}>New Game</button>
      </header>

      <main className="game-main">
        <div
          className="board"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          aria-label="2048 game board"
        >
          {game.grid.flat().map((value, i) => (
            <div
              key={i}
              className="tile"
              data-value={value > 0 ? String(value) : 'empty'}
            >
              {value > 0 ? value : ''}
            </div>
          ))}
        </div>

        {game.won && !keepGoing && !game.over && (
          <div className="game-overlay game-overlay--won">
            <p className="overlay-title">You Win!</p>
            <button className="btn-overlay" onClick={() => setKeepGoing(true)}>Keep Going</button>
            <button className="btn-overlay" onClick={handleNewGame}>New Game</button>
          </div>
        )}

        {game.over && (
          <div className="game-overlay">
            <p className="overlay-title">Game Over</p>
            <button className="btn-overlay" onClick={handleNewGame}>Try Again</button>
          </div>
        )}
      </main>

      <footer className="game-footer">
        <div className="undo-wrapper">
          <button
            className="btn-undo"
            onClick={handleUndo}
            disabled={!canUndo}
            aria-label="Undo last move"
          >
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path
                d="M6 13C7 9 11 6 16 6C22 6 27 10.5 27 16.5C27 22.5 22 27 16 27C11 27 7 24 6 20"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none"
              />
              <path
                d="M6 7V14H13"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"
              />
            </svg>
          </button>
        </div>
        <p className="copyright">© 2026 Bluedot. All rights reserved.</p>
      </footer>
    </div>
  )
}

export default App
