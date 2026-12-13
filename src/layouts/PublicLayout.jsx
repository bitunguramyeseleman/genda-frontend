import { Suspense, useEffect } from 'react'

import {
  Outlet,
  useLocation,
} from 'react-router'

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'motion/react'

import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import PageLoader from '../components/PageLoader'

function PublicLayout() {
  const location = useLocation()
  const shouldReduceMotion = useReducedMotion()

  // Gusubiza page hejuru igihe user ahinduye route
  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
    })
  }, [
    location.pathname,
    location.search,
    shouldReduceMotion,
  ])

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-[#0B1220] dark:text-white">

      {/* Navigation */}
      <Navbar />

      {/* Page content */}
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        <motion.main
          key={`${location.pathname}${location.search}`}
          className="flex-1"

          initial={
            shouldReduceMotion
              ? { opacity: 1 }
              : { opacity: 0, y: 12 }
          }

          animate={{
            opacity: 1,
            y: 0,
          }}

          exit={
            shouldReduceMotion
              ? { opacity: 1 }
              : { opacity: 0, y: -8 }
          }

          transition={{
            duration: shouldReduceMotion ? 0 : 0.25,
            ease: 'easeOut',
          }}
        >
          <Suspense
            fallback={<PageLoader />}
          >
            <Outlet />
          </Suspense>
        </motion.main>
      </AnimatePresence>

      {/* Footer */}
      <Footer />

    </div>
  )
}

export default PublicLayout