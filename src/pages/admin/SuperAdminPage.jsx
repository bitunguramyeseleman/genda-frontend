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
// STAT CARD
// ==========================================

function StatCard({ title, value, icon: Icon, color, description }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
    cyan: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-400',
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-[#0D1626]">

      <div className="flex items-center justify-between">
        <div className={`rounded-xl p-3 ${colors[color]}`}>
          <Icon size={22} />
        </div>

        <ArrowUpRight size={18} className="text-slate-400" />
      </div>

      <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">
        {title}
      </p>

      <h3 className="mt-1 break-words text-2xl font-extrabold tracking-tight">
        {value}
      </h3>

      {description && (
        <p className="mt-2 text-xs text-slate-400">
          {description}
        </p>
      )}

    </div>
  )
}

// ==========================================
// LOADING SKELETON
// ==========================================

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">

      <div className="h-20 rounded-2xl bg-slate-200 dark:bg-slate-800" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800" />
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
    welcome: isEN ? 'Welcome back, Super Admin' : 'Murakaza neza, Admin Mukuru',
    description: isEN
      ? 'Here is an overview of your GendaCom platform.'
      : 'Dore incamake y’ibikorwa byose bya GendaCom.',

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
      ? 'Dashboard statistics are retrieved from your database.'
      : 'Imibare ya dashboard irimo amakuru ava muri database yawe.',

    systemActivity: isEN ? 'System activity' : 'Ibikorwa bya system',
    paymentsAmount: isEN ? 'Successful payment amount' : 'Amafaranga yishyuwe neza',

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
      value: formatNumber(stats.agencies?.total),
      description: `${formatNumber(stats.agencies?.approved)} ${isEN ? 'approved' : 'byemejwe'}`,
      icon: Building2,
      color: 'blue',
    },
    {
      title: text.users,
      value: formatNumber(stats.users?.total),
      description: `${formatNumber(stats.users?.active)} ${isEN ? 'active' : 'bakora'}`,
      icon: Users,
      color: 'violet',
    },
    {
      title: text.buses,
      value: formatNumber(stats.buses?.total),
      description: `${formatNumber(stats.buses?.active)} ${isEN ? 'active' : 'zikora'}`,
      icon: BusFront,
      color: 'emerald',
    },
    {
      title: text.bookings,
      value: formatNumber(stats.bookings?.total),
      description: `${formatNumber(stats.bookings?.confirmed)} ${isEN ? 'confirmed' : 'zemejwe'}`,
      icon: Ticket,
      color: 'amber',
    },
    {
      title: text.payments,
      value: formatNumber(stats.payments?.successful_count),
      description: formatMoney(stats.payments?.successful_amount),
      icon: CreditCard,
      color: 'cyan',
    },
  ]

  const recentAgencies = data.recent_agencies || []
  const recentActivities = data.recent_activities || []

  // =====================================
  // DASHBOARD UI
  // =====================================

  return (
    <div className="mx-auto max-w-[1600px] space-y-8">

      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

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
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/5">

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

          {statCards.map((stat) => (
            <StatCard
              key={stat.title}
              {...stat}
            />
          ))}

        </div>

      </section>

      {/* SECONDARY STATISTICS */}
      <section className="grid gap-4 md:grid-cols-3">

        <StatCard
          title={text.pendingAgencies}
          value={formatNumber(stats.pending_agencies)}
          icon={Clock3}
          color="amber"
        />

        <StatCard
          title={text.activeTrips}
          value={formatNumber(stats.active_trips)}
          icon={CalendarDays}
          color="blue"
        />

        <StatCard
          title={text.availableSeats}
          value={formatNumber(stats.available_seats)}
          icon={Ticket}
          color="emerald"
        />

      </section>

      {/* PAYMENT AMOUNT */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1626]">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-cyan-50 p-3 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-400">
            <TrendingUp size={24} />
          </div>

          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {text.paymentsAmount}
            </p>

            <h2 className="mt-1 text-2xl font-extrabold">
              {formatMoney(stats.payments?.successful_amount)}
            </h2>
          </div>

        </div>

      </section>

      {/* RECENT DATA */}
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">

        {/* RECENT AGENCIES */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">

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
                  recentAgencies.map((agency) => (
                    <tr
                      key={agency.id}
                      className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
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
        <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">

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
                  className="flex gap-3"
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