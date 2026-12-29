import { useRef, useState } from 'react'
import { ArrowRight, Check, LoaderCircle } from 'lucide-react'

export const CONFETTI = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2
  const distance = 90 + (i % 4) * 28
  return {
    '--x': `${Math.cos(angle) * distance}px`,
    '--y': `${Math.sin(angle) * distance}px`,
    '--r': `${i * 47}deg`,
    backgroundColor: ['#2563eb', '#4f46e5', '#60a5fa', '#a5b4fc'][i % 4],
    animationDelay: `${(i % 5) * 40}ms`,
  }
})

export const SPARKS = Array.from({ length: 24 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  top: `${(i * 53) % 100}%`,
  animationDelay: `${(i % 8) * 0.25}s`,
}))

export function deviceName() {
  const ua = navigator.userAgent
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS'
    : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Device'
  const browser = /Edg/.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox'
    : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Browser'
  return `${os} · ${browser}`
}

export const STYLES = `
@keyframes gc-rise { from { transform: translateY(14px); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes gc-beam-x { from { transform: scaleX(0) } to { transform: scaleX(1) } }
@keyframes gc-beam-y { from { transform: scaleY(0) } to { transform: scaleY(1) } }
@keyframes gc-spark { 0%,100% { opacity: 0; transform: scale(.4) } 50% { opacity: .9; transform: translateY(-14px) scale(1) } }
@keyframes gc-breathe { 50% { opacity: .45; transform: scale(1.15) } }
.gc-rise { animation: gc-rise .5s ease-out both }
.gc-beam-x { animation: gc-beam-x .7s ease-out both }
.gc-beam-y { animation: gc-beam-y .7s ease-out both }
.gc-spark { animation: gc-spark 2s ease-in-out infinite both }
.gc-breathe { animation: gc-breathe 4s ease-in-out infinite }
@keyframes gc-pop { from { transform: scale(.3); opacity: 0 } 70% { transform: scale(1.12) } to { transform: scale(1); opacity: 1 } }
@keyframes gc-burst { from { transform: translate(0,0) rotate(0); opacity: 1 } to { transform: translate(var(--x),var(--y)) rotate(var(--r)); opacity: 0 } }
@keyframes gc-glow { 0%,100% { box-shadow: 0 0 0 2px #2563eb, 0 0 24px #2563eb55 } 50% { box-shadow: 0 0 0 2px #4f46e5, 0 0 48px #4f46e588 } }
@keyframes gc-shake { 25% { transform: translateX(-6px) } 75% { transform: translateX(6px) } }
.gc-pop { animation: gc-pop .5s ease-out both }
.gc-glow { animation: gc-glow 2s ease-in-out infinite }
.gc-shake { animation: gc-shake .3s ease-in-out 2 }
.gc-confetti { animation: gc-burst 1.4s cubic-bezier(.15,.7,.3,1) both }
@media (prefers-reduced-motion: reduce) {
  .gc-pop, .gc-glow, .gc-shake, .gc-rise, .gc-beam-x, .gc-beam-y, .gc-breathe { animation: none }
  .gc-confetti, .gc-spark { display: none }
}
`

export const inputClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pl-12 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-[#101E32] dark:focus:bg-[#101E32]'

export function ValidMark({ show, className }) {
  if (!show) return null
  return (
    <span aria-hidden="true" className={`gc-pop pointer-events-none absolute top-[calc(50%-10px)] flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white ${className}`}>
      <Check size={13} strokeWidth={3} />
    </span>
  )
}

export function DodgeButton({ ready, busy, label, busyLabel, hint, t }) {
  const [offset, setOffset] = useState(0)
  const ref = useRef(null)
  const x = ready ? 0 : offset

  // Only a mouse is chased; touch, keyboard and reduced-motion users are not.
  function dodge(event) {
    if (ready || busy || event.pointerType !== 'mouse') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const dock = event.currentTarget.getBoundingClientRect()
    const width = ref.current.offsetWidth
    const max = (dock.width - width) / 2 - 10
    const dx = event.clientX - (dock.left + dock.width / 2 + x)
    if (Math.abs(dx) > width / 2 + 24) return
    const next = dx > 0 ? -max : max
    setOffset(next === x ? -next : next)
  }

  return (
    <div>
      <div onPointerMove={dodge} className="relative flex h-24 items-center justify-center rounded-full bg-blue-500/5">
        <span aria-hidden="true" className={`absolute h-12 w-44 rounded-full border-2 border-dashed border-blue-500/40 ${x ? '' : 'opacity-0'}`} />
        <span aria-hidden="true" style={{ width: Math.abs(x), left: x < 0 ? `calc(50% - ${Math.abs(x)}px)` : '50%' }} className="absolute top-1/2 h-0.5 bg-blue-500/60 transition-all duration-300" />
        <button
          ref={ref}
          type="submit"
          disabled={busy}
          onFocus={() => setOffset(0)}
          style={{ transform: `translate(${x}px, ${x ? (x > 0 ? -8 : 8) : 0}px) rotate(${x ? (x > 0 ? 6 : -6) : 0}deg)` }}
          className={`relative flex h-12 w-44 items-center justify-center gap-2 rounded-full text-sm font-bold text-white transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/40 ${ready ? 'bg-blue-600 shadow-lg shadow-blue-600/50 hover:bg-blue-700' : 'bg-slate-400 dark:bg-slate-600'}`}
        >
          {busy ? <LoaderCircle size={20} className="animate-spin" aria-label={busyLabel} /> : <>{label} <ArrowRight size={18} /></>}
        </button>
      </div>
      <p aria-live="polite" className={`mt-3 text-center text-xs ${ready ? 'font-semibold text-blue-600' : 'text-slate-500 dark:text-slate-400'}`}>
        {busy ? busyLabel : ready ? t('Ready. Click to continue.', 'Byiteguye. Kanda ukomeze.') : hint}
      </p>
    </div>
  )
}