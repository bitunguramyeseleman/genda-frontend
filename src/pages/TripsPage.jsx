
import { useEffect, useMemo, useState } from 'react'

import { useQuery } from '@tanstack/react-query'

import { Link, useSearchParams } from 'react-router'

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  BusFront,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  RefreshCw,
  Route as RouteIcon,
  Search,
  Wallet,
} from 'lucide-react'

import api from '../lib/api'
import { useLanguage } from '../context/LanguageContext'

// ========================================
// HELPERS
// ========================================

function getAgencies(responseData) {
  if (Array.isArray(responseData?.data?.agencies)) {
    return responseData.data.agencies
  }

  if (Array.isArray(responseData?.data)) {
    return responseData.data
  }

  if (Array.isArray(responseData?.agencies)) {
    return responseData.agencies
  }

  if (Array.isArray(responseData)) {
    return responseData
  }

  return []
}

function formatMoney(amount, currency = 'RWF') {
  if (
    amount === null ||
    amount === undefined ||
    amount === ''
  ) {
    return 'Igiciro ntikiboneka'
  }

  return (
    new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0,
    }).format(Number(amount)) +
    ` ${currency || 'RWF'}`
  )
}

function formatDate(date, isEN) {
  if (!date) return 'Ntabwo yatanzwe'

  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) {
    return 'Ntabwo yatanzwe'
  }

  return parsed.toLocaleString(
    isEN ? 'en-US' : 'rw-RW',
    {
      dateStyle: 'medium',
      timeStyle: 'short',
    }
  )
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
    ]
      .filter(Boolean)
      .join(' ')
  }

  return [
    hours ? `${hours}h` : '',
    remaining ? `${remaining}min` : '',
  ]
    .filter(Boolean)
    .join(' ')
}

// ========================================
// AGENCY CARD
// ========================================

function AgencyChoiceCard({
  agency,
  selected,
  onSelect,
  isEN,
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(agency.id)}
      className={`group w-full rounded-2xl border p-5 text-left transition duration-200 hover:-translate-y-1 hover:shadow-lg ${
        selected
          ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-600/20 dark:bg-blue-500/10'
          : 'border-slate-200 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-blue-500/50'
      }`}
    >
      <div className="flex items-start justify-between gap-3">

        <div className="flex items-center gap-3">

          <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${
            selected
              ? 'bg-blue-600 text-white'
              : 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'
          }`}>
            <Building2 size={25} />
          </div>

          <div className="min-w-0">

            <h3 className="font-bold text-slate-900 dark:text-white">
              {agency.name}
            </h3>

            <div className="mt-1 flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400">
              <BadgeCheck size={14} />

              {isEN
                ? 'Verified agency'
                : 'Ikigo cyemejwe'}
            </div>

          </div>

        </div>

        {selected && (
          <CheckCircle2
            size={21}
            className="shrink-0 text-blue-600"
          />
        )}

      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">

        <span className="text-xs text-slate-500 dark:text-slate-400">
          {isEN
            ? 'View available trips'
            : 'Reba ingendo zihari'}
        </span>

        <ArrowRight
          size={17}
          className="text-blue-600 transition group-hover:translate-x-1"
        />

      </div>
    </button>
  )
}

// ========================================
// ROUTE STOPS
// ========================================

function RouteStops({ stops, isEN }) {
  if (!stops?.length) return null

  return (
    <div className="mt-5">

      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">
        {isEN ? 'Route stops' : 'Amagaraje anyuramo'}
      </p>

      <div className="space-y-2">

        {stops.map((stop, index) => (

          <div
            key={stop.route_stop_id}
            className="flex items-center gap-3"
          >

            <div className="flex flex-col items-center">

              <div className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${
                index === 0 ||
                index === stops.length - 1
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}>
                {index + 1}
              </div>

              {index < stops.length - 1 && (
                <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
              )}

            </div>

            <div className="flex-1">

              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {stop.station_name}
              </p>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {[
                  stop.city,
                  stop.district,
                ]
                  .filter(Boolean)
                  .join(' · ')}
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
  )
}

// ========================================
// TRIP CARD
// ========================================

function TripCard({
  trip,
  route,
  isEN,
}) {
  const stops = route.stops || []
  const segmentPrices = trip.segment_prices || []

  const firstStop = stops[0]
  const lastStop = stops[stops.length - 1]

  const fullRouteUrl =
    firstStop && lastStop
      ? `/ingendo/${trip.trip_id}/intebe?boardingRouteStopId=${encodeURIComponent(firstStop.route_stop_id)}&alightingRouteStopId=${encodeURIComponent(lastStop.route_stop_id)}`
      : null

  return (
    <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700 sm:p-5">

      {/* BUS INFORMATION */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <BusFront size={23} />
          </div>

          <div>

            <h4 className="font-bold text-slate-900 dark:text-white">
              {trip.bus_name}
            </h4>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {trip.plate_number}
              {trip.bus_type
                ? ` · ${trip.bus_type}`
                : ''}
            </p>

          </div>

        </div>

        <div className="space-y-2 text-sm">

          <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <CalendarDays
              size={16}
              className="text-blue-600"
            />

            {formatDate(trip.departure_at, isEN)}
          </p>

          <p className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <Clock3 size={16} />

            {isEN ? 'Arrival:' : 'Kugera:'}{' '}
            {formatDate(trip.arrival_at, isEN)}
          </p>

        </div>

      </div>

      {/* FULL ROUTE BOOKING */}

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

        {fullRouteUrl ? (

          <Link
            to={fullRouteUrl}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
          >
            {isEN
              ? 'Book full route'
              : 'Hitamo inzira yose'}

            <ArrowRight size={17} />
          </Link>

        ) : (

          <span className="text-xs text-amber-600">
            {isEN
              ? 'Route stops unavailable'
              : 'Amagaraje ntiyabonetse'}
          </span>

        )}

      </div>

      {/* SEGMENT FARES */}

      <div className="mt-5">

        <h5 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Wallet
            size={17}
            className="text-blue-600"
          />

          {isEN
            ? 'Prices between stations'
            : 'Ibiciro hagati y’amagaraje'}
        </h5>

        {segmentPrices.length === 0 && (

          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
            {isEN
              ? 'Segment prices are not available for this trip.'
              : 'Ibiciro by’ibice by’uru rugendo ntibirashyirwaho.'}
          </p>

        )}

        <div className="space-y-2">

          {segmentPrices.map((price) => {

            const segmentUrl =
              `/ingendo/${trip.trip_id}/intebe?boardingRouteStopId=${encodeURIComponent(price.from_route_stop_id)}&alightingRouteStopId=${encodeURIComponent(price.to_route_stop_id)}`

            return (

              <div
                key={price.segment_price_id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center"
              >

                <div className="flex min-w-0 items-start gap-2">

                  <MapPin
                    size={17}
                    className="mt-0.5 shrink-0 text-blue-600"
                  />

                  <div className="min-w-0">

                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {price.from_station_name}
                      {' → '}
                      {price.to_station_name}
                    </p>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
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
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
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
}

// ========================================
// MAIN TRIPS PAGE
// ========================================

export default function TripsPage() {
  const { language } = useLanguage()

  const isEN = language === 'EN'
  const [searchParams, setSearchParams] = useSearchParams()

  const queryOriginId = searchParams.get('originStationId') || ''
  const queryDestinationId = searchParams.get('destinationStationId') || ''
  const queryDate = searchParams.get('date') || searchParams.get('itariki') || ''

  const [originStationId, setOriginStationId] = useState(queryOriginId)
  const [destinationStationId, setDestinationStationId] = useState(queryDestinationId)
  const [travelDate, setTravelDate] = useState(queryDate)
  const [searchSubmitted, setSearchSubmitted] = useState(
    Boolean(queryOriginId && queryDestinationId)
  )
  const [searchError, setSearchError] = useState('')

  const [selectedAgencyId, setSelectedAgencyId] =
    useState('')

  const [agencySearch, setAgencySearch] =
    useState('')

  // Keep the search form in sync when a passenger arrives from the homepage.
  useEffect(() => {
    setOriginStationId(queryOriginId)
    setDestinationStationId(queryDestinationId)
    setTravelDate(queryDate)
    setSearchSubmitted(Boolean(queryOriginId && queryDestinationId))
    setSearchError('')
  }, [queryOriginId, queryDestinationId, queryDate])

  // ======================================
  // GET ACTIVE STATIONS FOR SEARCH
  // ======================================

  const stationsQuery = useQuery({
    queryKey: ['trip-search-stations'],
    queryFn: async () => {
      const response = await api.get('/stations')
      return Array.isArray(response.data?.data)
        ? response.data.data
        : []
    },
    staleTime: 60000,
    retry: 1,
  })

  const stations = stationsQuery.data || []

  // ======================================
  // SEARCH AVAILABLE TRIPS AND FARES
  // The API calculates each fare from the selected boarding/alighting stops.
  // ======================================

  const searchTripsQuery = useQuery({
    queryKey: [
      'passenger-trip-search',
      originStationId,
      destinationStationId,
      travelDate,
    ],
    queryFn: async () => {
      const params = {
        originStationId,
        destinationStationId,
      }
      if (travelDate) params.date = travelDate

      const response = await api.get('/trips/search', { params })
      return Array.isArray(response.data?.data)
        ? response.data.data
        : []
    },
    enabled: Boolean(
      searchSubmitted &&
      originStationId &&
      destinationStationId &&
      originStationId !== destinationStationId
    ),
    retry: 1,
  })

  const searchTrips = searchTripsQuery.data || []

  const today = new Date()
  const minTravelDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  function handleTripSearch(event) {
    event.preventDefault()
    setSearchError('')

    if (!originStationId || !destinationStationId) {
      setSearchError(isEN
        ? 'Choose both your departure and destination stations.'
        : 'Hitamo aho uva n’aho ujya.')
      return
    }

    if (originStationId === destinationStationId) {
      setSearchError(isEN
        ? 'Departure and destination must be different.'
        : 'Aho uva n’aho ujya ntibigomba kuba ari hamwe.')
      return
    }

    const nextParams = new URLSearchParams()
    nextParams.set('originStationId', originStationId)
    nextParams.set('destinationStationId', destinationStationId)
    if (travelDate) nextParams.set('date', travelDate)

    setSearchSubmitted(true)
    setSearchParams(nextParams)
  }

  // ======================================
  // GET VERIFIED AGENCIES
  // ======================================

  const {
    data: agencies = [],
    isLoading: agenciesLoading,
    isError: agenciesError,
    error: agenciesErrorData,
    refetch: refetchAgencies,
    isFetching: agenciesFetching,
  } = useQuery({
    queryKey: ['public-agencies'],

    queryFn: async () => {
      const response = await api.get('/public/agencies')

      return getAgencies(response.data).filter(
        (agency) =>
          String(agency.status || '').toLowerCase() === 'approved'
      )
    },

    staleTime: 30000,

    retry: 1,
  })

  // ======================================
  // SEARCH AGENCIES
  // ======================================

  const filteredAgencies = useMemo(() => {
    const keyword = agencySearch.trim().toLowerCase()

    if (!keyword) return agencies

    return agencies.filter((agency) =>
      String(agency.name || '')
        .toLowerCase()
        .includes(keyword)
    )
  }, [agencies, agencySearch])

  const selectedAgency = agencies.find(
    (agency) => agency.id === selectedAgencyId
  )

  // ======================================
  // GET SELECTED AGENCY TRIPS
  // ======================================

  const {
    data: agencyData,
    isLoading: tripsLoading,
    isError: tripsError,
    error: tripsErrorData,
    refetch: refetchTrips,
    isFetching: tripsFetching,
  } = useQuery({
    queryKey: [
      'public-agency-routes',
      selectedAgencyId,
    ],

    queryFn: async () => {
      const response = await api.get(
        `/public/agencies/${selectedAgencyId}/routes`
      )

      return response.data?.data || {}
    },

    enabled: Boolean(selectedAgencyId),

    staleTime: 30000,

    retry: 1,
  })

  const routes = agencyData?.routes || []

  const totalTrips = routes.reduce(
    (total, route) =>
      total + (route.trips?.length || 0),
    0
  )

  // ======================================
  // SELECT AN AGENCY
  // ======================================

  function handleSelectAgency(agencyId) {
    setSelectedAgencyId(agencyId)
  }

  function handleChangeAgency() {
    setSelectedAgencyId('')
    setAgencySearch('')
  }

  // ======================================
  // PAGE
  // ======================================

  return (
    <div className="mx-auto min-h-[65vh] max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

      {/* PAGE HEADER */}

      <div className="max-w-3xl">

        <p className="font-semibold text-blue-600">
          {isEN ? 'FIND A TRIP' : 'SHAKA URUGENDO'}
        </p>

        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white md:text-4xl">
          {isEN
            ? 'Available trips'
            : 'Ingendo zihari'}
        </h1>

        <p className="mt-4 leading-7 text-slate-500 dark:text-slate-400">
          {isEN
            ? 'Search by your departure and destination to see the fare for your exact journey, or browse verified agencies below.'
            : 'Shakisha ukoresheje aho uva n’aho ujya kugira ngo ubone igiciro nyacyo, cyangwa urebe ibigo byemejwe biri hasi.'}
        </p>

      </div>

      {/* ==================================
          PASSENGER SEARCH BY STATIONS
      ================================== */}

      <section className="mt-8 rounded-3xl border border-blue-100 bg-white p-5 shadow-sm dark:border-blue-500/20 dark:bg-[#111827] sm:p-6">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-wide text-blue-600">
            {isEN ? 'SEARCH BY DESTINATION' : 'SHAKISHA UKURIKIJE AHO UJYA'}
          </p>
          <h2 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
            {isEN ? 'Where are you travelling?' : 'Urashaka kujya he?'}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isEN
              ? 'Choose your departure and destination. The fare will match the exact part of the trip.'
              : 'Hitamo aho uva n’aho ujya. Igiciro kizabarwa hakurikijwe igice cy’urugendo ushaka gukora.'}
          </p>
        </div>

        <form onSubmit={handleTripSearch} className="grid gap-4 md:grid-cols-[1fr_1fr_190px_auto] md:items-end">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              {isEN ? 'Departure station' : 'Aho uva'}
            </label>
            <select
              value={originStationId}
              onChange={(event) => {
                setOriginStationId(event.target.value)
                setSearchSubmitted(false)
              }}
              required
              disabled={stationsQuery.isLoading || stationsQuery.isError}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">{isEN ? 'Select departure' : 'Hitamo aho uva'}</option>
              {stations.map((station) => (
                <option key={station.id} value={station.id}>
                  {station.name}{station.city ? ` — ${station.city}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              {isEN ? 'Destination station' : 'Aho ujya'}
            </label>
            <select
              value={destinationStationId}
              onChange={(event) => {
                setDestinationStationId(event.target.value)
                setSearchSubmitted(false)
              }}
              required
              disabled={stationsQuery.isLoading || stationsQuery.isError}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">{isEN ? 'Select destination' : 'Hitamo aho ujya'}</option>
              {stations.map((station) => (
                <option key={station.id} value={station.id}>
                  {station.name}{station.city ? ` — ${station.city}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
              {isEN ? 'Travel date' : 'Itariki y’urugendo'}
            </label>
            <input
              type="date"
              min={minTravelDate}
              value={travelDate}
              onChange={(event) => {
                setTravelDate(event.target.value)
                setSearchSubmitted(false)
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={stationsQuery.isLoading || stationsQuery.isError}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Search size={17} />
            {isEN ? 'Find trips' : 'Shaka ingendo'}
          </button>
        </form>

        {stationsQuery.isLoading && (
          <p className="mt-3 text-sm text-slate-500">{isEN ? 'Loading stations...' : 'Turimo kuzana amagaraje...'}</p>
        )}
        {stationsQuery.isError && (
          <p className="mt-3 text-sm text-red-600">{isEN ? 'Unable to load stations.' : 'Ntibyashobotse kuzana amagaraje.'}</p>
        )}
        {searchError && (
          <p className="mt-3 text-sm font-semibold text-red-600">{searchError}</p>
        )}

        {searchSubmitted && (
          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-slate-900 dark:text-white">
                {isEN ? 'Matching trips and ticket prices' : 'Ingendo zihuye n’aho ugiye n’ibiciro by’amatike'}
              </h3>
              <span className="text-xs font-semibold text-slate-500">
                {searchTrips.length} {isEN ? 'results' : 'byabonetse'}
              </span>
            </div>

            {searchTripsQuery.isLoading && (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
                <RefreshCw size={17} className="animate-spin" />
                {isEN ? 'Searching trips...' : 'Turimo gushaka ingendo...'}
              </div>
            )}

            {searchTripsQuery.isError && (
              <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/20 dark:text-red-300">
                {searchTripsQuery.error?.response?.data?.message || (isEN ? 'Could not search trips.' : 'Ntibyashobotse gushaka ingendo.')}
                <button type="button" onClick={() => searchTripsQuery.refetch()} className="ml-2 font-bold underline">
                  {isEN ? 'Retry' : 'Ongera'}
                </button>
              </div>
            )}

            {!searchTripsQuery.isLoading && !searchTripsQuery.isError && searchTrips.length === 0 && (
              <div className="mt-4 rounded-xl bg-slate-50 p-5 text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                {isEN
                  ? 'No trips were found for these stations and date. Try another date or destination.'
                  : 'Nta rugendo rubonetse kuri aya magaraje n’iyi tariki. Gerageza indi tariki cyangwa ahandi ujya.'}
              </div>
            )}

            <div className="mt-4 space-y-3">
              {searchTrips.map((trip) => {
                const seatUrl = `/ingendo/${trip.trip_id}/intebe?boardingRouteStopId=${encodeURIComponent(trip.boarding_route_stop_id)}&alightingRouteStopId=${encodeURIComponent(trip.alighting_route_stop_id)}`

                return (
                  <article key={trip.trip_id} className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-700 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-extrabold text-slate-900 dark:text-white">{trip.origin_station_name} → {trip.destination_station_name}</h4>
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">{trip.agency_name}</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {trip.bus_name} · {trip.plate_number} · {formatDate(trip.departure_at, isEN)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {isEN ? 'Arrival' : 'Kugera'}: {formatDate(trip.arrival_at, isEN)}
                        {' · '}
                        {trip.available_seats} / {trip.total_seats} {isEN ? 'seats available' : 'imyanya iboneka'}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                      <div className="text-right">
                        <p className="text-xs text-slate-500">{isEN ? 'Your fare' : 'Igiciro cyawe'}</p>
                        <p className="text-xl font-extrabold text-blue-700 dark:text-blue-300">{formatMoney(trip.fare, trip.currency)}</p>
                      </div>
                      <Link to={seatUrl} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white hover:bg-blue-700">
                        {isEN ? 'Choose seat' : 'Hitamo intebe'}
                        <ArrowRight size={15} />
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        )}
      </section>

      {/* ==================================
          BROWSE AGENCIES
      ================================== */}

      {!selectedAgencyId && (

        <section className="mt-10">

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

            <div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {isEN
                  ? 'Choose a bus agency'
                  : 'Hitamo ikigo cy’imodoka'}
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {isEN
                  ? 'Select one agency to view its available trips.'
                  : 'Hitamo ikigo kimwe kugira ngo ubone ingendo gifite.'}
              </p>

            </div>

            <button
              type="button"
              onClick={() => refetchAgencies()}
              disabled={agenciesFetching}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >

              <RefreshCw
                size={16}
                className={
                  agenciesFetching
                    ? 'animate-spin'
                    : ''
                }
              />

              {isEN ? 'Refresh' : 'Kuvugurura'}

            </button>

          </div>

          {/* AGENCY SEARCH */}

          {!agenciesLoading &&
            !agenciesError &&
            agencies.length > 0 && (

              <div className="relative mt-6">

                <Search
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  value={agencySearch}
                  onChange={(event) =>
                    setAgencySearch(event.target.value)
                  }
                  placeholder={
                    isEN
                      ? 'Search bus agency...'
                      : 'Shakisha ikigo cy’imodoka...'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#111827] dark:text-white"
                />

              </div>
            )}

          {/* AGENCIES LOADING */}

          {agenciesLoading && (

            <div className="mt-8 rounded-2xl border border-slate-200 bg-white py-16 text-center dark:border-slate-800 dark:bg-[#111827]">

              <RefreshCw
                size={28}
                className="mx-auto animate-spin text-blue-600"
              />

              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {isEN
                  ? 'Loading verified agencies...'
                  : 'Turimo kuzana ibigo byemejwe...'}
              </p>

            </div>
          )}

          {/* AGENCIES ERROR */}

          {agenciesError && (

            <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/20">

              <AlertCircle
                size={28}
                className="text-red-600"
              />

              <h3 className="mt-3 font-bold text-red-700 dark:text-red-300">
                {isEN
                  ? 'Unable to load agencies'
                  : 'Ntibyashobotse kubona ibigo'}
              </h3>

              <p className="mt-2 text-sm text-red-600 dark:text-red-300">
                {agenciesErrorData?.response?.data?.message ||
                  (isEN
                    ? 'Please try again.'
                    : 'Ongera ugerageze.')}
              </p>

              <button
                type="button"
                onClick={() => refetchAgencies()}
                className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white"
              >
                {isEN ? 'Try again' : 'Ongera ugerageze'}
              </button>

            </div>
          )}

          {/* NO AGENCIES */}

          {!agenciesLoading &&
            !agenciesError &&
            filteredAgencies.length === 0 && (

              <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">

                <Building2
                  size={38}
                  className="mx-auto text-slate-400"
                />

                <h3 className="mt-4 font-bold text-slate-900 dark:text-white">
                  {agencySearch
                    ? (
                        isEN
                          ? 'No matching agencies'
                          : 'Nta bigo bihuye n’icyo washakishije'
                      )
                    : (
                        isEN
                          ? 'No verified agencies available'
                          : 'Nta bigo byemejwe bihari'
                      )}
                </h3>

                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {isEN
                    ? 'Verified agencies will appear here.'
                    : 'Ibigo byemejwe bizagaragara hano.'}
                </p>

              </div>
            )}

          {/* AGENCY GRID */}

          {!agenciesLoading &&
            !agenciesError &&
            filteredAgencies.length > 0 && (

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {filteredAgencies.map((agency) => (

                  <AgencyChoiceCard
                    key={agency.id}
                    agency={agency}
                    selected={selectedAgencyId === agency.id}
                    onSelect={handleSelectAgency}
                    isEN={isEN}
                  />

                ))}

              </div>
            )}

          <div className="mt-8 flex items-center justify-center gap-2 text-center text-xs text-slate-500 dark:text-slate-400">

            <BadgeCheck
              size={16}
              className="text-green-600"
            />

            {isEN
              ? 'Only verified GendaCom agencies are displayed.'
              : 'Hano hagaragara ibigo byemejwe na GendaCom gusa.'}

          </div>

        </section>
      )}

      {/* ==================================
          SELECTED AGENCY TRIPS
      ================================== */}

      {selectedAgencyId && (

        <section className="mt-10">

          {/* SELECTED AGENCY HEADER */}

          <div className="rounded-3xl border border-blue-100 bg-blue-50 p-5 dark:border-blue-900/40 dark:bg-blue-950/20 sm:p-6">

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

              <div className="flex items-center gap-3">

                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <Building2 size={24} />
                </div>

                <div>

                  <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {isEN
                      ? 'SELECTED AGENCY'
                      : 'IKIGO WAHISEMO'}
                  </p>

                  <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                    {selectedAgency?.name || 'Agency'}
                  </h2>

                  <div className="mt-1 flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                    <BadgeCheck size={14} />

                    {isEN
                      ? 'Verified agency'
                      : 'Ikigo cyemejwe'}
                  </div>

                </div>

              </div>

              <button
                type="button"
                onClick={handleChangeAgency}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-100 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-blue-950"
              >

                <ArrowLeft size={16} />

                {isEN
                  ? 'Change agency'
                  : 'Hindura ikigo'}

              </button>

            </div>

            {!tripsLoading &&
              !tripsError && (

                <div className="mt-5 grid grid-cols-2 gap-3">

                  <div className="rounded-xl bg-white p-4 dark:bg-slate-900">

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isEN
                        ? 'Active routes'
                        : 'Inzira zikora'}
                    </p>

                    <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                      {routes.length}
                    </p>

                  </div>

                  <div className="rounded-xl bg-white p-4 dark:bg-slate-900">

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isEN
                        ? 'Available trips'
                        : 'Ingendo zihari'}
                    </p>

                    <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                      {totalTrips}
                    </p>

                  </div>

                </div>
              )}

          </div>

          {/* TRIPS LOADING */}

          {tripsLoading && (

            <div className="mt-8 rounded-2xl border border-slate-200 bg-white py-16 text-center dark:border-slate-800 dark:bg-[#111827]">

              <RefreshCw
                size={28}
                className="mx-auto animate-spin text-blue-600"
              />

              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {isEN
                  ? 'Loading this agency’s routes and trips...'
                  : 'Turimo kuzana inzira n’ingendo z’iki kigo...'}
              </p>

            </div>
          )}

          {/* TRIPS ERROR */}

          {tripsError && (

            <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/20">

              <AlertCircle
                size={28}
                className="text-red-600"
              />

              <h3 className="mt-3 font-bold text-red-700 dark:text-red-300">
                {isEN
                  ? 'Unable to load agency trips'
                  : 'Ntibyashobotse kubona ingendo z’iki kigo'}
              </h3>

              <p className="mt-2 text-sm text-red-600 dark:text-red-300">
                {tripsErrorData?.response?.data?.message ||
                  (isEN
                    ? 'Please try again.'
                    : 'Ongera ugerageze.')}
              </p>

              <button
                type="button"
                onClick={() => refetchTrips()}
                className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white"
              >
                {isEN ? 'Try again' : 'Ongera ugerageze'}
              </button>

            </div>
          )}

          {/* NO ROUTES */}

          {!tripsLoading &&
            !tripsError &&
            routes.length === 0 && (

              <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">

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

          {/* ROUTES AND TRIPS */}

          {!tripsLoading &&
            !tripsError &&
            routes.length > 0 && (

              <div className="mt-8 space-y-7">

                {routes.map((route) => {

                  const stops = route.stops || []
                  const trips = route.trips || []

                  return (

                    <article
                      key={route.route_id}
                      className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]"
                    >

                      {/* ROUTE HEADER */}

                      <div className="border-b border-slate-100 p-5 dark:border-slate-800 sm:p-6">

                        <div className="flex items-start justify-between gap-3">

                          <div>

                            <p className="text-xs font-bold uppercase tracking-wide text-blue-600">
                              {isEN
                                ? 'ROUTE'
                                : 'INZIRA'}
                            </p>

                            <h3 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
                              {route.route_name}
                            </h3>

                            <p className="mt-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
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

                        <RouteStops
                          stops={stops}
                          isEN={isEN}
                        />

                      </div>

                      {/* ROUTE TRIPS */}

                      <div className="space-y-4 p-5 sm:p-6">

                        <div className="flex items-center justify-between gap-3">

                          <h4 className="font-bold text-slate-900 dark:text-white">
                            {isEN
                              ? 'Available departures'
                              : 'Ingendo zihari'}
                          </h4>

                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
                            {trips.length}{' '}
                            {isEN
                              ? 'Trips'
                              : 'Ingendo'}
                          </span>

                        </div>

                        {trips.length === 0 && (

                          <div className="rounded-xl bg-slate-50 p-5 text-center dark:bg-slate-800">

                            <CalendarDays
                              size={25}
                              className="mx-auto text-slate-400"
                            />

                            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                              {isEN
                                ? 'No upcoming trips have been scheduled for this route.'
                                : 'Nta ngendo ziteganyijwe kuri iyi nzira kugeza ubu.'}
                            </p>

                          </div>
                        )}

                        {trips.map((trip) => (

                          <TripCard
                            key={trip.trip_id}
                            trip={trip}
                            route={route}
                            isEN={isEN}
                          />

                        ))}

                      </div>

                    </article>
                  )
                })}

              </div>
            )}

        </section>
      )}

    </div>
  )
}
