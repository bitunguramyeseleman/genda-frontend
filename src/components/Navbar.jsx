
import { useState } from 'react'

import { Link, NavLink } from 'react-router'

import {
  BusFront,
  Menu,
  X,
  UserRound,
} from 'lucide-react'

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'motion/react'

import ThemeToggle from './ThemeToggle'

// Amayira ya GendaCom
const navigation = [
  { name: 'Ahabanza', path: '/' },
  { name: 'Ibigo by’imodoka', path: '/ibigo' },
  { name: 'Ingendo', path: '/ingendo' },
]

function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const shouldReduceMotion = useReducedMotion()

  // Guhindura isura ya links bitewe na page iriho
  const navClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
        : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400'
    }`

  // Gufunga menu ya telefone
  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-[#0B1220]/95">

      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* LOGO */}
        <Link
          to="/"
          onClick={closeMobileMenu}
          className="group flex items-center gap-3"
        >

          <div className="rounded-xl bg-blue-600 p-2.5 text-white shadow-lg shadow-blue-600/20 transition-all duration-300 group-hover:scale-105 group-hover:shadow-blue-600/40">
            <BusFront size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Genda<span className="text-blue-600">Com</span>
            </h1>

            <p className="hidden text-[10px] font-medium tracking-wider text-slate-500 sm:block">
              TUGENDANE BYOROSHYE
            </p>
          </div>

        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav
          aria-label="Amayira y'ingenzi"
          className="hidden items-center gap-2 md:flex"
        >

          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={navClass}
            >
              {item.name}
            </NavLink>
          ))}

        </nav>

        {/* DESKTOP ACTIONS */}
        <div className="hidden items-center gap-3 md:flex">

          <ThemeToggle />

          <Link
            to="/injira"
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Injira
          </Link>

          <Link
            to="/iyandikishe"
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-blue-600/30"
          >
            Fungura konti
          </Link>

        </div>

        {/* MOBILE ACTIONS */}
        <div className="flex items-center gap-2 md:hidden">

          <ThemeToggle />

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={
              mobileMenuOpen ? 'Funga menu' : 'Fungura menu'
            }
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            className="rounded-xl border border-slate-200 p-2.5 text-slate-700 transition-all duration-200 hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:text-white dark:hover:border-blue-500"
          >

            <AnimatePresence mode="wait" initial={false}>

              {mobileMenuOpen ? (
                <motion.span
                  key="close-icon"
                  initial={shouldReduceMotion ? false : { opacity: 0, rotate: -45 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  exit={{ opacity: 0, rotate: 45 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.15,
                  }}
                  className="flex"
                >
                  <X size={22} />
                </motion.span>
              ) : (
                <motion.span
                  key="menu-icon"
                  initial={shouldReduceMotion ? false : { opacity: 0, rotate: 45 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  exit={{ opacity: 0, rotate: -45 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.15,
                  }}
                  className="flex"
                >
                  <Menu size={22} />
                </motion.span>
              )}

            </AnimatePresence>

          </button>

        </div>

      </div>

      {/* ANIMATED MOBILE NAVIGATION */}
      <AnimatePresence initial={false}>

        {mobileMenuOpen && (
          <motion.div
            key="mobile-navigation"
            id="mobile-navigation"

            initial={
              shouldReduceMotion
                ? false
                : {
                    opacity: 0,
                    height: 0,
                    y: -8,
                  }
            }

            animate={{
              opacity: 1,
              height: 'auto',
              y: 0,
            }}

            exit={{
              opacity: 0,
              height: 0,
              y: shouldReduceMotion ? 0 : -8,
            }}

            transition={{
              duration: shouldReduceMotion ? 0 : 0.25,
              ease: 'easeInOut',
            }}

            className="overflow-hidden border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1220] md:hidden"
          >

            <div className="px-4 py-5 sm:px-6">

              {/* MOBILE LINKS */}
              <nav className="flex flex-col gap-2">

                {navigation.map((item, index) => (
                  <motion.div
                    key={item.path}

                    initial={
                      shouldReduceMotion
                        ? false
                        : {
                            opacity: 0,
                            x: -12,
                          }
                    }

                    animate={{
                      opacity: 1,
                      x: 0,
                    }}

                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.2,
                      delay: shouldReduceMotion ? 0 : index * 0.04,
                    }}
                  >

                    <NavLink
                      to={item.path}
                      end={item.path === '/'}
                      onClick={closeMobileMenu}
                      className={navClass}
                    >
                      {item.name}
                    </NavLink>

                  </motion.div>
                ))}

              </nav>

              {/* MOBILE AUTH BUTTONS */}
              <div className="mt-5 grid grid-cols-2 gap-3">

                <Link
                  to="/injira"
                  onClick={closeMobileMenu}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition-all duration-200 hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
                >
                  <UserRound size={17} />
                  Injira
                </Link>

                <Link
                  to="/iyandikishe"
                  onClick={closeMobileMenu}
                  className="rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white transition-all duration-200 hover:bg-blue-700"
                >
                  Fungura konti
                </Link>

              </div>

            </div>

          </motion.div>
        )}

      </AnimatePresence>

    </header>
  )
}

export default Navbar
