import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { ArrowUp } from 'lucide-react'

import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import PageLoader from '../components/PageLoader'
import WelcomeScreen from '../components/WelcomeScreen'
import use3DEffects from '../hooks/use3DEffects'

// Sections lift in as you scroll (in browsers that support it)
const STYLES = `
@keyframes gc-reveal { from { opacity: 0; transform: perspective(900px) rotateX(10deg) translateY(36px) } }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    main > * > * { animation: gc-reveal linear backwards; animation-timeline: view(); animation-range: entry 0% entry 45%; }
  }
}
`

// Glow that follows the mouse or finger, plus a ripple on each click or tap
function PointerEffects() {
  const x = useMotionValue(-500)
  const y = useMotionValue(-500)
  const smoothX = useSpring(x, { stiffness: 150, damping: 20 })
  const smoothY = useSpring(y, { stiffness: 150, damping: 20 })
  const [ripples, setRipples] = useState([])

  useEffect(() => {
    const move = (point) => {
      x.set(point.clientX - 150)
      y.set(point.clientY - 150)
    }
    const onPointer = (event) => move(event)
    const onTouch = (event) => move(event.touches[0])
    const onDown = (event) => {
      move(event)
      const ripple = { id: event.timeStamp, x: event.clientX, y: event.clientY }
      setRipples((list) => [...list.slice(-4), ripple])
    }

    const options = { passive: true }
    window.addEventListener('pointermove', onPointer, options)
    window.addEventListener('touchmove', onTouch, options)
    window.addEventListener('pointerdown', onDown, options)

    return () => {
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('touchmove', onTouch)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [x, y])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      <motion.div
        style={{ x: smoothX, y: smoothY }}
        className="h-[300px] w-[300px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.16),transparent_70%)]"
      />

      {ripples.map((ripple) => (
        <motion.span
          key={ripple.id}
          style={{ left: ripple.x - 20, top: ripple.y - 20 }}
          initial={{ scale: 0, opacity: 0.6 }}
          animate={{ scale: 2, opacity: 0 }}
          transition={{ duration: 0.6 }}
          onAnimationComplete={() =>
            setRipples((list) => list.filter((item) => item.id !== ripple.id))
          }
          className="absolute h-10 w-10 rounded-full border-2 border-blue-500"
        />
      ))}
    </div>
  )
}

function PublicLayout() {
  const location = useLocation()
  const effectsRef = use3DEffects()
  const shouldReduceMotion = useReducedMotion()
  const [showTopButton, setShowTopButton] = useState(false)

  const { scrollY, scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })

  // Background shapes move at different speeds while scrolling
  const slowY = useTransform(scrollY, [0, 2000], [0, 300])
  const fastY = useTransform(scrollY, [0, 2000], [0, -400])

  useMotionValueEvent(scrollY, 'change', (value) => {
    setShowTopButton(value > 400)
  })

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' })
  }

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
    })
  }, [location.pathname, location.search, shouldReduceMotion])

  return (
    <div className="relative isolate flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-[#0B1220] dark:text-white">
      <style>{STYLES}</style>
      <WelcomeScreen />

      {/* Floating background shapes */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <motion.div
          style={{ y: shouldReduceMotion ? 0 : slowY }}
          className="absolute -left-32 top-24 h-96 w-96 rounded-full bg-blue-500/15 blur-3xl"
        />
        <motion.div
          style={{ y: shouldReduceMotion ? 0 : fastY }}
          className="absolute -right-32 top-[35rem] h-96 w-96 rounded-full bg-cyan-400/15 blur-3xl"
        />
      </div>

      {/* Scroll progress bar */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: progress }}
        className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-blue-600 shadow-[0_0_12px_rgba(37,99,235,0.8)]"
      />

      {!shouldReduceMotion && <PointerEffects />}

      <Navbar />

      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={`${location.pathname}${location.search}`}
          ref={effectsRef}
          className="flex-1"
          initial={shouldReduceMotion ? false : { opacity: 0, transform: 'perspective(1200px) rotateX(6deg) translateY(30px)' }}
          animate={{ opacity: 1, transform: 'perspective(1200px) rotateX(0deg) translateY(0px)', transitionEnd: { transform: 'none' } }}
          exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'perspective(1200px) rotateX(-4deg) translateY(-16px)' }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.35, ease: 'easeOut' }}
        >
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </motion.main>
      </AnimatePresence>

      <Footer />

      {/* Back to top */}
      <AnimatePresence>
        {showTopButton && (
          <motion.button
            type="button"
            aria-label="Back to top"
            onClick={scrollToTop}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            whileHover={shouldReduceMotion ? undefined : { y: -4 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
            className="fixed bottom-5 right-5 z-50 rounded-full bg-blue-600 p-3 text-white shadow-xl shadow-blue-600/40"
          >
            <ArrowUp size={20} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

export default PublicLayout