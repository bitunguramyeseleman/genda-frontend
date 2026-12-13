
import { useQuery } from '@tanstack/react-query'

import { Link, useSearchParams } from 'react-router'

import {
  ArrowLeft,
  ArrowRight,
  BusFront,
  CalendarDays,
  Clock3,
  MapPin,
  Search,
  Ticket,
} from 'lucide-react'

import api from '../lib/api'
import { useLanguage } from '../context/LanguageContext'

function formatDateTime(value, language) {
  if (!value) return language === 'EN' ? 'Not available yet' : 'Ntabwo iramenyekana'

  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) {
    return String(value)
  }

  return new Intl.DateTimeFormat(language === 'EN' ? 'en-US' : 'rw-RW', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed)
}

function formatPrice(amount, currency = 'RWF', language = 'KN') {
  return new Intl.NumberFormat(language === 'EN' ? 'en-US' : 'rw-RW', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount))
}

function TripsPage() {
  const { t, language } = useLanguage()
  const [searchParams] = useSearchParams()

  const originStationId =
    searchParams.get('originStationId') || ''

  const destinationStationId =
    searchParams.get('destinationStationId') || ''

  const originName =
    searchParams.get('originName') || ''

  const destinationName =
    searchParams.get('destinationName') || ''

  const date =
    searchParams.get('itariki') || ''

  const hasValidSearch =
    Boolean(originStationId) &&
    Boolean(destinationStationId) &&
    originStationId !== destinationStationId

  const tripsQuery = useQuery({
    queryKey: [
      'trips',
      'search',
      originStationId,
      destinationStationId,
      date,
    ],

    queryFn: async () => {
      const response = await api.get('/trips/search', {
        params: {
          originStationId,
          destinationStationId,
          ...(date ? { date } : {}),
        },
      })

      return response.data.data || []
    },

    enabled: hasValidSearch,
    staleTime: 30 * 1000,
    retry: 1,
  })

  const trips = tripsQuery.data || []

  return (
    <div className="mx-auto min-h-[65vh] max-w-7xl px-4 py-16 sm:px-6 lg:px-8">

      <p className="text-sm font-bold text-blue-600">
        {t('trips.eyebrow')}
      </p>

      <h1 className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
        {t('trips.title')}
      </h1>

      <p className="mt-3 text-slate-500 dark:text-slate-400">
        {t('trips.description')}
      </p>

      {hasValidSearch ? (
        <div className="mt-9">

          {/* Aho umugenzi ashaka kujya */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-[#111827] md:p-8">

            <h2 className="font-display text-xl font-bold">
              {t('trips.searchSummary')}
            </h2>

            <div className="mt-7 grid gap-4 md:grid-cols-2">

              <div className="rounded-2xl bg-blue-50 p-5 dark:bg-blue-500/10">

                <div className="flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-400">
                  <MapPin size={18} />
                  {t('trips.origin')}
                </div>

                <p className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
                  {originName}
                </p>

              </div>

              <div className="rounded-2xl bg-blue-50 p-5 dark:bg-blue-500/10">

                <div className="flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-400">
                  <MapPin size={18} />
                  {t('trips.destination')}
                </div>

                <p className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
                  {destinationName}
                </p>

              </div>

            </div>

            {date && (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">

                <CalendarDays
                  className="text-blue-600"
                  size={20}
                />

                <div>
                  <p className="text-xs text-slate-500">
                    {t('trips.date')}
                  </p>

                  <p className="mt-1 font-semibold">
                    {date}
                  </p>
                </div>

              </div>
            )}

          </div>

          {/* Loading */}
          {tripsQuery.isLoading && (
            <div className="mt-10 flex flex-col items-center py-16 text-center">

              <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-500" />

              <p className="mt-5 font-semibold">
                {t('trips.loading')}
              </p>

              <p className="mt-2 text-sm text-slate-500">
                {t('trips.wait')}
              </p>

            </div>
          )}

          {/* Error */}
          {tripsQuery.isError && (
            <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">

              <h3 className="font-bold">
                {t('trips.errorTitle')}
              </h3>

              <p className="mt-2 text-sm">
                {t('trips.errorDescription')}
              </p>

              <button
                type="button"
                onClick={() => tripsQuery.refetch()}
                className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                {t('common.retry')}
              </button>

            </div>
          )}

          {/* Results */}
          {!tripsQuery.isLoading &&
            !tripsQuery.isError &&
            trips.length > 0 && (
              <section className="mt-10">

                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

                  <div>
                    <h2 className="font-display text-2xl font-extrabold">
                      {t('trips.results')}
                    </h2>

                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      {t('trips.choose')}
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
                    {trips.length} {t('trips.found')}
                  </span>

                </div>

                <div className="grid gap-5">

                  {trips.map((trip) => (
                    <article
                      key={trip.trip_id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl dark:border-slate-800 dark:bg-[#111827] dark:hover:border-blue-700 md:p-7"
                    >

                      <div className="flex flex-wrap items-start justify-between gap-4">

                        <div>
                          <p className="text-xs font-semibold text-blue-600">
                            {t('trips.verifiedAgency')}
                          </p>

                          <h3 className="mt-2 font-display text-xl font-bold">
                            {trip.agency_name}
                          </h3>

                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            {trip.route_name}
                          </p>
                        </div>

                        <div className="rounded-xl bg-blue-50 px-4 py-3 dark:bg-blue-500/10">

                          <p className="text-xs text-blue-700 dark:text-blue-400">
                            {t('trips.price')}
                          </p>

                          <p className="mt-1 text-lg font-extrabold text-blue-700 dark:text-blue-400">
                            {formatPrice(
                              trip.base_price,
                              trip.currency,
                              language
                            )}
                          </p>

                        </div>

                      </div>

                      <div className="my-6 grid gap-5 sm:grid-cols-2">

                        <div>

                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t('trips.from')}
                          </p>

                          <div className="mt-2 flex items-center gap-2 font-semibold">
                            <MapPin
                              size={17}
                              className="text-blue-600"
                            />
                            {trip.origin_station_name}
                          </div>

                        </div>

                        <div>

                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t('trips.to')}
                          </p>

                          <div className="mt-2 flex items-center gap-2 font-semibold">
                            <MapPin
                              size={17}
                              className="text-blue-600"
                            />
                            {trip.destination_station_name}
                          </div>

                        </div>

                      </div>

                      <div className="grid gap-4 border-t border-slate-200 pt-5 dark:border-slate-700 sm:grid-cols-3">

                        <div className="flex items-center gap-3">

                          <Clock3
                            size={19}
                            className="text-blue-600"
                          />

                          <div>
                            <p className="text-xs text-slate-500">
                              {t('trips.departure')}
                            </p>

                            <p className="mt-1 text-sm font-semibold">
                              {formatDateTime(trip.departure_at, language)}
                            </p>
                          </div>

                        </div>

                        <div className="flex items-center gap-3">

                          <BusFront
                            size={19}
                            className="text-blue-600"
                          />

                          <div>
                            <p className="text-xs text-slate-500">
                              {t('trips.busType')}
                            </p>

                            <p className="mt-1 text-sm font-semibold">
                              {trip.bus_type || t('trips.busTypeUnknown')}
                            </p>
                          </div>

                        </div>

                        <div className="flex items-center gap-3">

                          <Ticket
                            size={19}
                            className="text-blue-600"
                          />

                          <div>
                            <p className="text-xs text-slate-500">
                              {t('trips.seats')}
                            </p>

                            <p className="mt-1 text-sm font-semibold">
                              {Number(trip.available_seats)}
                            </p>
                          </div>

                        </div>

                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

                        <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 dark:bg-green-500/10 dark:text-green-400">
                          {t('trips.available')}
                        </span>

                        <button
                          type="button"
                          disabled
                          title={t('trips.bookingComingSoon')}
                          className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white opacity-60"
                        >
                          {t('trips.continueBooking')}
                          <ArrowRight size={17} />
                        </button>

                      </div>

                    </article>
                  ))}

                </div>

              </section>
            )}

          {/* No trips */}
          {!tripsQuery.isLoading &&
            !tripsQuery.isError &&
            trips.length === 0 && (
              <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  <BusFront size={30} />
                </div>

                <h2 className="mt-5 font-display text-xl font-bold">
                  {t('trips.emptyTitle')}
                </h2>

                <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">
                  {t('trips.emptyDescription')}
                </p>

                <Link
                  to="/"
                  className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
                >
                  <ArrowLeft size={18} />
                  {t('trips.changeSearch')}
                </Link>

              </div>
            )}

        </div>
      ) : (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <Search size={30} />
          </div>

          <h2 className="mt-5 font-display text-xl font-bold">
            {t('trips.chooseStationsTitle')}
          </h2>

          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">
            {t('trips.chooseStationsDescription')}
          </p>

          <Link
            to="/"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            <ArrowLeft size={18} />
            {t('common.backHome')}
          </Link>

        </div>
      )}

    </div>
  )
}

export default TripsPage
