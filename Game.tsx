import { useEffect, useRef, useState } from 'react'
import { Pause, PhoneCall } from 'lucide-react'
import { chapters, controls, map, tick, type State } from './world'
import { sceneView } from './scene'
import { names, sound } from './assets'
import type { Room } from './network'

const calls = [
  'У нас протечка на Оушен-драйв. Квартира 305. Убери всех людей Марко и забери список гостей.',
  'В списке — клуб «Мираж». Найди тех, кто прячется за сценой. Они знают, куда уходят деньги.',
  'След ведёт в казино под отелем. Сегодня банк играет против тебя. Закрой оба зала.',
  'Они купили весь участок. Доберись до архива, пока дело твоего брата не исчезло навсегда.',
  'Ты узнал мой голос? Я жду тебя наверху. Из пентхауса прекрасно видно весь город. Последний звонок, брат.',
]
export function Intro({
  level,
  next,
  back,
}: {
  level: number
  next: () => void
  back: () => void
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [n, set] = useState(0),
    [drive, go] = useState(false),
    text = calls[level]
  const [unsupported, failed] = useState(false),
    depart = useRef(0)
  const advance = () => {
    if (drive) return
    if (n < text.length) set(text.length)
    else {
      depart.current = performance.now()
      go(true)
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Escape') back()
      if (['Enter', 'Space'].includes(e.code)) advance()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => {
    if (!drive) return
    const a = setTimeout(next, 1500)
    return () => clearTimeout(a)
  }, [drive])
  useEffect(() => {
    const timer = setInterval(
      () => set((x) => Math.min(x + 1, text.length)),
      34,
    )
    sound('pickup')
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    const state = map(level, 0, 'solo', 0)
    let view: ReturnType<typeof sceneView>
    try {
      view = sceneView(ref.current!, state, true)
    } catch {
      failed(true)
      return
    }
    let frame = 0
    const loop = () => {
      view.render(
        state,
        0,
        0,
        depart.current ? (performance.now() - depart.current) / 1000 : 0,
      )
      frame = requestAnimationFrame(loop)
    }
    loop()
    return () => {
      cancelAnimationFrame(frame)
      view.dispose()
    }
  }, [])
  if (unsupported)
    return (
      <div className="overlay">
        <div className="panel">
          <h2>Нужен WebGL 2</h2>
          <p>
            Включите аппаратное ускорение в браузере или откройте игру на другом
            устройстве.
          </p>
          <button className="primary" onClick={back}>
            Назад
          </button>
        </div>
      </div>
    )
  return (
    <section className="game" onClick={advance}>
      <canvas ref={ref} />
      {!drive && (
        <div className="dialog panel">
          <div className="portrait">
            <div
              className="mask"
              style={{
                backgroundPosition: level === 4 ? '50% 100%' : '100% 0%',
              }}
            />
          </div>
          <div>
            <small>
              <PhoneCall size={16} /> АВТООТВЕТЧИК • 0{level + 1}
            </small>
            <p>{text.slice(0, n)}▌</p>
            <button className="primary">
              {n < text.length ? 'Пропустить' : 'Выехать'} ▸
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
export function Game({
  initial,
  room,
  exit,
  end,
}: {
  initial: State
  room?: Room
  exit: () => void
  end: (s: State) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    input = useRef(controls()),
    paused = useRef(false),
    [pause, setPause] = useState(false),
    [tab, show] = useState(false),
    [hud, set] = useState(initial),
    [error, fail] = useState(false)
  const id = room && !room.host ? 1 : 0,
    p = hud.actors[id],
    i = input.current
  function toggle() {
    paused.current = !paused.current
    setPause(paused.current)
    Object.assign(i, controls())
  }
  useEffect(() => {
    let state = structuredClone(initial),
      frame = 0,
      last = performance.now(),
      sync = 0,
      ui = 0,
      remote = controls(),
      stop = false
    let view: ReturnType<typeof sceneView>
    try {
      view = sceneView(canvas.current!, state)
    } catch {
      fail(true)
      return
    }
    const keys = new Set<string>(),
      fx: State['fx'] = []
    const actions: Record<string, string> = {
      KeyR: 'reload',
      KeyE: 'use',
      Space: 'finish',
    }
    function key(e: KeyboardEvent) {
      const down = e.type === 'keydown'
      if (e.code === 'Tab') {
        e.preventDefault()
        show(down)
      }
      if (e.code === 'Escape' && down && !e.repeat) toggle()
      if (down) keys.add(e.code)
      else keys.delete(e.code)
      i.x = +keys.has('KeyD') - +keys.has('KeyA')
      i.z = +keys.has('KeyS') - +keys.has('KeyW')
      i.run = e.shiftKey
      if (down && actions[e.code]) i.action = actions[e.code]
    }
    const aim = (e: MouseEvent) => {
      i.a = Math.atan2(
        e.clientX - innerWidth / 2,
        (e.clientY - innerHeight / 2) / 0.91,
      )
    }
    const up = () => (i.fire = false),
      blur = () => {
        keys.clear()
        Object.assign(i, controls())
        if (!room && !paused.current) toggle()
      }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('mousemove', aim)
    window.addEventListener('mouseup', up)
    window.addEventListener('blur', blur)
    if (room)
      room.receive = (v) => {
        if (v.exit) {
          exit()
          return
        }
        if (id && v.state) {
          fx.push(...v.state.fx)
          state = v.state
          state.fx = []
        } else if (!id && v.input) {
          const action = v.input.action || remote.action
          remote = { ...v.input, action }
        }
      }
    let floor = state.floor
    function loop(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!paused.current || room) {
        if (paused.current) Object.assign(i, controls())
        if (!id) {
          if (!view.frozen()) tick(state, [i, remote], dt)
          if (room) fx.push(...state.fx)
        } else state.fx.push(...fx.splice(0))
        if (
          room &&
          (now - sync > 35 || state.status === 'won' || state.status === 'lost')
        ) {
          sync = now
          if (id) {
            room.send({ input: { ...i } })
            i.action = ''
          } else room.send({ state: { ...state, fx: fx.splice(0) } })
        }
        if (state.floor !== floor) {
          floor = state.floor
          view.dispose()
          view = sceneView(canvas.current!, state)
        }
        view.render(state, id, dt)
        if (now - ui > 75) {
          ui = now
          set({ ...state })
        }
        if (state.status === 'lost' || state.status === 'won') {
          stop = true
          end(state)
        }
      }
      if (!stop) frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      view.dispose()
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('mousemove', aim)
      window.removeEventListener('mouseup', up)
      window.removeEventListener('blur', blur)
      if (room) room.receive = () => {}
    }
  }, [])
  const stick = (fire: boolean) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.buttons) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const r = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      z = e.clientY - r.top - r.height / 2
    if (fire) {
      i.a = Math.atan2(x, z)
      i.fire = true
    } else {
      i.x = x / 28
      i.z = z / 28
      i.run = Math.hypot(x, z) > 43
    }
  }
  return (
    <section className="game" onContextMenu={(e) => e.preventDefault()}>
      <canvas
        ref={canvas}
        onMouseDown={(e) => {
          if (e.button === 0) i.fire = true
          if (e.button === 2) i.action = 'throw'
        }}
      />
      <div className="hud">
        <div>
          {hud.mode === 'pvp' ? 'ДЕСМАТЧ' : chapters[hud.level]}
          <small>
            {hud.mode === 'pvp'
              ? `ФРАГИ ${p.frags}`
              : `ЭТАЖ ${hud.floor + 1} • ВРАГИ ${hud.actors.filter((v) => v.enemy && v.hp).length}`}
          </small>
        </div>
        <div>
          {names[p.gun]}{' '}
          {p.reload > 0
            ? '…'
            : ['bat', 'fist', 'katana'].includes(p.gun)
              ? ''
              : p.ammo}
          <small>
            {hud.score} PTS {hud.time - hud.last < 3 ? '×' + hud.combo : ''}
          </small>
        </div>
        <button onClick={toggle}>
          <Pause />
        </button>
      </div>
      {hud.status === 'clear' ? (
        <div className="notice">
          ЭТАЖ ЗАЧИЩЕН
          <small>
            К МАШИНЕ • ЮЖНЫЙ ВХОД {p.x > 2 ? '↙' : p.x < -2 ? '↘' : '↓'}
          </small>
        </div>
      ) : (
        !p.hp && (
          <div className="notice">
            {hud.mode === 'coop' ? 'НАБЛЮДЕНИЕ' : 'ВОЗРОЖДЕНИЕ'}
          </div>
        )
      )}
      {hud.status === 'fight' && !!p.hp && (
        <div className="context">
          {hud.actors.some(
            (v) => v.enemy && v.down && Math.hypot(p.x - v.x, p.z - v.z) < 2.5,
          )
            ? 'SPACE • ДОБИТЬ'
            : hud.actors.some(
                  (v) =>
                    !v.enemy &&
                    !v.hp &&
                    hud.mode === 'coop' &&
                    Math.hypot(p.x - v.x, p.z - v.z) < 2.4,
                )
              ? 'E • ОЖИВИТЬ'
              : hud.items
                  .filter(
                    (v) => v.y < 0.5 && Math.hypot(p.x - v.x, p.z - v.z) < 2.3,
                  )
                  .slice(0, 1)
                  .map((v) => 'E • ' + names[v.gun])}
        </div>
      )}
      <div className="tips">
        WASD движение • Shift бег • ЛКМ атака • ПКМ бросок • E взять / оживить •
        R зарядить • Space добить
      </div>
      <div className="touch">
        <div
          className="pad"
          onPointerDown={stick(false)}
          onPointerMove={stick(false)}
          onLostPointerCapture={() => {
            i.x = i.z = 0
            i.run = false
          }}
        >
          ✥
        </div>
        <div>
          {['use', 'reload', 'throw', 'finish'].map((a, j) => (
            <button key={a} onPointerDown={() => (i.action = a)}>
              {['E', 'R', '↗', '✦'][j]}
            </button>
          ))}
          <button
            onPointerDown={() => show(true)}
            onPointerUp={() => show(false)}
          >
            ≡
          </button>
        </div>
        <div
          className="pad"
          onPointerMove={stick(true)}
          onPointerDown={stick(true)}
          onLostPointerCapture={() => (i.fire = false)}
        >
          ◎
        </div>
      </div>
      {(tab || pause || error) && (
        <div className="overlay">
          <div className="panel">
            <h2>{error ? 'Нужен WebGL 2' : pause ? 'Меню' : 'Фраги'}</h2>
            {hud.actors
              .filter((v) => !v.enemy)
              .map((v, j) => (
                <p key={j}>
                  Игрок 0{j + 1} — {v.frags}
                </p>
              ))}
            {pause && (
              <button className="primary" onClick={toggle}>
                Продолжить
              </button>
            )}
            {(pause || error) && (
              <button
                className="row"
                onClick={() => {
                  room?.send({ exit: true })
                  exit()
                }}
              >
                В главное меню
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
