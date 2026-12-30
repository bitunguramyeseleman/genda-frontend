import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import {
  Building2,
  Users,
  BusFront,
  Ticket,
  CreditCard,
  TrendingUp,
  Clock3,
  AlertCircle,
  CalendarDays,
  Activity,
  RefreshCw,
  CheckCircle2,
  ArrowUpRight,
  MapPin,
  ShieldCheck,
  BarChart3,
} from 'lucide-react'

import { useLanguage } from '../../context/LanguageContext'
import api from '../../lib/api'

// ==========================================
// FORMAT HELPERS
// ==========================================

function formatNumber(value) {
  return new Intl.NumberFormat().format(Number(value || 0))
}

function formatDate(value, language) {
  if (!value) return '--'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '--'

  return new Intl.DateTimeFormat(
    language === 'EN' ? 'en-GB' : 'rw-RW',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }
  ).format(date)
}

function formatMoney(value) {
  return `${formatNumber(value)} RWF`
}

// ==========================================
// DASHBOARD ANIMATION STYLES
// ==========================================

const dashboardAnimationStyles = `
  @keyframes dashboard-shimmer {
    100% { transform: translateX(100%); }
  }

  @keyframes dashboard-fade-up {
    from {
      opacity: 0;
      transform: translate3d(0, 18px, 0) scale(.99);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale(1);
    }
  }

  @keyframes dashboard-bar-rise {
    from { transform: scaleY(0); }
    to { transform: scaleY(1); }
  }

  .dashboard-shimmer {
    position: relative;
    overflow: hidden;
    isolation: isolate;
    background: rgb(226 232 240);
  }

  .dark .dashboard-shimmer {
    background: rgb(30 41 59);
  }

  .dashboard-shimmer::after {
    position: absolute;
    inset: 0;
    z-index: 1;
    content: "";
    transform: translateX(-100%);
    background: linear-gradient(
      100deg,
      transparent 20%,
      rgba(255, 255, 255, .52) 48%,
      transparent 76%
    );
    animation: dashboard-shimmer 1.55s ease-in-out infinite;
  }

  .dark .dashboard-shimmer::after {
    background: linear-gradient(
      100deg,
      transparent 20%,
      rgba(148, 163, 184, .13) 48%,
      transparent 76%
    );
  }

  .dashboard-enter {
    opacity: 0;
    animation: dashboard-fade-up .62s cubic-bezier(.2, .75, .25, 1) both;
  }

  .dashboard-bar {
    transform: scaleY(0);
    transform-origin: bottom;
    transition: transform 950ms cubic-bezier(.2, .75, .25, 1);
  }

  .dashboard-bar.is-visible {
    transform: scaleY(1);
  }

  @media (prefers-reduced-motion: reduce) {
    .dashboard-shimmer::after,
    .dashboard-enter {
      animation: none !important;
    }

    .dashboard-bar {
      transition: none !important;
      transform: scaleY(1);
    }
  }
`

// ==========================================
// ANIMATED NUMBER
// ==========================================

function AnimatedNumber({ value, formatter = formatNumber, duration = 1050 }) {
  const target = Number(value ?? 0)
  const safeTarget = Number.isFinite(target) ? target : 0
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    let frameId
    let startTime

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reduceMotion) {
      setDisplayValue(safeTarget)
      return undefined
    }

    setDisplayValue(0)

    const animate = (timestamp) => {
      if (startTime === undefined) startTime = timestamp

      const progress = Math.min((timestamp - startTime) / duration, 1)
      const easedProgress = 1 - Math.pow(1 - progress, 4)

      setDisplayValue(safeTarget * easedProgress)

      if (progress < 1) {
        frameId = window.requestAnimationFrame(animate)
      } else {
        setDisplayValue(safeTarget)
      }
    }

    frameId = window.requestAnimationFrame(animate)

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId)
    }
  }, [safeTarget, duration])

  return <>{formatter(Math.round(displayValue))}</>
}

// ==========================================
// STAT CARD
// ==========================================

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  description,
  animationDelay = 0,
}) {
  const accents = {
    blue: {
      icon: 'bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/20',
      glow: 'bg-blue-500/10',
      border: 'group-hover:border-blue-300 dark:group-hover:border-blue-400/30',
      value: 'group-hover:text-blue-700 dark:group-hover:text-blue-300',
      arrow: 'group-hover:bg-blue-50 group-hover:text-blue-600 dark:group-hover:bg-blue-500/10 dark:group-hover:text-blue-300',
      bar: 'from-blue-600 via-sky-500 to-cyan-400',
    },
    violet: {
      icon: 'bg-violet-50 text-violet-700 ring-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/20',
      glow: 'bg-violet-500/10',
      border: 'group-hover:border-violet-300 dark:group-hover:border-violet-400/30',
      value: 'group-hover:text-violet-700 dark:group-hover:text-violet-300',
      arrow: 'group-hover:bg-violet-50 group-hover:text-violet-600 dark:group-hover:bg-violet-500/10 dark:group-hover:text-violet-300',
      bar: 'from-violet-600 via-purple-500 to-fuchsia-400',
    },
    emerald: {
      icon: 'bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/20',
      glow: 'bg-emerald-500/10',
      border: 'group-hover:border-emerald-300 dark:group-hover:border-emerald-400/30',
      value: 'group-hover:text-emerald-700 dark:group-hover:text-emerald-300',
      arrow: 'group-hover:bg-emerald-50 group-hover:text-emerald-600 dark:group-hover:bg-emerald-500/10 dark:group-hover:text-emerald-300',
      bar: 'from-emerald-600 via-teal-500 to-cyan-400',
    },
    amber: {
      icon: 'bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/20',
      glow: 'bg-amber-500/10',
      border: 'group-hover:border-amber-300 dark:group-hover:border-amber-400/30',
      value: 'group-hover:text-amber-700 dark:group-hover:text-amber-300',
      arrow: 'group-hover:bg-amber-50 group-hover:text-amber-600 dark:group-hover:bg-amber-500/10 dark:group-hover:text-amber-300',
      bar: 'from-amber-500 via-orange-400 to-yellow-300',
    },
    cyan: {
      icon: 'bg-cyan-50 text-cyan-700 ring-cyan-100 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-400/20',
      glow: 'bg-cyan-500/10',
      border: 'group-hover:border-cyan-300 dark:group-hover:border-cyan-400/30',
      value: 'group-hover:text-cyan-700 dark:group-hover:text-cyan-300',
      arrow: 'group-hover:bg-cyan-50 group-hover:text-cyan-600 dark:group-hover:bg-cyan-500/10 dark:group-hover:text-cyan-300',
      bar: 'from-cyan-600 via-sky-500 to-blue-400',
    },
  }

  const accent = accents[color] || accents.blue

  return (
    <article
      className={`dashboard-enter group relative isolate overflow-hidden rounded-[1.4rem] border border-slate-200/80 bg-gradient-to-br from-white via-white to-slate-50/90 p-5 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.28)] ring-1 ring-white/80 transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_24px_48px_-18px_rgba(15,23,42,0.32)] dark:border-slate-700/80 dark:from-[#142238] dark:via-[#0D1626] dark:to-[#0A1220] dark:shadow-[0_16px_38px_-18px_rgba(0,0,0,0.8)] dark:ring-white/[0.04] ${accent.border}`}
      style={{ animationDelay: `${animationDelay}ms` }}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full blur-3xl transition-opacity duration-500 group-hover:opacity-100 ${accent.glow} opacity-70`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg ring-1 transition-all duration-500 group-hover:scale-110 group-hover:-rotate-3 ${accent.icon}`}>
          <Icon size={23} strokeWidth={2.2} />
        </div>

        <div className={`flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-400 ring-1 ring-slate-100 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 dark:bg-white/[0.04] dark:text-slate-500 dark:ring-white/[0.06] ${accent.arrow}`}>
          <ArrowUpRight size={17} />
        </div>
      </div>

      <div className="relative mt-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
          {title}
        </p>

        <h3 className={`mt-2 break-words text-[2rem] font-extrabold leading-none tracking-tight text-slate-900 tabular-nums transition-colors duration-300 dark:text-white ${accent.value}`}>
          <AnimatedNumber value={value} />
        </h3>

        {description && (
          <p className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-slate-500 shadow-sm dark:border-slate-700/70 dark:bg-white/[0.04] dark:text-slate-400">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r ${accent.bar}`} />
            <span className="truncate">{description}</span>
          </p>
        )}
      </div>

      <div className={`absolute inset-x-5 bottom-0 h-[3px] origin-left scale-x-0 rounded-full bg-gradient-to-r transition-transform duration-500 group-hover:scale-x-100 ${accent.bar}`} />
    </article>
  )
}

// ==========================================
// ANIMATED BAR CHART
// Uses only real aggregate values from the dashboard API.
// It does not invent monthly or historical data.
// ==========================================

function MetricBarChart({ title, description, items, emptyLabel }) {
  const [barsVisible, setBarsVisible] = useState(false)
  const maxValue = Math.max(1, ...items.map((item) => Number(item.value) || 0))
  const hasValues = items.some((item) => Number(item.value) > 0)

  useEffect(() => {
    setBarsVisible(false)

    const frameId = window.requestAnimationFrame(() => {
      setBarsVisible(true)
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [items])

  return (
    <section className="dashboard-enter rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1626]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold">{title}</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <BarChart3 size={20} />
        </div>
      </div>

      {!hasValues ? (
        <div className="flex h-56 items-center justify-center text-sm text-slate-400">
          {emptyLabel}
        </div>
      ) : (
        <div className="relative mt-5 h-60">
          <div className="pointer-events-none absolute inset-x-0 top-2 bottom-8 flex flex-col justify-between">
            {[0, 1, 2, 3].map((line) => (
              <div
                key={line}
                className="border-t border-dashed border-slate-200 dark:border-slate-700"
              />
            ))}
          </div>

          <div className="relative flex h-full items-end justify-around gap-2 sm:gap-4">
            {items.map((item, index) => {
              const numericValue = Math.max(0, Number(item.value) || 0)
              const height = numericValue > 0
                ? Math.max(5, (numericValue / maxValue) * 100)
                : 0

              const barColors = {
                blue: 'from-blue-600 to-sky-400',
                violet: 'from-violet-600 to-fuchsia-400',
                emerald: 'from-emerald-600 to-teal-400',
                amber: 'from-amber-500 to-yellow-300',
                cyan: 'from-cyan-600 to-blue-400',
              }

              return (
                <div
                  key={item.label}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                  title={`${item.label}: ${formatNumber(numericValue)}`}
                >
                  <span className="mb-2 max-w-full truncate text-[11px] font-bold tabular-nums text-slate-600 dark:text-slate-300 sm:text-xs">
                    {formatNumber(numericValue)}
                  </span>

                  <div className="flex h-[78%] w-full max-w-14 items-end justify-center">
                    <div
                      className={`dashboard-bar w-full rounded-t-xl bg-gradient-to-t ${
                        barColors[item.color] || barColors.blue
                      } shadow-lg shadow-blue-950/10 ${
                        barsVisible ? 'is-visible' : ''
                      }`}
                      style={{
                        height: `${height}%`,
                        transitionDelay: `${index * 90}ms`,
                      }}
                    />
                  </div>

                  <span className="mt-3 w-full truncate text-center text-[10px] font-semibold text-slate-500 dark:text-slate-400 sm:text-xs">
                    {item.shortLabel || item.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}

// ==========================================
// LOADING SKELETON
// ==========================================

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <style>{dashboardAnimationStyles}</style>

      <div className="dashboard-shimmer h-24 rounded-2xl" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="dashboard-shimmer h-36 rounded-2xl"
            style={{ animationDelay: `${index * 80}ms` }}
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="dashboard-shimmer h-80 rounded-2xl" />
        <div className="dashboard-shimmer h-80 rounded-2xl" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="dashboard-shimmer h-72 rounded-2xl" />
        <div className="dashboard-shimmer h-72 rounded-2xl" />
      </div>
    </div>
  )
}

// ==========================================
// AGENCY STATUS
// ==========================================

function AgencyStatus({ status, isEN }) {
  const config = {
    approved: {
      label: isEN ? 'Approved' : 'Byemejwe',
      style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
    },
    pending: {
      label: isEN ? 'Pending' : 'Birategereje',
      style: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
    },
    rejected: {
      label: isEN ? 'Rejected' : 'Byanzwe',
      style: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
    },
    suspended: {
      label: isEN ? 'Suspended' : 'Byahagaritswe',
      style: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
    },
  }

  const item = config[status] || {
    label: status || 'Unknown',
    style: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  }

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${item.style}`}>
      {item.label}
    </span>
  )
}

// ==========================================
// MAIN DASHBOARD
// ==========================================

function SuperAdminPage() {
  const { language } = useLanguage()
  const isEN = language === 'EN'

  const text = {
    welcome: isEN ? 'Super Admin' : 'Admin Mukuru',
    description: isEN
      ? 'Platform overview.'
      : 'Incamake ya GendaCom.',

    overview: isEN ? 'Platform overview' : 'Incamake ya Platform',
    agencies: isEN ? 'Total agencies' : 'Ibigo byose',
    users: isEN ? 'Registered users' : 'Abakoresha biyandikishije',
    buses: isEN ? 'Registered buses' : 'Imodoka zashyizwemo',
    bookings: isEN ? 'Total bookings' : 'Amabooking yose',
    payments: isEN ? 'Successful payments' : 'Ubwishyu bwemejwe',

    pendingAgencies: isEN ? 'Pending agencies' : 'Ibigo bitegereje kwemezwa',
    activeTrips: isEN ? 'Scheduled trips' : 'Ingendo zateguwe',
    availableSeats: isEN ? 'Available seats' : 'Intebe ziboneka',

    recentAgencies: isEN ? 'Recent agencies' : 'Ibigo biherutse kwiyandikisha',
    recentActivities: isEN ? 'Recent activities' : 'Ibikorwa biheruka',

    agencyName: isEN ? 'Agency name' : 'Izina ry’ikigo',
    date: isEN ? 'Registration date' : 'Itariki cyiyandikishirije',
    status: isEN ? 'Status' : 'Imiterere',

    noAgencies: isEN ? 'No agencies found.' : 'Nta bigo biraboneka.',
    noActivities: isEN ? 'No recent activities.' : 'Nta bikorwa biraboneka.',

    loading: isEN ? 'Loading dashboard...' : 'Dashboard iri gufunguka...',
    error: isEN ? 'Unable to load dashboard data.' : 'Ntibyashobotse kubona amakuru ya dashboard.',
    retry: isEN ? 'Try again' : 'Ongera ugerageze',

    updated: isEN ? 'Refresh data' : 'Ongera uvugurure amakuru',
    sampleWarning: isEN
      ? 'Live database data.'
      : 'Amakuru yo muri database.',

    systemActivity: isEN ? 'System activity' : 'Ibikorwa bya system',
    paymentsAmount: isEN ? 'Successful payment amount' : 'Amafaranga yishyuwe neza',
    platformTotals: isEN ? 'Platform totals' : 'Imibare rusange ya platform',
    platformTotalsDescription: isEN
      ? 'Current record counts returned by the platform API.'
      : 'Imibare iriho ubu yagaruwe na API ya platform.',
    operationsTotals: isEN ? 'Operations overview' : 'Incamake y’ibikorwa',
    operationsTotalsDescription: isEN
      ? 'Current trips, available seats and pending agency counts.'
      : 'Ingendo, intebe ziboneka n’ibigo bitegereje kwemezwa.',
    noChartData: isEN ? 'No chart data available yet.' : 'Nta makuru yo gushushanyaho arimo ubu.',

    platformStatus: isEN ? 'Platform status' : 'Imikorere ya platform',
    online: isEN ? 'API connected' : 'API irakora',
  }

  // =====================================
  // FETCH REAL DASHBOARD DATA
  // =====================================

  const {
    data: response,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin-dashboard'],

    queryFn: async () => {
      const result = await api.get('/admin/dashboard')
      return result.data
    },

    staleTime: 30 * 1000,
    retry: 1,
    refetchOnWindowFocus: true,
  })

  const data = response?.data
  const stats = data?.statistics

  // =====================================
  // LOADING STATE
  // =====================================

  if (isPending) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {text.loading}
        </p>

        <DashboardSkeleton />
      </div>
    )
  }

  // =====================================
  // ERROR STATE
  // =====================================

  if (isError || !stats) {
    const errorMessage =
      error?.response?.data?.message ||
      text.error

    return (
      <div className="flex min-h-[50vh] items-center justify-center">

        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-7 text-center dark:border-red-500/20 dark:bg-[#0D1626]">

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400">
            <AlertCircle size={28} />
          </div>

          <h2 className="mt-5 text-lg font-bold">
            {text.error}
          </h2>

          <p className="mt-3 break-words text-sm leading-6 text-slate-500 dark:text-slate-400">
            {errorMessage}
          </p>

          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={isFetching ? 'animate-spin' : ''}
            />
            {text.retry}
          </button>

        </div>

      </div>
    )
  }

  // =====================================
  // STATISTICS
  // =====================================

  const statCards = [
    {
      title: text.agencies,
      value: stats.agencies?.total,
      description: `${formatNumber(stats.agencies?.approved)} ${isEN ? 'approved' : 'byemejwe'}`,
      icon: Building2,
      color: 'blue',
    },
    {
      title: text.users,
      value: stats.users?.total,
      description: `${formatNumber(stats.users?.active)} ${isEN ? 'active' : 'bakora'}`,
      icon: Users,
      color: 'violet',
    },
    {
      title: text.buses,
      value: stats.buses?.total,
      description: `${formatNumber(stats.buses?.active)} ${isEN ? 'active' : 'zikora'}`,
      icon: BusFront,
      color: 'emerald',
    },
    {
      title: text.bookings,
      value: stats.bookings?.total,
      description: `${formatNumber(stats.bookings?.confirmed)} ${isEN ? 'confirmed' : 'zemejwe'}`,
      icon: Ticket,
      color: 'amber',
    },
    {
      title: text.payments,
      value: stats.payments?.successful_count,
      description: formatMoney(stats.payments?.successful_amount),
      icon: CreditCard,
      color: 'cyan',
    },
  ]

  const recentAgencies = data.recent_agencies || []
  const recentActivities = data.recent_activities || []

  // These charts compare current totals returned by the API.
  // Historical/monthly trends are intentionally not fabricated.
  const platformChartItems = [
    {
      label: text.agencies,
      shortLabel: isEN ? 'Agencies' : 'Ibigo',
      value: Number(stats.agencies?.total || 0),
      color: 'blue',
    },
    {
      label: text.users,
      shortLabel: isEN ? 'Users' : 'Users',
      value: Number(stats.users?.total || 0),
      color: 'violet',
    },
    {
      label: text.buses,
      shortLabel: isEN ? 'Buses' : 'Imodoka',
      value: Number(stats.buses?.total || 0),
      color: 'emerald',
    },
    {
      label: text.bookings,
      shortLabel: isEN ? 'Bookings' : 'Amabooking',
      value: Number(stats.bookings?.total || 0),
      color: 'amber',
    },
    {
      label: text.payments,
      shortLabel: isEN ? 'Payments' : 'Ubwishyu',
      value: Number(stats.payments?.successful_count || 0),
      color: 'cyan',
    },
  ]

  const operationsChartItems = [
    {
      label: text.pendingAgencies,
      shortLabel: isEN ? 'Pending' : 'Bitegereje',
      value: Number(stats.pending_agencies || 0),
      color: 'amber',
    },
    {
      label: text.activeTrips,
      shortLabel: isEN ? 'Trips' : 'Ingendo',
      value: Number(stats.active_trips || 0),
      color: 'blue',
    },
    {
      label: text.availableSeats,
      shortLabel: isEN ? 'Seats' : 'Intebe',
      value: Number(stats.available_seats || 0),
      color: 'emerald',
    },
  ]

  // =====================================
  // DASHBOARD UI
  // =====================================

  return (
    <div className="mx-auto max-w-[1600px] space-y-8">
      <style>{dashboardAnimationStyles}</style>

      {/* PAGE HEADER */}
      <div className="dashboard-enter flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Activity size={16} />
            {text.overview}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {text.welcome}
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {text.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-slate-800 dark:bg-[#0D1626]">
            <CalendarDays size={18} className="text-blue-600" />

            {new Intl.DateTimeFormat(
              isEN ? 'en-GB' : 'rw-RW',
              {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              }
            ).format(new Date())}
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            title={text.updated}
            className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D1626] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={19}
              className={isFetching ? 'animate-spin' : ''}
            />
          </button>

        </div>

      </div>

      {/* LIVE DATA NOTICE */}
      <div className="dashboard-enter flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/5">

        <CheckCircle2
          size={21}
          className="mt-0.5 shrink-0 text-emerald-600"
        />

        <div>
          <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
            {text.platformStatus}
          </p>

          <p className="mt-1 text-xs leading-5 text-emerald-700 dark:text-emerald-400">
            {text.sampleWarning}
          </p>
        </div>

      </div>

      {/* MAIN STATISTICS */}
      <section>

        <h2 className="mb-4 text-lg font-bold">
          {text.overview}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

          {statCards.map((stat, index) => (
            <StatCard
              key={stat.title}
              {...stat}
              animationDelay={index * 85}
            />
          ))}

        </div>

      </section>

      {/* SECONDARY STATISTICS */}
      <section className="grid gap-4 md:grid-cols-3">

        <StatCard
          title={text.pendingAgencies}
          value={stats.pending_agencies}
          icon={Clock3}
          color="amber"
          animationDelay={100}
        />

        <StatCard
          title={text.activeTrips}
          value={stats.active_trips}
          icon={CalendarDays}
          color="blue"
          animationDelay={180}
        />

        <StatCard
          title={text.availableSeats}
          value={stats.available_seats}
          icon={Ticket}
          color="emerald"
          animationDelay={260}
        />

      </section>

      {/* ANIMATED BAR CHARTS */}
      <section className="grid gap-6 xl:grid-cols-2">
        <MetricBarChart
          title={text.platformTotals}
          description={text.platformTotalsDescription}
          items={platformChartItems}
          emptyLabel={text.noChartData}
        />
        <MetricBarChart
          title={text.operationsTotals}
          description={text.operationsTotalsDescription}
          items={operationsChartItems}
          emptyLabel={text.noChartData}
        />
      </section>

      {/* PAYMENT AMOUNT */}
      <section className="dashboard-enter rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1626]">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-cyan-50 p-3 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-400">
            <TrendingUp size={24} />
          </div>

          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {text.paymentsAmount}
            </p>

            <h2 className="mt-1 text-2xl font-extrabold">
              <AnimatedNumber
                value={stats.payments?.successful_amount}
                formatter={(value) => formatMoney(value)}
              />
            </h2>
          </div>

        </div>

      </section>

      {/* RECENT DATA */}
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">

        {/* RECENT AGENCIES */}
        <section className="dashboard-enter overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">

          <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">

            <div>
              <h2 className="font-bold">
                {text.recentAgencies}
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isEN
                  ? 'Latest agency registrations'
                  : 'Amakuru y’ibigo biherutse kwiyandikisha'}
              </p>
            </div>

            <Building2 size={21} className="text-blue-600" />

          </div>

          <div className="overflow-x-auto">

            <table className="w-full min-w-[500px] text-left">

              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400 dark:bg-slate-900/50">

                <tr>
                  <th className="px-5 py-4 font-semibold">
                    {text.agencyName}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.date}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.status}
                  </th>
                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">

                {recentAgencies.length > 0 ? (
                  recentAgencies.map((agency, index) => (
                    <tr
                      key={agency.id}
                      className="dashboard-enter transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      style={{ animationDelay: `${index * 55}ms` }}
                    >

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">

                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10">
                            <Building2 size={18} />
                          </div>

                          <span className="text-sm font-semibold">
                            {agency.name}
                          </span>

                        </div>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(agency.created_at, language)}
                      </td>

                      <td className="px-5 py-4">
                        <AgencyStatus
                          status={agency.status}
                          isEN={isEN}
                        />
                      </td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-5 py-12 text-center text-sm text-slate-500"
                    >
                      {text.noAgencies}
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </section>

        {/* RECENT ACTIVITIES */}
        <section className="dashboard-enter rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">

          <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">

            <div>
              <h2 className="font-bold">
                {text.recentActivities}
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {text.systemActivity}
              </p>
            </div>

            <Activity size={21} className="text-blue-600" />

          </div>

          <div className="space-y-5 p-5">

            {recentActivities.length > 0 ? (
              recentActivities.map((activity, index) => (
                <div
                  key={`${activity.entity_id || 'activity'}-${index}`}
                  className="dashboard-enter flex gap-3"
                  style={{ animationDelay: `${index * 65}ms` }}
                >

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    <Activity size={19} />
                  </div>

                  <div className="min-w-0 flex-1">

                    <p className="break-words text-sm font-semibold">
                      {activity.action || '--'}
                    </p>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {activity.actor_name || (
                        isEN ? 'System' : 'Sisitemu'
                      )}
                    </p>

                    <div className="mt-2 flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock3 size={12} />
                      {formatDate(activity.created_at, language)}
                    </div>

                  </div>

                </div>
              ))
            ) : (
              <div className="py-12 text-center">
                <Activity
                  size={28}
                  className="mx-auto text-slate-300 dark:text-slate-600"
                />

                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  {text.noActivities}
                </p>
              </div>
            )}

          </div>

        </section>

      </div>

      {/* ADMIN SECURITY NOTICE */}
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1626]">

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <ShieldCheck size={23} />
        </div>

        <div>
          <h3 className="text-sm font-bold">
            {isEN ? 'Super Admin workspace' : 'Ahakorerwa na Super Admin'}
          </h3>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isEN
              ? 'Access to this dashboard is restricted to authorized Super Admin accounts.'
              : 'Iyi dashboard igenewe konti za Super Admin zifite uburenganzira.'}
          </p>
        </div>

        <MapPin size={18} className="ml-auto shrink-0 text-slate-400" />

      </div>

    </div>
  )
}

export default SuperAdminPage