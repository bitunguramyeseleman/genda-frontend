import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { BusFront, Building2, Menu, X, LogOut, LoaderCircle } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { toast } from 'sonner'

import ThemeToggle from './ThemeToggle'
import LanguageSwitcher from './LanguageSwitcher'
import { useLanguage } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'

// Desktop: active page gets a blue underline on the header's bottom edge
const desktopLink = ({ isActive }) =>
  `relative flex h-full items-center whitespace-nowrap px-3 text-sm font-medium transition-colors ${focusRing} ${
    isActive
      ? 'text-blue-700 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-blue-600 dark:text-blue-400'
      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
  }`

const mobileLink = ({ isActive }) =>
  `block rounded-lg px-3 py-3 text-base font-medium ${focusRing} ${
    isActive
      ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
  }`

const secondaryButton = `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 ${focusRing}`

const primaryButton = `inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 ${focusRing}`

function Avatar({ name }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 font-bold text-white">
      {name.charAt(0).toUpperCase()}
    </span>
  )
}

function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const shouldReduceMotion = useReducedMotion()
  const { t, language } = useLanguage()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const isEN = language === 'EN'

  const userName =
    user?.full_name ||
    user?.fullName ||
    user?.name ||
    (isEN ? 'GendaCom User' : 'Umugenzi wa GendaCom')

  const logoutLabel = loggingOut
    ? isEN ? 'Signing out...' : 'Turimo gusohoka...'
    : isEN ? 'Sign out' : 'Sohoka'

  // Main links for travellers; agency sign-up is kept apart
  const navigation = [
    { name: t('nav.home'), path: '/' },
    { name: t('nav.agencies'), path: '/ibigo' },
    { name: t('nav.trips'), path: '/ingendo' },
  ]
  const agencyLink = { name: t('nav.agencyRegister'), path: '/iyandikishe/ikigo' }

  const closeMobileMenu = () => setMobileMenuOpen(false)

  // Close the mobile menu with the Escape key
  useEffect(() => {
    if (!mobileMenuOpen) return

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileMenuOpen(false)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileMenuOpen])

  async function handleLogout() {
    if (loggingOut) return

    try {
      setLoggingOut(true)
      closeMobileMenu()
      await logout()

      toast.success(
        isEN
          ? 'You have signed out successfully.'
          : 'Wasohotse muri GendaCom neza.'
      )
      navigate('/injira', { replace: true })
    } catch (error) {
      console.error('Navbar logout error:', error)
      toast.error(
        isEN
          ? 'Unable to sign out. Please try again.'
          : 'Ntibyashobotse gusohoka. Ongera ugerageze.'
      )
    } finally {
      setLoggingOut(false)
    }
  }

  const logoutIcon = loggingOut ? (
    <LoaderCircle size={18} className="animate-spin" />
  ) : (
    <LogOut size={18} />
  )

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800 dark:bg-[#0B1220]/95">
      <div className="mx-auto flex h-18 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        {/* 1. BRAND */}
        <Link
          to="/"
          onClick={closeMobileMenu}
          className={`flex shrink-0 items-center gap-2.5 rounded-lg ${focusRing}`}
        >
          <span className="rounded-lg bg-blue-600 p-2 text-white">
            <BusFront size={22} />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Genda<span className="text-blue-600">Com</span>
          </span>
        </Link>

        {/* 2. MAIN LINKS, next to the brand */}
        <nav aria-label={t('nav.main')} className="hidden h-full items-center xl:flex">
          {navigation.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.path === '/'} className={desktopLink}>
              {item.name}
            </NavLink>
          ))}
        </nav>

        {/* 3. ACTIONS, pushed to the right */}
        <div className="ml-auto hidden items-center gap-2 xl:flex">
          <Link to={agencyLink.path} className={secondaryButton}>
            <Building2 size={17} />
            {agencyLink.name}
          </Link>

          <div className="mx-1 flex items-center gap-2 border-x border-slate-200 px-3 dark:border-slate-700">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>

          {user ? (
            <>
              <Avatar name={userName} />

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                aria-label={logoutLabel}
                title={logoutLabel}
                className={`rounded-lg p-2.5 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-500/10 dark:hover:text-red-400 ${focusRing}`}
              >
                {logoutIcon}
              </button>
            </>
          ) : (
            <>
              <Link to="/injira" className={secondaryButton}>{t('nav.login')}</Link>
              <Link to="/iyandikishe" className={primaryButton}>{t('nav.register')}</Link>
            </>
          )}
        </div>

        {/* MOBILE AND TABLET CONTROLS */}
        <div className="ml-auto flex items-center gap-2 xl:hidden">
          <LanguageSwitcher compact />
          <ThemeToggle compact />

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            className={`rounded-lg border border-slate-200 p-2.5 text-slate-700 dark:border-slate-700 dark:text-white ${focusRing}`}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* MOBILE MENU */}
      <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
            className="overflow-hidden border-t border-slate-200 dark:border-slate-800 xl:hidden"
          >
            <div className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto px-4 py-4 sm:px-6">
              <nav aria-label={t('nav.main')} className="space-y-1">
                {[...navigation, agencyLink].map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={closeMobileMenu}
                    className={mobileLink}
                  >
                    {item.name}
                  </NavLink>
                ))}
              </nav>

              <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                {user ? (
                  <div className="flex items-center justify-between gap-3">
                    <Avatar name={userName} />
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className={`${secondaryButton} disabled:opacity-50`}
                    >
                      {logoutIcon}
                      {logoutLabel}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Link
                      to="/injira"
                      onClick={closeMobileMenu}
                      className={`${secondaryButton} border border-slate-200 dark:border-slate-700`}
                    >
                      {t('nav.login')}
                    </Link>
                    <Link to="/iyandikishe" onClick={closeMobileMenu} className={primaryButton}>
                      {t('nav.register')}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

export default Navbar