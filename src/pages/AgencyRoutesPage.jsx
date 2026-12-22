
import { useQuery } from '@tanstack/react-query'

import {
  Link,
  useParams,
} from 'react-router'

import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BusFront,
  CalendarDays,
  Clock3,
  MapPin,
  RefreshCw,
  Route as RouteIcon,
  Wallet,
  AlertCircle,
} from 'lucide-react'

import api from '../lib/api'
import { useLanguage } from '../context/LanguageContext'

// ========================================
// HELPERS
// ========================================

function formatMoney(amount, currency = 'RWF') {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Number(amount || 0)) + ` ${currency}`
}

function formatDate(date) {
  if (!date) return 'Ntabwo yatanzwe'

  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) {
    return 'Ntabwo yatanzwe'
  }

  return parsed.toLocaleString()
}

function formatDuration(minutes, isEN) {
  const value = Number(minutes || 0)

  if (!value) return 'Ntabwo izwi'

  const hours = Math.floor(value / 60)
  const remaining = value % 60

  if (isEN) {
    return [
      hours ? `${hours}h` : '',
      remaining ? `${remaining}m` : '',
    ].filter(Boolean).join(' ')
  }

  return [
    hours ? `${hours}h` : '',
    remaining ? `${remaining}min` : '',
  ].filter(Boolean).join(' ')
}

// ========================================
// MAIN PAGE
// ========================================

export default function AgencyRoutesPage() {
  const { agencyId } = useParams()

  const { language } = useLanguage()

  const isEN = language === 'EN'

  // ======================================
  // GET AGENCY ROUTES
  // ======================================

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['public-agency-routes', agencyId],

    queryFn: async () => {
      const response = await api.get(
        `/public/agencies/${agencyId}/routes`
      )

      return response.data?.data || {}
    },

    enabled: Boolean(agencyId),

    staleTime: 30000,

    retry: 1,
  })

  const agency = data?.agency

  const routes = data?.routes || []

  // ======================================
  // LOADING
  // ======================================

  if (isLoading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">

        <div className="text-center">

          <RefreshCw
            size={30}
            className="mx-auto animate-spin text-blue-600"
          />

          <p className="mt-4 text-sm text-slate-500">
            {isEN
              ? 'Loading agency routes...'
              : 'Turimo kuzana inzira z’ikigo...'}
          </p>

        </div>

      </div>
    )
  }

  // ======================================
  // ERROR
  // ======================================

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">

        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/20">

          <AlertCircle
            size={35}
            className="mx-auto text-red-600"
          />

          <h2 className="mt-4 font-bold text-red-700 dark:text-red-300">
            {isEN
              ? 'Unable to load agency routes'
              : 'Ntibyashobotse kubona inzira z’ikigo'}
          </h2>

          <p className="mt-2 text-sm text-red-600 dark:text-red-300">
            {error?.response?.data?.message ||
              (isEN
                ? 'Please try again.'
                : 'Ongera ugerageze.')}
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white"
          >
            {isEN ? 'Try again' : 'Ongera ugerageze'}
          </button>

        </div>

      </div>
    )
  }

  // ======================================
  // PAGE
  // ======================================

  return (
    <div className="mx-auto min-h-[65vh] max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

      {/* BACK AND REFRESH */}

      <div className="flex items-center justify-between gap-3">

        <Link
          to="/ibigo"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600 dark:text-slate-300"
        >
          <ArrowLeft size={18} />

          {isEN ? 'All agencies' : 'Ibigo byose'}
        </Link>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw
            size={16}
            className={isFetching ? 'animate-spin' : ''}
          />

          {isEN ? 'Refresh' : 'Kuvugurura'}
        </button>

      </div>

      {/* AGENCY HEADER */}

      <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] sm:p-8">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <BusFront size={34} />
          </div>

          <div className="flex-1">

            <div className="flex items-center gap-2">

              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                {agency?.name}
              </h1>

              <BadgeCheck
                size={21}
                className="shrink-0 text-green-600"
              />

            </div>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {isEN
                ? 'Explore all routes and available trips from this verified agency.'
                : 'Reba inzira zose n’ingendo zitangwa n’iki kigo cyemejwe.'}
            </p>

          </div>

          <div className="rounded-xl bg-green-50 px-4 py-2 text-sm font-semibold text-green-700 dark:bg-green-500/10 dark:text-green-400">
            {isEN ? 'Verified agency' : 'Ikigo cyemejwe'}
          </div>

        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">

          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEN ? 'Active routes' : 'Inzira zikora'}
            </p>

            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
              {routes.length}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEN ? 'Upcoming trips' : 'Ingendo ziteganyijwe'}
            </p>

            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
              {routes.reduce(
                (total, route) =>
                  total + (route.trips?.length || 0),
                0
              )}
            </p>
          </div>

        </div>

      </div>

      {/* ROUTES HEADING */}

      <div className="mt-10">

        <p className="font-semibold text-blue-600">
          {isEN ? 'ROUTE NETWORK' : 'URUSOBE RW’INZIRA'}
        </p>

        <h2 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          {isEN ? 'Routes and trips' : 'Inzira n’ingendo'}
        </h2>

      </div>

      {/* EMPTY ROUTES */}

      {routes.length === 0 && (

        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">

          <RouteIcon
            size={38}
            className="mx-auto text-slate-400"
          />

          <h3 className="mt-4 font-bold text-slate-900 dark:text-white">
            {isEN
              ? 'No active routes available'
              : 'Nta nzira zikora zihari'}
          </h3>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {isEN
              ? 'This agency has not published any active routes.'
              : 'Iki kigo ntikirashyiraho inzira zikora.'}
          </p>

        </div>
      )}

      {/* ROUTE LIST */}

      <div className="mt-6 space-y-7">

        {routes.map((route) => {
          const stops = route.stops || []
          const trips = route.trips || []

          const firstStop = stops[0]
          const lastStop = stops[stops.length - 1]

          return (

            <article
              key={route.route_id}
              className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]"
            >

              {/* ROUTE HEADER */}

              <div className="border-b border-slate-100 p-5 dark:border-slate-800 sm:p-6">

                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

                  <div>

                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                      {route.route_name}
                    </h3>

                    <p className="mt-1 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                      <Clock3 size={15} />

                      {formatDuration(
                        route.estimated_duration_minutes,
                        isEN
                      )}
                    </p>

                  </div>

                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    <RouteIcon size={22} />
                  </div>

                </div>

                {/* STOPS */}

                <div className="mt-6">

                  <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">
                    {isEN ? 'Route stops' : 'Amagaraje anyuramo'}
                  </p>

                  <div className="space-y-3">

                    {stops.map((stop, index) => (

                      <div
                        key={stop.route_stop_id}
                        className="flex items-center gap-3"
                      >

                        <div className="flex flex-col items-center">

                          <div className={`flex size-8 items-center justify-center rounded-full text-xs font-bold ${
                            index === 0 ||
                            index === stops.length - 1
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}>
                            {index + 1}
                          </div>

                          {index < stops.length - 1 && (
                            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
                          )}

                        </div>

                        <div className="flex-1">

                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {stop.station_name}
                          </p>

                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {stop.city}

                            {stop.district
                              ? ` · ${stop.district}`
                              : ''}
                          </p>

                        </div>

                        {index === 0 && (
                          <span className="text-xs font-semibold text-green-600">
                            {isEN ? 'Origin' : 'Intangiriro'}
                          </span>
                        )}

                        {index === stops.length - 1 && (
                          <span className="text-xs font-semibold text-blue-600">
                            {isEN ? 'Destination' : 'Iherezo'}
                          </span>
                        )}

                      </div>

                    ))}

                  </div>

                </div>

              </div>

              {/* TRIPS */}

              <div className="space-y-4 p-5 sm:p-6">

                <div className="flex items-center justify-between">

                  <h4 className="font-bold text-slate-900 dark:text-white">
                    {isEN
                      ? 'Available departures'
                      : 'Ingendo ziteganyijwe'}
                  </h4>

                  <span className="text-xs text-slate-500">
                    {trips.length}{' '}
                    {isEN ? 'trips' : 'ingendo'}
                  </span>

                </div>

                {trips.length === 0 && (

                  <div className="rounded-xl bg-slate-50 p-5 text-center dark:bg-slate-800">

                    <CalendarDays
                      size={24}
                      className="mx-auto text-slate-400"
                    />

                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                      {isEN
                        ? 'No upcoming trips have been scheduled for this route.'
                        : 'Nta ngendo ziteganyijwe kuri iyi nzira kugeza ubu.'}
                    </p>

                  </div>

                )}

                {trips.map((trip) => {

                  const fullRouteUrl =
                    firstStop && lastStop
                      ? `/ingendo/${trip.trip_id}/intebe?boardingRouteStopId=${encodeURIComponent(firstStop.route_stop_id)}&alightingRouteStopId=${encodeURIComponent(lastStop.route_stop_id)}`
                      : null

                  const segmentPrices =
                    trip.segment_prices || []

                  return (

                    <div
                      key={trip.trip_id}
                      className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700 sm:p-5"
                    >

                      {/* BUS AND DATE */}

                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

                        <div className="flex items-center gap-3">

                          <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                            <BusFront size={21} />
                          </div>

                          <div>

                            <p className="font-bold text-slate-900 dark:text-white">
                              {trip.bus_name}
                            </p>

                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {trip.plate_number}
                              {' · '}
                              {trip.bus_type}
                            </p>

                          </div>

                        </div>

                        <div className="text-sm text-slate-600 dark:text-slate-300">

                          <div className="flex items-center gap-2">
                            <CalendarDays size={15} />
                            {formatDate(trip.departure_at)}
                          </div>

                          <p className="mt-2 text-xs text-slate-500">
                            {isEN ? 'Arrival' : 'Kugera'}:{' '}
                            {formatDate(trip.arrival_at)}
                          </p>

                        </div>

                      </div>

                      {/* FULL ROUTE FARE */}

                      <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800 sm:flex-row sm:items-center">

                        <div>

                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {isEN
                              ? 'Full route fare'
                              : 'Igiciro cy’inzira yose'}
                          </p>

                          <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                            {formatMoney(
                              trip.base_price,
                              trip.currency
                            )}
                          </p>

                        </div>

                        {fullRouteUrl && (

                          <Link
                            to={fullRouteUrl}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700"
                          >

                            {isEN
                              ? 'Book full route'
                              : 'Hitamo inzira yose'}

                            <ArrowRight size={17} />

                          </Link>

                        )}

                      </div>

                      {/* SEGMENT PRICES */}

                      <div className="mt-5">

                        <h5 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">

                          <Wallet
                            size={17}
                            className="text-blue-600"
                          />

                          {isEN
                            ? 'Prices between stops'
                            : 'Ibiciro hagati y’amagaraje'}

                        </h5>

                        {segmentPrices.length === 0 && (

                          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                            {isEN
                              ? 'Segment prices are not available for this trip.'
                              : 'Ibiciro by’ibice by’uru rugendo ntibirashyirwaho.'}
                          </p>

                        )}

                        <div className="space-y-3">

                          {segmentPrices.map((price) => {

                            const segmentUrl =
                              `/ingendo/${trip.trip_id}/intebe?boardingRouteStopId=${encodeURIComponent(price.from_route_stop_id)}&alightingRouteStopId=${encodeURIComponent(price.to_route_stop_id)}`

                            return (

                              <div
                                key={price.segment_price_id}
                                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center"
                              >

                                <div className="flex min-w-0 items-center gap-2">

                                  <MapPin
                                    size={17}
                                    className="shrink-0 text-blue-600"
                                  />

                                  <div className="min-w-0">

                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                      {price.from_station_name}
                                      {' → '}
                                      {price.to_station_name}
                                    </p>

                                    <p className="mt-1 text-xs text-slate-500">
                                      {price.from_city}
                                      {' → '}
                                      {price.to_city}
                                    </p>

                                  </div>

                                </div>

                                <div className="flex items-center justify-between gap-3 sm:justify-end">

                                  <p className="font-extrabold text-blue-600 dark:text-blue-400">
                                    {formatMoney(
                                      price.price,
                                      price.currency
                                    )}
                                  </p>

                                  <Link
                                    to={segmentUrl}
                                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
                                  >

                                    {isEN ? 'Select' : 'Hitamo'}

                                    <ArrowRight size={14} />

                                  </Link>

                                </div>

                              </div>

                            )
                          })}

                        </div>

                      </div>

                    </div>

                  )
                })}

              </div>

            </article>

          )
        })}

      </div>

    </div>
  )
}
