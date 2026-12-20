import { useEffect, useRef, useState } from 'react'
import { Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { beat } from './assets'
const glyphs = {
  N: 'M0 16V0H5V2H7V5H9V8H10V0H15V16H10V14H8V11H6V8H5V16Z',
  E: 'M0 0H15V4H5V6H14V10H5V12H15V16H0Z',
  O: 'M0 2H2V0H13V2H15V14H13V16H2V14H0ZM5 4V12H10V4Z',
  V: 'M0 0H5V9H6V11H9V9H10V0H15V10H13V13H11V16H4V13H2V10H0Z',
  I: 'M0 0H13V4H9V12H13V16H0V12H4V4H0Z',
  C: 'M0 2H2V0H13V2H15V6H10V4H5V12H10V10H15V14H13V16H2V14H0Z',
}
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 81 40" aria-label="Neon Vice" role="img">
      <defs>
        <linearGradient id="chrome" x2="0" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".52" stopColor="#fffafe" />
          <stop offset=".53" stopColor="#c1bbff" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id="rose" x2="0" y2="1">
          <stop stopColor="#ff6eaf" />
          <stop offset=".32" stopColor="#ff2688" />
          <stop offset="1" stopColor="#ff005a" />
        </linearGradient>
        {['NEON', 'VICE'].map((word, j) => (
          <g key={word} id={word}>
            {[...word].map((l, i) => (
              <path
                key={i}
                transform={`translate(${i * 16.6 - (j && i > 1 ? 2 : 0)} 0)`}
                d={glyphs[l as keyof typeof glyphs]}
                fillRule="evenodd"
              />
            ))}
          </g>
        ))}
      </defs>
      <g transform="translate(10 1) skewX(-12)">
        {['NEON', 'VICE'].map((w, j) => (
          <g key={w} transform={j ? 'translate(0 17.8) scale(1.035 1.07)' : ''}>
            <use
              href={'#' + w}
              y="2.2"
              x="-.6"
              stroke="#100927"
              strokeWidth="1.5"
              fill="#170d32"
            />
            <use href={'#' + w} y="1.7" fill={j ? '#920441' : '#6850af'} />
            <use href={'#' + w} y=".69" fill={j ? '#d7085c' : '#bf92f7'} />
            <use href={'#' + w} fill={j ? 'url(#rose)' : 'url(#chrome)'} />
          </g>
        ))}
      </g>
      {[
        [27, 1],
        [68, 19],
        [5, 34],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={`translate(${x} ${y})`}
          fill="white"
          d="M0 -3 L.48 -.48 2.5 0 .48 .48 0 3 -.48 .48 -2.5 0 -.48 -.48Z"
        />
      ))}
    </svg>
  )
}
export function Backdrop() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let frame = 0,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0
    const move = (e: MouseEvent) => {
      tx = e.clientX / innerWidth - 0.5
      ty = e.clientY / innerHeight - 0.5
    }
    window.addEventListener('mousemove', move)
    const animate = () => {
      x += (tx - x) * 0.045
      y += (ty - y) * 0.045
      ref.current?.style.setProperty('--x', x * 14 + 'px')
      ref.current?.style.setProperty('--y', y * 9 + 'px')
      ref.current?.style.setProperty('--beat', String(0.2 + beat() * 0.67))
      frame = requestAnimationFrame(animate)
    }
    animate()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('mousemove', move)
    }
  }, [])
  return (
    <div className="art" ref={ref}>
      <div className="world">
        <div className="auto">
          <i />
          <b />
        </div>
      </div>
      {Array.from({ length: 32 }, (_, i) => (
        <span
          key={i}
          style={{
            top: ((i * 117) % 95) + '%',
            left: ((i * 179) % 99) + '%',
            animationDelay: -i * 0.58 + 's',
          }}
        />
      ))}
    </div>
  )
}
export function Deck({
  muted,
  mute,
  playing,
  toggle,
}: {
  muted: boolean
  mute: () => void
  playing: boolean
  toggle: () => void
}) {
  const [sec, set] = useState(0),
    [full, expand] = useState(false)
  useEffect(() => {
    const a = setInterval(() => set((n) => n + 1), 1000)
    return () => clearInterval(a)
  }, [])
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
      expand(!!document.fullscreenElement)
    } catch {
      expand(!full)
      document.body.classList.toggle('wide')
    }
  }
  return (
    <>
      <div className="rec">
        <i /> REC{' '}
        <time>
          {[sec / 3600, sec / 60, sec]
            .map((t) => String(Math.floor(t) % 60).padStart(2, '0'))
            .join(':')}
        </time>
      </div>
      <div className="tools">
        <button title="Звук" onClick={mute}>
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        <button title="Во весь экран" onClick={fullscreen}>
          {full ? <Minimize /> : <Maximize />}
        </button>
      </div>
      <button
        className={'track ' + (!playing || muted ? 'quiet' : '')}
        onClick={toggle}
        aria-label="Воспроизведение музыки"
      >
        <span>
          {[10, 17, 24, 14, 21, 11, 17].map((h, i) => (
            <i key={i} style={{ height: h, animationDelay: -i * 0.21 + 's' }} />
          ))}
        </span>
        SYNTHWAVE{' '}
        {playing ? (
          <Pause size={15} fill="currentColor" />
        ) : (
          <Play size={15} fill="currentColor" />
        )}
      </button>
      <div className="hint">
        <kbd>↑</kbd>
        <kbd>↓</kbd> Выбор <kbd>Enter</kbd> Принять
      </div>
    </>
  )
}
