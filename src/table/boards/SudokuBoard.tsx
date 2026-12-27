import { Pencil } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import { boxOf, columnOf, PEERS, rowOf } from '../../games/sudoku/sudoku'
import type { BoardProps } from '../board'
import { SUDOKU_LIVES, type SudokuView } from '../rules/sudokuTogether'
import { NOBODY } from '../rules/types'
import { Lives } from './MinesBoard'

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

export function SudokuBoard({ state, you, names, canMove, over, onMove }: BoardProps) {
  const { values, by, lives, last } = state as SudokuView
  const [selected, setSelected] = useState<number | null>(null)
  const [pencil, setPencil] = useState(false)
  /** Everyone's notes are their own, and stay on their device. */
  const [notes, setNotes] = useState<Record<number, number[]>>({})
  const shownDigit = selected === null ? 0 : values[selected]

  const enter = (digit: number) => {
    if (selected === null || values[selected] || over || you < 0) return
    if (pencil) {
      const own = notes[selected] ?? []
      setNotes({ ...notes, [selected]: own.includes(digit) ? own.filter((other) => other !== digit) : [...own, digit] })
    } else if (canMove) {
      onMove([selected, digit])
    }
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return
    const arrow = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (/^[1-9]$/.test(event.key)) enter(Number(event.key))
    else if (event.key === 'n' || event.key === 'N') setPencil(!pencil)
    else if (arrow && selected !== null) {
      const next = selected + arrow
      if (next < 0 || next > 80 || (Math.abs(arrow) === 1 && rowOf(next) !== rowOf(selected))) return
      setSelected(next)
    } else return
    event.preventDefault()
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  const news = !last ? null : `${last.seat === you ? 'You' : names[last.seat]}: ${last.digit} ${last.right ? 'is right' : 'was wrong, a life is gone'}.`

  return (
    <div className="sudoku-team">
      <div className="board-head">
        <Lives left={lives} of={SUDOKU_LIVES} />
        <span role="status" className={last && !last.right ? 'is-error' : undefined}>
          {news}
        </span>
      </div>
      <div className="sudoku-team-grid" role="group" aria-label="Sudoku grid">
        {values.map((value, cell) => {
          const owner = by[cell]
          const wrong = last && !last.right && last.cell === cell && !value
          // Notes that a digit has ruled out since are left away.
          const open = value ? [] : (notes[cell] ?? []).filter((digit) => !PEERS[cell].some((peer) => values[peer] === digit))
          return (
            <button
              key={cell}
              type="button"
              className={[
                'sudoku-team-cell',
                columnOf(cell) % 3 === 2 && columnOf(cell) < 8 && 'has-right',
                rowOf(cell) % 3 === 2 && rowOf(cell) < 8 && 'has-bottom',
                cell === selected && 'is-selected',
                selected !== null && cell !== selected && PEERS[selected].includes(cell) && 'is-peer',
                value > 0 && value === shownDigit && cell !== selected && 'is-same',
                wrong && 'is-wrong',
                last?.right && last.cell === cell && !over && 'is-last',
              ]
                .filter(Boolean)
                .join(' ')}
              data-seat={owner === NOBODY ? undefined : owner}
              aria-pressed={cell === selected}
              aria-label={`Row ${rowOf(cell) + 1}, column ${columnOf(cell) + 1}, box ${boxOf(cell) + 1}: ${value || 'empty'}${owner === NOBODY ? '' : `, by ${names[owner]}`}`}
              onClick={() => setSelected(cell)}
            >
              {value > 0
                ? value
                : open.length > 0 && (
                    <span className="sudoku-team-notes">
                      {DIGITS.map((digit) => (
                        <span key={digit}>{open.includes(digit) && digit}</span>
                      ))}
                    </span>
                  )}
            </button>
          )
        })}
      </div>
      {you >= 0 && !over && (
        <div className="sudoku-team-keys">
          {DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              className="button"
              disabled={selected === null || values[selected] > 0 || values.filter((value) => value === digit).length === 9}
              onClick={() => enter(digit)}
            >
              {digit}
            </button>
          ))}
          <button type="button" className={`button${pencil ? ' is-active' : ''}`} aria-pressed={pencil} aria-label="Notes" title="Notes (N)" onClick={() => setPencil(!pencil)}>
            <Pencil aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
