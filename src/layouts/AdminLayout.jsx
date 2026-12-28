
import { useState } from 'react'

import {
  Outlet,
  Link,
  NavLink,
  useNavigate,
} from 'react-router'

import {
  LayoutDashboard,
  Building2,
  Users,
  UserCog,
  MapPin,
  Route,
  BusFront,
  CalendarClock,
  Ticket,
  CreditCard,
  BarChart3,
  MessageSquare,
  Settings,
  ShieldCheck,
  Menu,
  X,
  ChevronRight,
  Globe,
  LogOut,
  LoaderCircle,
} from 'lucide-react'

import { toast } from 'sonner'

import { useLanguage } from '../context/LanguageContext'
import use3DEffects from '../hooks/use3DEffects'
import { useAuth } from '../context/AuthContext'

import ThemeToggle from '../components/ThemeToggle'
import LanguageSwitcher from '../components/LanguageSwitcher'

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const effectsRef = use3DEffects()
  const [loggingOut, setLoggingOut] = useState(false)

  const { language } = useLanguage()
  const { logout, user } = useAuth()

  const navigate = useNavigate()

  const isEN = language === 'EN'

  const adminName =
    user?.full_name ||
    user?.fullName ||
    (isEN ? 'Super Admin' : 'Admin Mukuru')

  const text = {
    adminCenter: 'Admin Center',
    superAdmin: isEN ? 'Super Admin' : 'Admin Mukuru',
    overview: isEN ? 'Overview' : 'Incamake',
    management: isEN ? 'Management' : 'Imicungire',
    operations: isEN ? 'Operations' : 'Ibikorwa',
    system: isEN ? 'System' : 'Sisitemu',

    dashboard: isEN ? 'Dashboard' : 'Dashboard',
    agencies: isEN ? 'Agencies' : 'Ibigo by’imodoka',
    agencyAdmins: isEN ? 'Agency Admins' : 'Admin b’ibigo',
    users: isEN ? 'Users' : 'Abakoresha',
    stations: isEN ? 'Stations' : 'Amagaraje',
    routes: isEN ? 'Routes' : 'Imihanda',
    buses: isEN ? 'Buses' : 'Imodoka',
    trips: isEN ? 'Trips & Schedules' : 'Ingendo n’amasaha',
    bookings: isEN ? 'Bookings' : 'Amabooking',
    payments: isEN ? 'Payments' : 'Ubwishyu',
    reports: isEN ? 'Reports & Analytics' : 'Raporo n’isesengura',
    messages: isEN ? 'Messages' : 'Ubutumwa',
    settings: isEN ? 'Settings' : 'Igenamiterere',

    website: isEN ? 'Visit website' : 'Sura urubuga',
    online: isEN ? 'System online' : 'Sisitemu iri gukora',
    workspace: isEN ? 'Workspace' : 'Ahakorerwa',

    comingSoon: isEN ? 'Coming soon' : 'Birategurwa',

    logout: isEN ? 'Sign out' : 'Sohoka',
    loggingOut: isEN ? 'Signing out...' : 'Turimo gusohoka...',
    logoutError: isEN
      ? 'Unable to sign out.'
      : 'Ntibyashobotse gusohoka muri system.',
  }

  // ======================================
  // SIDEBAR MENU
  // ======================================

  const menuGroups = [
    {
      title: text.overview,
      items: [
        {
          label: text.dashboard,
          icon: LayoutDashboard,
          path: '/developer/center/big',
        },
      ],
    },

    {
      title: text.management,
      items: [
        {
          label: text.agencies,
          icon: Building2,
          path: '/developer/center/agencies',
        },
        {
          label: text.agencyAdmins,
          icon: UserCog,
        },
        {
          label: text.users,
          icon: Users,
        },
        {
          label: text.stations,
          icon: MapPin,
          path: '/developer/center/stations',
        },
        {
          label: text.routes,
          icon: Route,
        },
      ],
    },

    {
      title: text.operations,
      items: [
        {
          label: text.buses,
          icon: BusFront,
        },
        {
          label: text.trips,
          icon: CalendarClock,
        },
        {
          label: text.bookings,
          icon: Ticket,
        },
        {
          label: text.payments,
          icon: CreditCard,
        },
        {
          label: text.reports,
          icon: BarChart3,
        },
        {
          label: text.messages,
          icon: MessageSquare,
        },
      ],
    },

    {
      title: text.system,
      items: [
        {
          label: text.settings,
          icon: Settings,
        },
      ],
    },
  ]

  function closeSidebar() {
    setSidebarOpen(false)
  }

  // ======================================
  // LOGOUT
  // ======================================

  async function handleLogout() {
    if (loggingOut) return

    try {
      setLoggingOut(true)

      await logout()

      navigate('/injira', {
        replace: true,
      })

    } catch (error) {
      console.error('Super Admin logout error:', error)

      toast.error(text.logoutError)

    } finally {
      setLoggingOut(false)
    }
  }

  // ======================================
  // RENDER
  // ======================================

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090F1B] dark:text-white">

      {/* MOBILE OVERLAY */}

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex w-[280px]
          flex-col border-r border-slate-200
          bg-white transition-transform duration-300
          dark:border-slate-800 dark:bg-[#0D1626]
          lg:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >

        {/* BRAND */}

        <div className="flex h-[82px] items-center justify-between border-b border-slate-200 px-6 dark:border-slate-800">

          <Link
            to="/developer/center/big"
            onClick={closeSidebar}
            className="flex items-center gap-3"
          >
            <div className="rounded-xl bg-blue-600 p-2.5 text-white shadow-lg shadow-blue-600/20">
              <BusFront size={25} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                Genda<span className="text-blue-600">Com</span>
              </h1>

              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                {text.adminCenter}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={closeSidebar}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>

        </div>

        {/* ADMIN PROFILE */}

        <div className="mx-4 mt-5 rounded-2xl border border-blue-100 bg-blue-50/70 p-3 dark:border-blue-500/10 dark:bg-blue-500/5">

          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ShieldCheck size={22} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold">
                {adminName}
              </p>

              <p className="mt-0.5 text-xs text-blue-600 dark:text-blue-400">
                {text.superAdmin}
              </p>
            </div>

          </div>

        </div>

        {/* NAVIGATION */}

        <nav className="mt-6 flex-1 space-y-7 overflow-y-auto px-4 pb-6">

          {menuGroups.map((group) => (
            <div key={group.title}>

              <p className="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
                {group.title}
              </p>

              <div className="space-y-1">

                {group.items.map((item) => {
                  const Icon = item.icon

                  if (item.path) {
                    return (
                      <NavLink
                        key={item.label}
                        to={item.path}
                        end
                        onClick={closeSidebar}
                        className={({ isActive }) => `
                          group flex items-center gap-3 rounded-xl
                          px-3 py-3 text-sm font-semibold
                          transition-all
                          ${
                            isActive
                              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                          }
                        `}
                      >
                        <Icon size={19} />
                        <span>{item.label}</span>

                        <ChevronRight
                          size={16}
                          className="ml-auto"
                        />
                      </NavLink>
                    )
                  }

                  return (
                    <div
                      key={item.label}
                      title={text.comingSoon}
                      className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 opacity-70"
                    >
                      <Icon size={19} />
                      <span>{item.label}</span>
                    </div>
                  )
                })}

              </div>

            </div>
          ))}

        </nav>

        {/* SIDEBAR BOTTOM */}

        <div className="border-t border-slate-200 p-4 dark:border-slate-800">

          <Link
            to="/"
            onClick={closeSidebar}
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Globe size={19} />

            {text.website}

            <ChevronRight size={16} className="ml-auto" />
          </Link>

          {/* LOGOUT BUTTON */}

          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-red-500/10"
          >
            {loggingOut ? (
              <LoaderCircle
                size={19}
                className="animate-spin"
              />
            ) : (
              <LogOut size={19} />
            )}

            {loggingOut ? text.loggingOut : text.logout}
          </button>

          <div className="mt-3 flex items-center gap-2 px-3 text-xs text-emerald-600 dark:text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />

            {text.online}
          </div>

        </div>

      </aside>

      {/* MAIN CONTENT AREA */}

      <div className="min-h-screen lg:pl-[280px]">

        {/* TOPBAR */}

        <header className="sticky top-0 z-30 flex h-[82px] items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl dark:border-slate-800 dark:bg-[#0D1626]/90 sm:px-6 lg:px-8">

          <div className="flex min-w-0 items-center gap-3">

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <h2 className="truncate text-lg font-extrabold">
                {text.adminCenter}
              </h2>
            </div>

          </div>

          <div className="flex items-center gap-2">

            <LanguageSwitcher />

            <ThemeToggle />

            <div className="hidden items-center gap-3 border-l border-slate-200 pl-4 dark:border-slate-700 sm:flex">

              <div className="text-right">
                <p className="text-sm font-bold">
                  {adminName}
                </p>

                <p className="text-xs text-slate-400">
                  {text.superAdmin}
                </p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 font-bold text-white">
                {adminName.charAt(0).toUpperCase()}
              </div>

            </div>

          </div>

        </header>

        {/* PAGE CONTENT */}

        <main ref={effectsRef} className="min-h-[calc(100vh-82px)] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>

      </div>

    </div>
  )
}

export default AdminLayout
