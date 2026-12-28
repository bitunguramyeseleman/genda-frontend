import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

const KEY = 'gendacom-welcomed'

function alreadySeen() {
  try {
    return sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

// Shown once per browser session; leaves when the visitor scrolls, swipes or clicks
function WelcomeScreen() {
  const [open, setOpen] = useState(() => !alreadySeen())
  const reduce = useReducedMotion()
  const { language } = useLanguage()
  const isEN = language === 'EN'

  useEffect(() => {
    if (!open) return

    const close = () => {
      try {
        sessionStorage.setItem(KEY, '1')
      } catch {
        // storage blocked: the welcome simply shows again next time
      }
      setOpen(false)
    }
    const events = ['wheel', 'touchmove', 'keydown', 'click']

    document.body.style.overflow = 'hidden'
    events.forEach((name) => window.addEventListener(name, close, { passive: true }))

    return () => {
      document.body.style.overflow = ''
      events.forEach((name) => window.removeEventListener(name, close))
    }
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          exit={reduce ? { opacity: 0 } : { y: '-100%' }}
          transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] flex touch-none flex-col items-center justify-center bg-[#071729] px-4 text-center text-white"
        >
          <h1
            aria-label="Welcome"
            className="flex text-6xl font-extrabold sm:text-8xl"
            style={{ perspective: 800 }}
          >
            {'Welcome'.split('').map((letter, index) => (
              <motion.span
                key={index}
                aria-hidden="true"
                initial={reduce ? false : { opacity: 0, y: 60, rotateX: -90 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ delay: index * 0.1, type: 'spring', stiffness: 160, damping: 12 }}
                className="inline-block [text-shadow:0_1px_0_#3b82f6,0_3px_0_#2563eb,0_5px_0_#1d4ed8,0_14px_30px_rgba(37,99,235,0.8)]"
              >
                {letter}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="mt-6 text-xl text-blue-200"
          >
            GendaCom
          </motion.p>

          <button type="button" className="absolute bottom-10 flex flex-col items-center gap-2 text-sm text-slate-300">
            {isEN ? 'Scroll to continue' : 'Manuka ukomeze'}
            <motion.span animate={reduce ? undefined : { y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}>
              <ChevronDown />
            </motion.span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default WelcomeScreen
