import { useEffect, useState } from 'react'
import { Outlet, Link, NavLink, useNavigate, useLocation } from 'react-router'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring } from 'motion/react'
import {
  LayoutDashboard, BusFront, Route, CreditCard, Smartphone, Menu, X, ChevronRight,
  Globe, LogOut, ShieldCheck, CalendarClock, LockKeyhole, ArrowUp,
} from 'lucide-react'
import { toast } from 'sonner'
import { useLanguage } from '../context/LanguageContext'
import use3DEffects from '../hooks/use3DEffects'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from '../components/ThemeToggle'
import LanguageSwitcher from '../components/LanguageSwitcher'

// Blocks deeper in a page lift in as you scroll (in browsers that support it)
const STYLES = `
@keyframes ag-reveal { from { opacity: 0; transform: perspective(900px) rotateX(10deg) translateY(36px) } }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .ag-content > * > * { animation: ag-reveal linear backwards; animation-timeline: view(); animation-range: entry 0% entry 45%; }
  }
}
`

const footLink = 'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition hover:translate-x-1'

// Card that tilts toward the mouse
function Tilt({ children, className }) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotateX = useSpring(x, { stiffness: 200, damping: 18 })
  const rotateY = useSpring(y, { stiffness: 200, damping: 18 })

  function move(event) {
    if (reduce || event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    x.set(((event.clientY - box.top) / box.height - 0.5) * -14)
    y.set(((event.clientX - box.left) / box.width - 0.5) * 14)
  }

  return (
    <motion.div onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0) }} style={{ rotateX, rotateY, transformPerspective: 700 }} className={className}>
      {children}
    </motion.div>
  )
}

function AgencyAdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const effectsRef = use3DEffects()
  const reduce = useReducedMotion()
  const location = useLocation()
  const navigate = useNavigate()
  const { language } = useLanguage()
  const { user, logout } = useAuth()
  const { scrollY, scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })

  const isEN = language === 'EN'
  const t = (en, rw) => (isEN ? en : rw)
  const agencyAdmin = t('Agency Admin', 'Admin w’Ikigo')
  const adminName = user?.full_name || user?.fullName || agencyAdmin
  const initial = adminName.trim().charAt(0).toUpperCase() || 'A'
  const closeSidebar = () => setSidebarOpen(false)

  useEffect(() => scrollY.on('change', (value) => setShowTop(value > 400)), [scrollY])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [location.pathname])

  const base = '/agency/center'
  const groups = [
    { title: t('Overview', 'Incamake'), items: [{ label: 'Dashboard', icon: LayoutDashboard, path: base, end: true }] },
    { title: t('Management', 'Imicungire'), items: [
      { label: t('Buses & Seats', 'Imodoka n’imyanya'), icon: BusFront, path: `${base}/buses` },
      { label: t('Routes & Stations', 'Inzira n’amagaraje'), icon: Route, path: `${base}/routes` },
      { label: t('Trips & Schedules', 'Ingendo n’amasaha'), icon: CalendarClock, path: `${base}/trips` },
    ] },
    { title: t('Operations', 'Ibikorwa'), items: [
      { label: t('Payment Methods', 'Uburyo bwo kwishyura'), icon: Smartphone, path: `${base}/payment-methods` },
      { label: t('Payment Verification', 'Kwemeza ubwishyu'), icon: CreditCard, path: `${base}/payments` },
    ] },
  ]

  async function handleLogout() {
    if (loggingOut) return
    try {
      setLoggingOut(true)
      await logout()
      closeSidebar()
      toast.success(t('You have signed out successfully.', 'Wasohotse muri system neza.'))
      navigate('/injira', { replace: true })
    } catch (error) {
      console.error('Agency Admin logout error:', error)
      toast.error(t('Unable to sign out.', 'Ntibyashobotse gusohoka muri system.'))
    } finally {
      setLoggingOut(false)
    }
  }

  let order = 0

  return (
    <div className="relative isolate min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090F1B] dark:text-white">
      <style>{STYLES}</style>

      {/* Scroll progress bar */}
      <motion.div aria-hidden="true" style={{ scaleX: progress }} className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-blue-600 shadow-[0_0_12px_rgba(37,99,235,0.8)]" />

      {/* Floating background glows */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <motion.div animate={reduce ? undefined : { y: [0, 60, 0], x: [0, 30, 0] }} transition={{ duration: 12, repeat: Infinity }} className="absolute right-0 top-20 h-96 w-96 rounded-full bg-blue-500/15 blur-3xl" />
        <motion.div animate={reduce ? undefined : { y: [0, -50, 0] }} transition={{ duration: 10, repeat: Infinity }} className="absolute bottom-0 left-72 h-80 w-80 rounded-full bg-indigo-500/15 blur-3xl" />
      </div>

      {sidebarOpen && <button type="button" aria-label={t('Close sidebar', 'Funga menu')} onClick={closeSidebar} className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden" />}

      {/* SIDEBAR */}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-slate-200 bg-white shadow-[12px_0_40px_-20px_rgba(37,99,235,0.35)] transition-transform duration-300 dark:border-slate-800 dark:bg-[#0D1626] lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[82px] shrink-0 items-center justify-between border-b border-slate-200 px-6 dark:border-slate-800">
          <Link to={base} onClick={closeSidebar} className="group flex items-center gap-3">
            <div className="rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 p-2.5 text-white shadow-lg shadow-blue-600/40 transition duration-500 group-hover:[transform:perspective(300px)_rotateY(360deg)]">
              <BusFront size={25} />
            </div>
            <div>
              <h1 className="text-xl font-extrabold">Genda<span className="text-blue-600">Com</span></h1>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Agency Center</p>
            </div>
          </Link>
          <button type="button" onClick={closeSidebar} aria-label={t('Close sidebar', 'Funga menu')} className="rounded-lg p-2 text-slate-500 lg:hidden"><X size={20} /></button>
        </div>

        <Tilt className="mx-4 mt-5 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-3 text-white shadow-xl shadow-blue-600/30">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/15 p-2"><ShieldCheck size={22} /></div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{adminName}</p>
              <p className="text-xs text-blue-100">{agencyAdmin}</p>
            </div>
          </div>
          <p className="mt-3 flex items-center gap-2 border-t border-white/20 pt-3 text-[11px]"><LockKeyhole size={13} />{t('Protected agency account', 'Konti y’ikigo irinzwe')}</p>
        </Tilt>

        <nav aria-label={t('Navigation', 'Aho ujya')} className="mt-5 flex-1 space-y-6 overflow-y-auto px-4 pb-6">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">{group.title}</p>
              {group.items.map(({ label, icon: Icon, path, end }) => (
                <motion.div key={path} initial={reduce ? false : { opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: order++ * 0.06 }} whileHover={reduce ? undefined : { x: 5 }} whileTap={reduce ? undefined : { scale: 0.97 }}>
                  <NavLink to={path} end={Boolean(end)} onClick={closeSidebar} className={({ isActive }) => `group relative mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${isActive ? 'text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                    {({ isActive }) => (
                      <>
                        {isActive && <motion.span layoutId="agency-active" className="absolute inset-0 rounded-xl bg-blue-600 shadow-lg shadow-blue-600/40" />}
                        <Icon size={19} className="relative transition-transform group-hover:scale-125 group-hover:-rotate-6" />
                        <span className="relative">{label}</span>
                        <ChevronRight size={16} className="relative ml-auto transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </NavLink>
                </motion.div>
              ))}
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <Link to="/" onClick={closeSidebar} className={`${footLink} text-slate-600 dark:text-slate-300`}>
            <Globe size={19} />{t('Visit website', 'Sura urubuga')}<ChevronRight size={16} className="ml-auto" />
          </Link>
          <button type="button" disabled={loggingOut} onClick={handleLogout} className={`${footLink} text-red-500 hover:bg-red-50 disabled:opacity-50 dark:hover:bg-red-500/10`}>
            {loggingOut ? <span className="h-[19px] w-[19px] animate-spin rounded-full border-2 border-red-500 border-t-transparent" /> : <LogOut size={19} />}
            {loggingOut ? '...' : t('Sign out', 'Sohoka')}
          </button>
          <div className="mt-3 flex justify-between px-3 text-xs">
            <span className="flex items-center gap-2 text-emerald-600"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />{t('System online', 'Sisitemu iri gukora')}</span>
            <span className="text-slate-400">GendaCom</span>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <div className="min-h-screen lg:pl-[280px]">
        <header className="sticky top-0 z-30 flex h-[82px] items-center justify-between border-b border-slate-200 bg-white/85 px-4 shadow-lg shadow-slate-900/5 backdrop-blur-xl dark:border-slate-800 dark:bg-[#0D1626]/85 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} aria-label={t('Open sidebar', 'Fungura menu')} className="rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 lg:hidden"><Menu size={21} /></button>
            <h2 className="truncate text-lg font-extrabold">Agency Center</h2>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <div className="hidden items-center gap-3 border-l border-slate-200 pl-4 dark:border-slate-700 sm:flex">
              <div className="text-right">
                <p className="max-w-[150px] truncate text-sm font-bold">{adminName}</p>
                <p className="text-xs text-slate-400">{agencyAdmin}</p>
              </div>
              <motion.div whileHover={reduce ? undefined : { rotateY: 180 }} className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 font-bold text-white shadow-lg shadow-blue-600/40">{initial}</motion.div>
            </div>
          </div>
        </header>

        <main ref={effectsRef} className="min-h-[calc(100vh-82px)] p-4 sm:p-6 lg:p-8">
          <motion.div
            key={location.pathname}
            className="ag-content"
            initial={reduce ? false : { opacity: 0, transform: 'perspective(1200px) rotateX(8deg) translateY(36px)' }}
            animate={{ opacity: 1, transform: 'perspective(1200px) rotateX(0deg) translateY(0px)', transitionEnd: { transform: 'none' } }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      <AnimatePresence>
        {showTop && (
          <motion.button type="button" aria-label={t('Back to top', 'Subira hejuru')} onClick={() => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }} className="fixed bottom-5 right-5 z-30 rounded-full bg-blue-600 p-3 text-white shadow-xl shadow-blue-600/40">
            <ArrowUp size={20} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

export default AgencyAdminLayout