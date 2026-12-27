import { CircleHelp, LayoutGrid, Moon, Sun, Users, Volume2, VolumeX } from 'lucide-react'
import { Suspense, useEffect, useEffectEvent, useRef, useState } from 'react'
import { GamePicker } from './components/GamePicker'
import { GameTabs } from './components/GameTabs'
import { HelpDialog } from './components/HelpDialog'
import { LoadError } from './components/LoadError'
import { SiteLogo } from './components/SiteLogo'
import { SiteVersion } from './components/SiteVersion'
import { GAMES } from './games'
import { navigate, usePathname } from './hooks/usePathname'
import { useStoredState } from './hooks/useStoredState'
import { useTheme } from './hooks/useTheme'
import { sound } from './lib/sound'
import { isBoolean, readStored, writeStored } from './lib/storage'
import { currentGame, isPlaying } from './race/protocol'
import { RacePage } from './race/RacePage'
import { isRacePath, RACE_PATH } from './race/racePath'
import type { RoomGame } from './race/roomGames'
import { useRoom } from './race/useRoom'
import { TABLE_GAMES } from './table'
import './App.css'

const SITE_NAME = 'Puzzle Games'
/** Where the full name won't fit, as on the home screen (see the manifest). */
const SHORT_SITE_NAME = 'Puzzles'
const LAST_GAME_KEY = 'last-game'

const isGameId = (value: unknown): value is string => GAMES.some((game) => game.id === value)

const ROOM_GAMES: readonly RoomGame[] = [...TABLE_GAMES, ...GAMES]

/** The site around the games: header, tabs, sound and theme, and the help dialog. */
export default function App() {
  const pathname = usePathname()
  const [lastGameId, setLastGameId] = useState(() => readStored(LAST_GAME_KEY, GAMES[0].id, isGameId))
  const routed = GAMES.find((game) => game.path === pathname)
  if (routed && routed.id !== lastGameId) setLastGameId(routed.id)
  const lastGame = routed ?? GAMES.find((candidate) => candidate.id === lastGameId) ?? GAMES[0]
  const onRacePage = isRacePath(pathname)
  const roomSnapshot = useRoom()
  const { room } = roomSnapshot
  const current = room && currentGame(room)
  const raceGame = onRacePage && room ? ROOM_GAMES.find(({ id }) => id === (current?.game ?? room.game)) : undefined
  /** The game on screen; on the race page, the one the room is about. */
  const game: RoomGame = raceGame ?? lastGame
  const racing = onRacePage && current?.playing
  const { theme, toggleTheme } = useTheme()
  const [soundOn, setSoundOn] = useStoredState('sound', true, isBoolean)
  // Help belongs to one game, so switching games closes it.
  const [helpFor, setHelpFor] = useState<string | null>(null)
  const helpOpen = helpFor === game.id
  const [pickerOpen, setPickerOpen] = useState(false)

  // Every address names a game (or the race page): "/" and unknown paths become the last game played.
  useEffect(() => {
    if (!routed && !onRacePage) navigate(lastGame.path, { replace: true })
  }, [routed, onRacePage, lastGame.path])

  useEffect(() => {
    writeStored(LAST_GAME_KEY, lastGame.id)
  }, [lastGame])

  const pageTitle = onRacePage ? 'Play together' : game.title
  useEffect(() => {
    document.title = `${pageTitle} · ${SITE_NAME}`
  }, [pageTitle])

  // Waiting in a room, players can pass the time with another game; the next start calls them back.
  const roomSeen = useRef(room)
  useEffect(() => {
    const before = roomSeen.current
    roomSeen.current = room
    const now = room && currentGame(room)
    if (!now || !before || before.code !== room.code || currentGame(before)?.number === now.number) return
    if (now.playing && isPlaying(room)) navigate(RACE_PATH)
  }, [room])

  useEffect(() => {
    sound.enabled = soundOn
  }, [soundOn])

  // Each game's code arrives when it is first opened. Once the page has settled, fetch the rest
  // too, so switching games never has to wait.
  useEffect(() => {
    const preloadAll = () => ROOM_GAMES.forEach((game) => void game.preload().catch(() => {}))
    if ('requestIdleCallback' in window) {
      const idle = window.requestIdleCallback(preloadAll, { timeout: 4000 })
      return () => window.cancelIdleCallback(idle)
    }
    const timer = setTimeout(preloadAll, 2000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const unlockAudio = (event: Event) => {
      // Browsers don't count a modifier key on its own as a gesture that may start audio.
      if (event instanceof KeyboardEvent && ['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return
      sound.unlock()
    }
    window.addEventListener('pointerdown', unlockAudio)
    window.addEventListener('keydown', unlockAudio)
    return () => {
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
    }
  }, [])

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
    if (event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable="true"]')) {
      return
    }
    if (event.key === 'm' || event.key === 'M') {
      setSoundOn((on) => !on)
    } else if (event.key === '?' && !document.querySelector('dialog[open]')) {
      setHelpFor(game.id)
    } else if ((event.key === 'g' || event.key === 'G') && !document.querySelector('dialog[open]')) {
      setPickerOpen(true)
    } else {
      return
    }
    event.preventDefault()
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => handleShortcut(event)
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const { Help } = game
  const { Game } = lastGame

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="brand">
          <SiteLogo />
          <span className="brand-full">{SITE_NAME}</span>
          <span className="brand-short" aria-hidden="true">
            {SHORT_SITE_NAME}
          </span>
        </h1>
        {/* A race needs the room more than it needs a way out; "All games" still is one. */}
        {!racing && (
          <GameTabs games={GAMES} currentId={onRacePage ? null : game.id} onSelect={(next) => navigate(next.path)} />
        )}
        <div className="header-actions">
          <button
            type="button"
            className={`icon-button race-button${room ? ' is-in-room' : ''}`}
            onClick={() => navigate(RACE_PATH)}
            aria-current={onRacePage ? 'page' : undefined}
            aria-label={room ? 'Back to your room' : 'Play with friends'}
            title={room ? 'Back to your room' : 'Play with friends'}
          >
            <Users aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => setPickerOpen(true)}
            aria-label="All games"
            title="All games (G)"
          >
            <LayoutGrid aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => setHelpFor(game.id)}
            aria-label="How to play"
            title="How to play (?)"
          >
            <CircleHelp aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => setSoundOn(!soundOn)}
            aria-label="Sound"
            aria-pressed={soundOn}
            title={soundOn ? 'Mute (M)' : 'Unmute (M)'}
          >
            {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={toggleTheme}
            aria-label="Dark theme"
            aria-pressed={theme === 'dark'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </button>
        </div>
      </header>

      {onRacePage ? (
        <main className="game race" aria-label="Play together">
          <RacePage
            games={GAMES}
            snapshot={roomSnapshot}
            pathname={pathname}
            paused={helpOpen}
            onShowHelp={() => setHelpFor(game.id)}
          />
        </main>
      ) : (
        <main className="game" aria-label={game.title}>
          <LoadError key={game.id}>
            <Suspense fallback={<div className="game-loading" aria-busy="true" />}>
              <Game paused={helpOpen} />
            </Suspense>
          </LoadError>
        </main>
      )}

      <SiteVersion />

      {pickerOpen && (
        <GamePicker
          games={GAMES}
          currentId={onRacePage ? null : game.id}
          onSelect={(next) => {
            setPickerOpen(false)
            navigate(next.path)
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}

      {helpOpen && (
        <HelpDialog title={`How to play ${game.title}`} onClose={() => setHelpFor(null)}>
          <LoadError>
            <Suspense fallback={<p className="help-lead">Loading…</p>}>
              <Help />
            </Suspense>
          </LoadError>
        </HelpDialog>
      )}
    </div>
  )
}
