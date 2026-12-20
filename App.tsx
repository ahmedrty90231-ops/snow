import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, ChevronRight, Copy, Lock, X } from 'lucide-react'
import { Backdrop, Deck, Logo } from './Title'
import { music, preload, sound } from './assets'
import { Game, Intro } from './Game'
import { chapters, map, masks, type State, type Mode } from './world'
import { Room } from './network'
const menu = ['Кампания', 'Сетевая игра', 'Маски', 'Настройки'],
  themes = ['Неон 80-х', 'Киберпанк', 'Ретро VHS'],
  ranks = ['C', 'B', 'A', 'A+', 'S']
const icons = [
  'M4 1H7V3H10V5H13V7H16V10H13V12H10V14H7V16H4Z',
  'M4 2H9V3H10V8H9V9H4V8H3V3H4ZM2 10H11V11H13V15H0V11H2ZM12 3H16V4H17V8H16V9H12ZM14 10H17V11H19V15H15V11H14Z',
  'M0 2H3V3H7V4H11V3H15V2H18V11H16V13H13V15H11V13H10V12H8V13H7V15H5V13H2V11H0ZM3 6V9H7V7H5V6ZM15 6H13V7H11V9H15Z',
  'M7 0H11V2H13V1H15V3H17V5H15V7H18V11H15V13H17V15H15V17H13V15H11V18H7V15H5V17H3V15H1V13H3V11H0V7H3V5H1V3H3V1H5V2H7ZM7 6V7H6V11H7V12H11V11H12V7H11V6Z',
]
function Icon({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 19 18" fill="currentColor">
      <path d={icons[n]} fillRule="evenodd" />
    </svg>
  )
}
const read = (key: string, def: number) =>
  Number(localStorage.getItem('vice:' + key) ?? def)
const save = (key: string, value: number) =>
  localStorage.setItem('vice:' + key, String(value))
const invite = new URLSearchParams(location.search).get('room') || ''
const points = (s: State) =>
  s.score + s.best * 250 + Math.max(0, Math.round(180 - s.time) * 10)
const rank = (s: State) =>
  [1600, 2400, 3300, 4400].filter((v) => points(s) >= v * (1 + s.level * 0.38))
    .length
export default function App() {
  const screenRef = useRef('home')
  const [screen, set] = useState(invite ? 'online' : 'home'),
    [sel, select] = useState(0),
    [theme, style] = useState(read('theme', 0)),
    [volume, vol] = useState(read('volume', 48)),
    [muted, mute] = useState(false),
    [playing, play] = useState(true),
    [progress, load] = useState(0),
    [boot, ready] = useState(false)
  const [level, chapter] = useState(0),
    [mask, wear] = useState(read('mask', 0)),
    [unlocked, unlock] = useState(read('open', 0)),
    [state, game] = useState<State>(),
    [run, restart] = useState(0)
  const [mode, choose] = useState<Mode>('coop'),
    [code, type] = useState(invite),
    [message, note] = useState(''),
    [linked, link] = useState(false),
    [copied, copy] = useState(false),
    room = useRef<Room | undefined>(undefined)
  function leave() {
    room.current?.close()
    room.current = undefined
    link(false)
    note('')
    set('home')
  }
  function back() {
    if (screen === 'pick') set('chapters')
    else leave()
  }
  function open(n: number) {
    sound('pickup')
    set(['chapters', 'online', 'masks', 'settings'][n])
  }
  function launch(s: State) {
    game(s)
    restart((x) => x + 1)
    set('game')
  }
  function finish(s: State) {
    game(s)
    set('result')
    if (s.status === 'won') {
      const n = Math.max(unlocked, s.level + 1)
      save('open', n)
      unlock(n)
      save('rank' + s.level, Math.max(rank(s), read('rank' + s.level, 0)))
    }
  }
  function connect(join: boolean) {
    room.current?.close()
    link(false)
    note('Подключение…')
    const r = new Room(join ? code : '', (text, connected) => {
      note(text)
      link(connected)
      if (!connected && screenRef.current === 'game') set('online')
    })
    room.current = r
    r.receive = (v) => {
      if (v.start) launch(v.start)
    }
  }
  useEffect(() => {
    preload(load)
    const t = setTimeout(() => ready(true), 1250)
    const unlockAudio = () => {
      music(true, read('volume', 48) / 100)
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
    }
    window.addEventListener('pointerdown', unlockAudio)
    window.addEventListener('keydown', unlockAudio)
    return () => {
      clearTimeout(t)
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
      room.current?.close()
    }
  }, [])
  useEffect(() => {
    if (!boot || screen === 'game' || screen === 'intro') return
    function handle(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        back()
        return
      }
      if ((e.target as HTMLElement).tagName === 'INPUT') return
      const dir = ['ArrowDown', 'KeyS'].includes(e.code)
        ? 1
        : ['ArrowUp', 'KeyW'].includes(e.code)
          ? -1
          : 0
      if (screen === 'home') {
        if (dir) {
          select((n) => (n + dir + 4) % 4)
          e.preventDefault()
        }
        if (e.code === 'Enter') {
          e.preventDefault()
          open(sel)
        }
      } else if (dir) {
        e.preventDefault()
        const buttons = Array.from(
          document.querySelectorAll<HTMLButtonElement>(
            '.panel button:not(:disabled):not(.close)',
          ),
        )
        buttons[
          (buttons.indexOf(document.activeElement as HTMLButtonElement) +
            dir +
            buttons.length) %
            buttons.length
        ]?.focus()
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })
  screenRef.current = screen
  const current = room.current
  return (
    <main className={'theme' + theme}>
      {screen === 'game' && state ? (
        <Game
          key={run}
          initial={state}
          room={current}
          exit={leave}
          end={finish}
        />
      ) : screen === 'intro' ? (
        <Intro
          level={level}
          next={() => set('pick')}
          back={() => set('chapters')}
        />
      ) : (
        <>
          <Backdrop />
          {screen === 'home' && (
            <>
              <Deck
                muted={muted}
                mute={() => {
                  music(playing, volume / 100, !muted)
                  mute(!muted)
                }}
                playing={playing}
                toggle={() => {
                  music(!playing, volume / 100, muted)
                  play(!playing)
                }}
              />
              <div className="front">
                <Logo />
                <nav>
                  {menu.map((label, n) => (
                    <button
                      className={sel === n ? 'selected' : ''}
                      key={label}
                      onFocus={() => select(n)}
                      onMouseEnter={() => select(n)}
                      onClick={() => open(n)}
                    >
                      <Icon n={n} />
                      {label}
                      <span>❯</span>
                    </button>
                  ))}
                </nav>
              </div>
            </>
          )}
          {screen !== 'home' && (
            <div className="overlay">
              <div className="panel">
                <button className="close" aria-label="Закрыть" onClick={back}>
                  <X />
                </button>
                {screen === 'chapters' && (
                  <>
                    <small>СЮЖЕТНАЯ КАМПАНИЯ</small>
                    <h2>Выбор главы</h2>
                    {chapters.map((v, j) => (
                      <button
                        className="row"
                        key={v}
                        disabled={j > unlocked}
                        onClick={() => {
                          chapter(j)
                          set('intro')
                        }}
                      >
                        <b>0{j + 1}</b>
                        {v}
                        <em>
                          {j > unlocked ? (
                            <Lock size={17} />
                          ) : (
                            ranks[read('rank' + j, -1)] || <ChevronRight />
                          )}
                        </em>
                      </button>
                    ))}
                  </>
                )}
                {(screen === 'masks' || screen === 'pick') && (
                  <>
                    <small>
                      {screen === 'pick'
                        ? chapters[level]
                        : 'КОЛЛЕКЦИЯ • ' + (unlocked + 1) + '/6'}
                    </small>
                    <h2>Выбор маски</h2>
                    {masks.map(([v, info], j) => (
                      <button
                        className="row"
                        disabled={j > unlocked}
                        key={v}
                        onClick={() => {
                          wear(j)
                          save('mask', j)
                        }}
                      >
                        <span
                          className="mask"
                          style={{
                            backgroundPosition: `${(j % 3) * 50}% ${Math.floor(j / 3) * 100}%`,
                          }}
                        />
                        <div>
                          {v}
                          <small>
                            {j > unlocked ? `Пройдите главу 0${j}` : info}
                          </small>
                        </div>
                        <em>
                          {j > unlocked ? (
                            <Lock size={17} />
                          ) : j === mask ? (
                            <Check />
                          ) : null}
                        </em>
                      </button>
                    ))}
                    {screen === 'pick' && (
                      <button
                        className="primary"
                        onClick={() => launch(map(level, 0, 'solo', mask))}
                      >
                        Начать миссию ▸
                      </button>
                    )}
                  </>
                )}
                {screen === 'settings' && (
                  <>
                    <small>СИСТЕМА</small>
                    <h2>Настройки</h2>
                    <p>Стиль интерфейса</p>
                    {themes.map((v, j) => (
                      <button
                        className="row"
                        key={v}
                        onClick={() => {
                          style(j)
                          save('theme', j)
                        }}
                      >
                        {v}
                        <em>{theme === j && <Check />}</em>
                      </button>
                    ))}
                    <p>Громкость • {volume}%</p>
                    <input
                      type="range"
                      value={volume}
                      onChange={(e) => {
                        const v = Number(e.target.value)
                        save('volume', v)
                        vol(v)
                        mute(false)
                        music(playing, v / 100, false)
                      }}
                    />
                    <p className="help">
                      WASD — движение · Shift — бег · ЛКМ — атака · ПКМ — бросок
                      · Space — добивание · E — взять оружие / оживить · R —
                      перезарядка · Tab — фраги · Esc — меню
                    </p>
                  </>
                )}
                {screen === 'online' && (
                  <>
                    <small>WEBRTC • 2 ИГРОКА</small>
                    <h2>Сетевая игра</h2>
                    {(!current || current.closed) && (
                      <>
                        <div className="split">
                          {(['coop', 'pvp'] as const).map((v, j) => (
                            <button
                              key={v}
                              className={mode === v ? 'primary' : 'row'}
                              onClick={() => choose(v)}
                            >
                              {['Кооператив', 'Десматч'][j]}
                            </button>
                          ))}
                        </div>
                        <button
                          className="primary"
                          onClick={() => connect(false)}
                        >
                          Создать комнату
                        </button>
                        <p>Или введите код приглашения</p>
                        <div className="split">
                          <input
                            placeholder="0000"
                            maxLength={4}
                            inputMode="numeric"
                            value={code}
                            onChange={(e) =>
                              type(e.target.value.replace(/\D/g, ''))
                            }
                          />
                          <button
                            className="row"
                            disabled={code.length !== 4}
                            onClick={() => connect(true)}
                          >
                            Войти
                          </button>
                        </div>
                      </>
                    )}
                    {current && !current.closed && (
                      <>
                        <button
                          className="row"
                          onClick={async () => {
                            const url = new URL(location.href)
                            url.searchParams.set('room', current.code)
                            try {
                              await navigator.clipboard.writeText(url.href)
                              copy(true)
                              setTimeout(() => copy(false), 1800)
                            } catch {
                              prompt('Приглашение', url.href)
                            }
                          }}
                        >
                          Комната {current.code}
                          <em>{copied ? <Check /> : <Copy />}</em>
                        </button>
                        {current.host && linked && (
                          <button
                            className="primary"
                            onClick={() => {
                              const s = map(
                                mode === 'pvp' ? 1 : Math.min(unlocked, 4),
                                0,
                                mode,
                                mode === 'pvp' ? 0 : mask,
                              )
                              current.send({ start: s })
                              launch(s)
                            }}
                          >
                            Начать {mode === 'coop' ? 'кооператив' : 'десматч'}
                          </button>
                        )}
                      </>
                    )}
                    <p>{message}</p>
                  </>
                )}
                {screen === 'result' && state && (
                  <>
                    <small>{chapters[state.level]}</small>
                    <h2>
                      {state.status === 'won'
                        ? 'Миссия выполнена'
                        : 'Сигнал потерян'}
                    </h2>
                    {state.status === 'won' && (
                      <>
                        <strong>{ranks[rank(state)]}</strong>
                        <p>
                          Время: {Math.round(state.time)} сек • Комбо: ×
                          {state.best}
                        </p>
                        <p>
                          Стиль и атаки: {state.score} • Всего: {points(state)}
                        </p>
                      </>
                    )}
                    {state.mode === 'solo' && (
                      <button
                        className="primary"
                        onClick={() => {
                          if (state.status === 'lost')
                            launch(map(level, 0, 'solo', mask))
                          else set('chapters')
                        }}
                      >
                        {state.status === 'lost' ? 'Повторить' : 'К главам'}
                      </button>
                    )}
                  </>
                )}
                <button className="back" onClick={back}>
                  <ArrowLeft size={16} />
                  {screen === 'pick' ? 'К главам' : 'В меню'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {!boot && progress < 1 && (
        <div className="boot">
          <Logo />
          <small>ЗАГРУЗКА VHS...</small>
          <progress max={1} value={progress} />
        </div>
      )}
      <div className="scan" />
    </main>
  )
}
