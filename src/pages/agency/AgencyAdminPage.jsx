
import { useQuery } from '@tanstack/react-query'

import {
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
  Users,
  Armchair,
  Route,
  Building2,
} from 'lucide-react'

import { useLanguage } from '../../context/LanguageContext'
import { useAuth } from '../../context/AuthContext'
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

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  description,
}) {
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

        <ArrowUpRight
          size={18}
          className="text-slate-400"
        />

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
    <div className="animate-pulse space-y-6">

      <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />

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
// STATUS BADGE
// ==========================================

function StatusBadge({ status, isEN }) {
  const normalizedStatus = String(status || '').toLowerCase()

  const config = {
    active: {
      label: isEN ? 'Active' : 'Birakora',
      style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
    },

    approved: {
      label: isEN ? 'Approved' : 'Byemejwe',
      style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
    },

    confirmed: {
      label: isEN ? 'Confirmed' : 'Byemejwe',
      style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
    },

    pending: {
      label: isEN ? 'Pending' : 'Birategereje',
      style: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
    },

    completed: {
      label: isEN ? 'Completed' : 'Byarangiye',
      style: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
    },

    cancelled: {
      label: isEN ? 'Cancelled' : 'Byahagaritswe',
      style: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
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

  const item = config[normalizedStatus] || {
    label: status || '--',
    style: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  }

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${item.style}`}>
      {item.label}
    </span>
  )
}

// ==========================================
// AGENCY STATUS
// ==========================================

function AgencyStatus({ status, isEN }) {
  return (
    <StatusBadge
      status={status}
      isEN={isEN}
    />
  )
}

// ==========================================
// MAIN DASHBOARD
// ==========================================

function AgencyAdminPage() {
  const { language } = useLanguage()
  const { user } = useAuth()

  const isEN = language === 'EN'

  const adminName =
    user?.full_name ||
    user?.fullName ||
    (isEN ? 'Agency Admin' : 'Admin w’Ikigo')

  // ========================================
  // TRANSLATIONS
  // ========================================

  const text = {
    welcome: isEN
      ? `Welcome back, ${adminName}`
      : `Murakaza neza, ${adminName}`,

    description: isEN
      ? 'Here is an overview of your agency operations.'
      : 'Dore incamake y’ibikorwa by’ikigo cyawe.',

    overview: isEN
      ? 'Agency overview'
      : 'Incamake y’ikigo',

    buses: isEN
      ? 'Registered buses'
      : 'Imodoka z’ikigo',

    trips: isEN
      ? 'Scheduled trips'
      : 'Ingendo zateguwe',

    bookings: isEN
      ? 'Total bookings'
      : 'Amabooking yose',

    payments: isEN
      ? 'Successful payments'
      : 'Ubwishyu bwemejwe',

    passengers: isEN
      ? 'Registered passengers'
      : 'Abagenzi biyandikishije',

    activeBuses: isEN
      ? 'Active buses'
      : 'Imodoka zikora',

    availableSeats: isEN
      ? 'Available seats'
      : 'Intebe ziboneka',

    upcomingTrips: isEN
      ? 'Upcoming trips'
      : 'Ingendo ziri imbere',

    pendingBookings: isEN
      ? 'Pending bookings'
      : 'Amabooking ategereje',

    recentTrips: isEN
      ? 'Recent trips'
      : 'Ingendo ziheruka',

    recentBookings: isEN
      ? 'Recent bookings'
      : 'Amabooking aheruka',

    tripRoute: isEN
      ? 'Route'
      : 'Inzira',

    departure: isEN
      ? 'Departure'
      : 'Igihe cyo guhaguruka',

    bus: isEN
      ? 'Bus'
      : 'Imodoka',

    status: isEN
      ? 'Status'
      : 'Imiterere',

    passenger: isEN
      ? 'Passenger'
      : 'Umugenzi',

    reference: isEN
      ? 'Booking reference'
      : 'Numero ya booking',

    amount: isEN
      ? 'Amount'
      : 'Amafaranga',

    noTrips: isEN
      ? 'No trips found.'
      : 'Nta ngendo ziraboneka.',

    noBookings: isEN
      ? 'No bookings found.'
      : 'Nta mabooking araboneka.',

    loading: isEN
      ? 'Loading agency dashboard...'
      : 'Dashboard y’ikigo iri gufunguka...',

    error: isEN
      ? 'Unable to load agency dashboard.'
      : 'Ntibyashobotse kubona amakuru ya dashboard y’ikigo.',

    retry: isEN
      ? 'Try again'
      : 'Ongera ugerageze',

    refresh: isEN
      ? 'Refresh data'
      : 'Ongera uvugurure amakuru',

    agencyStatus: isEN
      ? 'Agency status'
      : 'Imiterere y’ikigo',

    online: isEN
      ? 'Agency data connected'
      : 'Amakuru y’ikigo yabonetse',

    dataNotice: isEN
      ? 'The figures below are retrieved from your agency records.'
      : 'Imibare iri hano iva mu makuru y’ikigo cyawe ari muri database.',

    paymentAmount: isEN
      ? 'Total successful payments'
      : 'Amafaranga yose yishyuwe neza',

    activity: isEN
      ? 'Agency activity'
      : 'Ibikorwa by’ikigo',

    account: isEN
      ? 'Agency workspace'
      : 'Ahakorerwa mu kigo',

    security: isEN
      ? 'Agency Admin workspace'
      : 'Ahakorerwa na Agency Admin',

    securityDescription: isEN
      ? 'Access to this dashboard is restricted to the authorized administrator of this agency.'
      : 'Iyi dashboard igenewe gusa umuyobozi wemewe w’iki kigo.',
  }

  // ========================================
  // FETCH AGENCY DASHBOARD DATA
  // ========================================

  const {
    data: response,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['agency-dashboard'],

    queryFn: async () => {
      const result = await api.get('/agency/dashboard')
      return result.data
    },

    staleTime: 30 * 1000,
    retry: 1,
    refetchOnWindowFocus: true,
  })

  const data = response?.data
  const stats = data?.statistics
  const agency = data?.agency

  // ========================================
  // LOADING STATE
  // ========================================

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

  // ========================================
  // ERROR STATE
  // ========================================

  if (isError || !stats || !agency) {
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

  // ========================================
  // STATISTICS
  // ========================================

  const statCards = [
    {
      title: text.buses,
      value: formatNumber(stats.buses?.total),
      description: `${formatNumber(stats.buses?.active)} ${isEN ? 'active' : 'zikora'}`,
      icon: BusFront,
      color: 'blue',
    },

    {
      title: text.passengers,
      value: formatNumber(stats.passengers?.total),
      description: isEN
        ? 'Passengers with bookings'
        : 'Abagenzi bafite bookings',
      icon: Users,
      color: 'violet',
    },

    {
      title: text.trips,
      value: formatNumber(stats.trips?.total),
      description: `${formatNumber(stats.trips?.upcoming)} ${isEN ? 'upcoming' : 'ziri imbere'}`,
      icon: CalendarDays,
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

  const recentTrips = data.recent_trips || []
  const recentBookings = data.recent_bookings || []

  // ========================================
  // DASHBOARD UI
  // ========================================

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

            <CalendarDays
              size={18}
              className="text-blue-600"
            />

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
            title={text.refresh}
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
            {text.online}
          </p>

          <p className="mt-1 text-xs leading-5 text-emerald-700 dark:text-emerald-400">
            {text.dataNotice}
          </p>

        </div>

      </div>

      {/* AGENCY INFORMATION */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1626]">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-4">

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Building2 size={24} />
            </div>

            <div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {text.account}
              </p>

              <h2 className="mt-1 text-lg font-extrabold">
                {agency.name}
              </h2>

            </div>

          </div>

          <div className="flex items-center gap-2">

            <span className="text-xs text-slate-500 dark:text-slate-400">
              {text.agencyStatus}:
            </span>

            <AgencyStatus
              status={agency.status}
              isEN={isEN}
            />

          </div>

        </div>

      </section>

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
          title={text.activeBuses}
          value={formatNumber(stats.buses?.active)}
          icon={BusFront}
          color="emerald"
        />

        <StatCard
          title={text.availableSeats}
          value={formatNumber(stats.available_seats)}
          icon={Armchair}
          color="blue"
        />

        <StatCard
          title={text.pendingBookings}
          value={formatNumber(stats.bookings?.pending)}
          icon={Clock3}
          color="amber"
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
              {text.paymentAmount}
            </p>

            <h2 className="mt-1 text-2xl font-extrabold">
              {formatMoney(stats.payments?.successful_amount)}
            </h2>

          </div>

        </div>

      </section>

      {/* RECENT DATA */}

      <div className="grid gap-6 xl:grid-cols-2">

        {/* RECENT TRIPS */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">

          <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">

            <div>

              <h2 className="font-bold">
                {text.recentTrips}
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isEN
                  ? 'Latest scheduled trips'
                  : 'Amakuru y’ingendo ziheruka gutegurwa'}
              </p>

            </div>

            <Route
              size={21}
              className="text-blue-600"
            />

          </div>

          <div className="overflow-x-auto">

            <table className="w-full min-w-[650px] text-left">

              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400 dark:bg-slate-900/50">

                <tr>

                  <th className="px-5 py-4 font-semibold">
                    {text.tripRoute}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.departure}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.bus}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.status}
                  </th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">

                {recentTrips.length > 0 ? (

                  recentTrips.map((trip) => (

                    <tr
                      key={trip.id}
                      className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-3">

                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10">
                            <Route size={18} />
                          </div>

                          <span className="text-sm font-semibold">
                            {trip.origin_name || '--'}
                            {' → '}
                            {trip.destination_name || '--'}
                          </span>

                        </div>

                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(trip.departure_at, language)}
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                        {trip.bus_number || '--'}
                      </td>

                      <td className="px-5 py-4">

                        <StatusBadge
                          status={trip.status}
                          isEN={isEN}
                        />

                      </td>

                    </tr>

                  ))

                ) : (

                  <tr>

                    <td
                      colSpan={4}
                      className="px-5 py-12 text-center text-sm text-slate-500"
                    >
                      {text.noTrips}
                    </td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>

        </section>

        {/* RECENT BOOKINGS */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">

          <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">

            <div>

              <h2 className="font-bold">
                {text.recentBookings}
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isEN
                  ? 'Latest passenger bookings'
                  : 'Amakuru ya bookings ziheruka'}
              </p>

            </div>

            <Ticket
              size={21}
              className="text-blue-600"
            />

          </div>

          <div className="overflow-x-auto">

            <table className="w-full min-w-[650px] text-left">

              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400 dark:bg-slate-900/50">

                <tr>

                  <th className="px-5 py-4 font-semibold">
                    {text.passenger}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.reference}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.amount}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.status}
                  </th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">

                {recentBookings.length > 0 ? (

                  recentBookings.map((booking) => (

                    <tr
                      key={booking.id}
                      className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-3">

                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10">
                            <Users size={18} />
                          </div>

                          <span className="text-sm font-semibold">
                            {booking.passenger_name || '--'}
                          </span>

                        </div>

                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                        {booking.reference || '--'}
                      </td>

                      <td className="px-5 py-4 text-xs font-semibold">
                        {formatMoney(booking.amount)}
                      </td>

                      <td className="px-5 py-4">

                        <StatusBadge
                          status={booking.status}
                          isEN={isEN}
                        />

                      </td>

                    </tr>

                  ))

                ) : (

                  <tr>

                    <td
                      colSpan={4}
                      className="px-5 py-12 text-center text-sm text-slate-500"
                    >
                      {text.noBookings}
                    </td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>

        </section>

      </div>

      {/* AGENCY SECURITY NOTICE */}

      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1626]">

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <ShieldCheck size={23} />
        </div>

        <div>

          <h3 className="text-sm font-bold">
            {text.security}
          </h3>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {text.securityDescription}
          </p>

        </div>

        <MapPin
          size={18}
          className="ml-auto shrink-0 text-slate-400"
        />

      </div>

    </div>
  )
}

export default AgencyAdminPage
