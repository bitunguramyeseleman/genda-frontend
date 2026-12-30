import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { AlertCircle, ArrowLeft, ArrowRight, BadgeCheck, Building2, BusFront, CalendarDays, CheckCircle2, Clock3, MapPin, RefreshCw, Route as RouteIcon, Search, Wallet } from 'lucide-react'
import api from '../lib/api'
import { useLanguage } from '../context/LanguageContext'
import TripsHeader from '../components/TripsHeader'

const card = 'rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]'
const muted = 'text-sm text-slate-500 dark:text-slate-400'
const primary = 'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700'

const list = (value) => (Array.isArray(value) ? value : [])
const pad = (n) => String(n).padStart(2, '0')
const getAgencies = (d) => [d?.data?.agencies, d?.data, d?.agencies, d].find(Array.isArray) || []

function formatMoney(amount, currency, isEN) {
  if (amount === null || amount === undefined || amount === '') return isEN ? 'Price unavailable' : 'Igiciro ntikiboneka'
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Number(amount))} ${currency || 'RWF'}`
}

function formatDate(date, isEN) {
  const parsed = new Date(date || NaN)
  if (Number.isNaN(parsed.getTime())) return isEN ? 'Not provided' : 'Ntabwo yatanzwe'
  return parsed.toLocaleString(isEN ? 'en-US' : 'rw-RW', { dateStyle: 'medium', timeStyle: 'short' })
}

function formatDuration(minutes, isEN) {
  const value = Number(minutes || 0)
  if (!value) return isEN ? 'Unknown' : 'Ntabwo izwi'
  const h = Math.floor(value / 60)
  const m = value % 60
  return [h ? `${h}h` : '', m ? `${m}${isEN ? 'm' : 'min'}` : ''].filter(Boolean).join(' ')
}

const seatUrl = (tripId, from, to) =>
  `/ingendo/${tripId}/intebe?boardingRouteStopId=${encodeURIComponent(from)}&alightingRouteStopId=${encodeURIComponent(to)}`

// Loading, error and empty states
function Notice({ icon: Icon, spin, title, text, action, actionLabel }) {
  return (
    <div className={`${card} mt-6 px-6 py-12 text-center`}>
      <Icon size={32} className={`mx-auto text-blue-600 ${spin ? 'animate-spin' : ''}`} />
      {title && <h3 className="mt-3 font-bold">{title}</h3>}
      {text && <p className={`mt-2 ${muted}`}>{text}</p>}
      {action && <button type="button" onClick={() => action()} className={`${primary} mt-4`}>{actionLabel}</button>}
    </div>
  )
}

function RouteStops({ stops, t }) {
  if (!stops.length) return null
  return (
    <div className="mt-5 space-y-3">
      <p className="text-xs font-bold uppercase text-slate-400">{t('Route stops', 'Amagaraje anyuramo')}</p>
      {stops.map((stop, i) => (
        <div key={stop.route_stop_id} className="flex items-center gap-3">
          <span className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${i === 0 || i === stops.length - 1 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{i + 1}</span>
          <div className="flex-1">
            <p className="text-sm font-semibold">{stop.station_name}</p>
            <p className="text-xs text-slate-500">{[stop.city, stop.district].filter(Boolean).join(' · ')}</p>
          </div>
          {i === 0 && <span className="text-xs font-semibold text-green-600">{t('Origin', 'Intangiriro')}</span>}
          {i === stops.length - 1 && <span className="text-xs font-semibold text-blue-600">{t('Destination', 'Iherezo')}</span>}
        </div>
      ))}
    </div>
  )
}

function TripCard({ trip, stops, isEN, t }) {
  const prices = trip.segment_prices || []
  const first = stops[0]
  const last = stops[stops.length - 1]
  return (
    <div className="gc-rise rounded-2xl border border-slate-200 p-4 dark:border-slate-700 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <BusFront size={28} className="text-blue-600" />
          <div>
            <h4 className="font-bold">{trip.bus_name}</h4>
            <p className="text-xs text-slate-500">{trip.plate_number}{trip.bus_type ? ` · ${trip.bus_type}` : ''}</p>
          </div>
        </div>
        <div className={`space-y-2 ${muted}`}>
          <p className="flex items-center gap-2"><CalendarDays size={16} className="text-blue-600" />{formatDate(trip.departure_at, isEN)}</p>
          <p className="flex items-center gap-2"><Clock3 size={16} />{t('Arrival:', 'Kugera:')} {formatDate(trip.arrival_at, isEN)}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs text-slate-500">{t('Full route fare', 'Igiciro cy’inzira yose')}</p>
          <p className="text-xl font-extrabold">{formatMoney(trip.base_price, trip.currency, isEN)}</p>
        </div>
        {first
          ? <Link to={seatUrl(trip.trip_id, first.route_stop_id, last.route_stop_id)} className={primary}>{t('Book full route', 'Hitamo inzira yose')}<ArrowRight size={17} /></Link>
          : <span className="text-xs text-amber-600">{t('Route stops unavailable', 'Amagaraje ntiyabonetse')}</span>}
      </div>

      <h5 className="mb-3 mt-5 flex items-center gap-2 text-sm font-bold"><Wallet size={17} className="text-blue-600" />{t('Prices between stations', 'Ibiciro hagati y’amagaraje')}</h5>
      {!prices.length && <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">{t('Segment prices are not available for this trip.', 'Ibiciro by’ibice by’uru rugendo ntibirashyirwaho.')}</p>}
      <div className="space-y-2">
        {prices.map((p) => (
          <div key={p.segment_price_id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2">
              <MapPin size={17} className="mt-0.5 shrink-0 text-blue-600" />
              <div>
                <p className="text-sm font-semibold">{p.from_station_name} → {p.to_station_name}</p>
                <p className="text-xs text-slate-500">{p.from_city} → {p.to_city}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="font-extrabold text-blue-600">{formatMoney(p.price, p.currency, isEN)}</p>
              <Link to={seatUrl(trip.trip_id, p.from_route_stop_id, p.to_route_stop_id)} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold hover:text-blue-600 dark:bg-slate-800">{t('Select', 'Hitamo')}<ArrowRight size={14} /></Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function TripsPage() {
  const { language } = useLanguage()
  const isEN = language === 'EN'
  const t = (en, rw) => (isEN ? en : rw)
  const [searchParams, setSearchParams] = useSearchParams()

  const qOrigin = searchParams.get('originStationId') || ''
  const qDestination = searchParams.get('destinationStationId') || ''
  const qDate = searchParams.get('date') || searchParams.get('itariki') || ''
  const qTime = searchParams.get('time') || ''

  const [originStationId, setOriginStationId] = useState(qOrigin)
  const [destinationStationId, setDestinationStationId] = useState(qDestination)
  const [travelDate, setTravelDate] = useState(qDate)
  const [travelTime, setTravelTime] = useState(qTime)
  const [searchSubmitted, setSearchSubmitted] = useState(Boolean(qOrigin && qDestination))
  const [searchError, setSearchError] = useState('')
  const [selectedAgencyId, setSelectedAgencyId] = useState('')
  const [agencySearch, setAgencySearch] = useState('')

  // Keep the form in sync when a passenger arrives from the homepage
  useEffect(() => {
    setOriginStationId(qOrigin)
    setDestinationStationId(qDestination)
    setTravelDate(qDate)
    setTravelTime(qTime)
    setSearchSubmitted(Boolean(qOrigin && qDestination))
    setSearchError('')
  }, [qOrigin, qDestination, qDate, qTime])

  const stationsQuery = useQuery({
    queryKey: ['trip-search-stations'],
    queryFn: async () => list((await api.get('/stations')).data?.data),
    staleTime: 60000,
    retry: 1,
  })

  const search = useQuery({
    queryKey: ['passenger-trip-search', originStationId, destinationStationId, travelDate],
    queryFn: async () => {
      const params = { originStationId, destinationStationId }
      if (travelDate) params.date = travelDate
      return list((await api.get('/trips/search', { params })).data?.data)
    },
    enabled: Boolean(searchSubmitted && originStationId && destinationStationId && originStationId !== destinationStationId),
    retry: 1,
  })

  // Show trips leaving at the chosen time or later
  const results = (search.data || []).filter((trip) => {
    if (!travelTime) return true
    const d = new Date(trip.departure_at)
    return `${pad(d.getHours())}:${pad(d.getMinutes())}` >= travelTime
  })

  const agenciesQuery = useQuery({
    queryKey: ['public-agencies'],
    queryFn: async () => getAgencies((await api.get('/public/agencies')).data)
      .filter((a) => String(a.status || '').toLowerCase() === 'approved'),
    staleTime: 30000,
    retry: 1,
  })

  const routesQuery = useQuery({
    queryKey: ['public-agency-routes', selectedAgencyId],
    queryFn: async () => (await api.get(`/public/agencies/${selectedAgencyId}/routes`)).data?.data || {},
    enabled: Boolean(selectedAgencyId),
    staleTime: 30000,
    retry: 1,
  })

  const agencies = agenciesQuery.data || []
  const keyword = agencySearch.trim().toLowerCase()
  const filtered = agencies.filter((a) => String(a.name || '').toLowerCase().includes(keyword))
  const selected = agencies.find((a) => a.id === selectedAgencyId)
  const routes = routesQuery.data?.routes || []
  const totalTrips = routes.reduce((sum, r) => sum + (r.trips?.length || 0), 0)

  const today = new Date()
  const minDate = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`

  // Changing any field hides old results until the next search
  const change = (setter) => (value) => {
    setter(value)
    setSearchSubmitted(false)
    setSearchError('')
  }

  function handleTripSearch(event) {
    event.preventDefault()
    setSearchError('')
    if (!originStationId || !destinationStationId) {
      setSearchError(t('Choose both your departure and destination stations.', 'Hitamo aho uva n’aho ujya.'))
      return
    }
    if (originStationId === destinationStationId) {
      setSearchError(t('Departure and destination must be different.', 'Aho uva n’aho ujya ntibigomba kuba ari hamwe.'))
      return
    }
    const next = new URLSearchParams({ originStationId, destinationStationId })
    if (travelDate) next.set('date', travelDate)
    if (travelTime) next.set('time', travelTime)
    setSearchSubmitted(true)
    setSearchParams(next)
  }

  return (
    <div className="mx-auto min-h-[65vh] max-w-7xl px-4 py-6 text-slate-900 dark:text-white sm:px-6 lg:px-8">
      <TripsHeader
        isEN={isEN}
        stations={stationsQuery.data || []}
        disabled={stationsQuery.isLoading || stationsQuery.isError}
        onSubmit={handleTripSearch}
        originStationId={originStationId}
        setOrigin={change(setOriginStationId)}
        destinationStationId={destinationStationId}
        setDestination={change(setDestinationStationId)}
        travelDate={travelDate}
        setDate={change(setTravelDate)}
        minDate={minDate}
        travelTime={travelTime}
        setTime={change(setTravelTime)}
      />

      {/* SEARCH RESULTS */}
      <section className="mt-12">
        {stationsQuery.isLoading && <p className={`text-center ${muted}`}>{t('Loading stations...', 'Turimo kuzana amagaraje...')}</p>}
        {stationsQuery.isError && <p className="text-center text-sm text-red-600">{t('Unable to load stations.', 'Ntibyashobotse kuzana amagaraje.')}</p>}
        {searchError && <p role="alert" className="text-center text-sm font-semibold text-red-600">{searchError}</p>}

        {searchSubmitted && (
          <>
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="text-xl font-extrabold">{t('Matching trips and ticket prices', 'Ingendo zihuye n’aho ugiye n’ibiciro by’amatike')}</h2>
              <span className={muted}>{results.length} {t('results', 'byabonetse')}</span>
            </div>
            {search.isLoading && <Notice icon={RefreshCw} spin text={t('Searching trips...', 'Turimo gushaka ingendo...')} />}
            {search.isError && <Notice icon={AlertCircle} text={search.error?.response?.data?.message || t('Could not search trips.', 'Ntibyashobotse gushaka ingendo.')} action={search.refetch} actionLabel={t('Retry', 'Ongera')} />}
            {!search.isLoading && !search.isError && !results.length && <Notice icon={BusFront} text={t('No trips were found. Try another date, time or destination.', 'Nta rugendo rubonetse. Gerageza indi tariki, isaha cyangwa ahandi ujya.')} />}
            <div className="mt-4 space-y-3">
              {results.map((trip, i) => (
                <article key={trip.trip_id} style={{ animationDelay: `${i * 80}ms` }} className={`${card} gc-rise flex flex-col justify-between gap-4 p-5 transition-shadow hover:shadow-lg hover:shadow-blue-600/10 sm:flex-row sm:items-center`}>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold">{trip.origin_station_name} → {trip.destination_station_name}</h3>
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">{trip.agency_name}</span>
                    </div>
                    <p className={`mt-1 ${muted}`}>{trip.bus_name} · {trip.plate_number} · {formatDate(trip.departure_at, isEN)}</p>
                    <p className="mt-1 text-xs text-slate-500">{t('Arrival', 'Kugera')}: {formatDate(trip.arrival_at, isEN)} · {trip.available_seats} / {trip.total_seats} {t('seats available', 'imyanya iboneka')}</p>
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-4">
                    <div className="text-right">
                      <p className="text-xs text-slate-500">{t('Your fare', 'Igiciro cyawe')}</p>
                      <p className="text-xl font-extrabold text-blue-600">{formatMoney(trip.fare, trip.currency, isEN)}</p>
                    </div>
                    <Link to={seatUrl(trip.trip_id, trip.boarding_route_stop_id, trip.alighting_route_stop_id)} className={primary}>{t('Choose seat', 'Hitamo intebe')}<ArrowRight size={15} /></Link>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {/* BROWSE AGENCIES */}
      {!selectedAgencyId && (
        <section className="mt-12">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold">{t('Choose a bus agency', 'Hitamo ikigo cy’imodoka')}</h2>
              <p className={muted}>{t('Select one agency to view its available trips.', 'Hitamo ikigo kimwe kugira ngo ubone ingendo gifite.')}</p>
            </div>
            <button type="button" onClick={() => agenciesQuery.refetch()} disabled={agenciesQuery.isFetching} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold disabled:opacity-50 dark:border-slate-700">
              <RefreshCw size={16} className={agenciesQuery.isFetching ? 'animate-spin' : ''} />{t('Refresh', 'Kuvugurura')}
            </button>
          </div>

          {agencies.length > 0 && (
            <input type="search" value={agencySearch} onChange={(e) => setAgencySearch(e.target.value)} placeholder={t('Search bus agency...', 'Shakisha ikigo cy’imodoka...')} className={`${card} mt-6 w-full !rounded-xl px-4 py-3.5 text-sm outline-none focus:border-blue-500`} />
          )}

          {agenciesQuery.isLoading && <Notice icon={RefreshCw} spin text={t('Loading verified agencies...', 'Turimo kuzana ibigo byemejwe...')} />}
          {agenciesQuery.isError && <Notice icon={AlertCircle} title={t('Unable to load agencies', 'Ntibyashobotse kubona ibigo')} text={agenciesQuery.error?.response?.data?.message || t('Please try again.', 'Ongera ugerageze.')} action={agenciesQuery.refetch} actionLabel={t('Try again', 'Ongera ugerageze')} />}
          {!agenciesQuery.isLoading && !agenciesQuery.isError && !filtered.length && <Notice icon={Building2} title={keyword ? t('No matching agencies', 'Nta bigo bihuye n’icyo washakishije') : t('No verified agencies available', 'Nta bigo byemejwe bihari')} text={t('Verified agencies will appear here.', 'Ibigo byemejwe bizagaragara hano.')} />}

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((agency) => (
              <button key={agency.id} type="button" onClick={() => setSelectedAgencyId(agency.id)} className={`${card} gc-rise group p-5 text-left transition hover:-translate-y-1 hover:border-blue-400 hover:shadow-lg`}>
                <div className="flex items-center gap-3">
                  <Building2 size={30} className="shrink-0 text-blue-600" />
                  <div>
                    <h3 className="font-bold">{agency.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-green-600"><CheckCircle2 size={14} />{t('Verified agency', 'Ikigo cyemejwe')}</p>
                  </div>
                </div>
                <div className="mt-5 flex justify-between border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800">
                  {t('View available trips', 'Reba ingendo zihari')}
                  <ArrowRight size={17} className="text-blue-600 transition group-hover:translate-x-1" />
                </div>
              </button>
            ))}
          </div>

          <p className="mt-8 flex justify-center gap-2 text-center text-xs text-slate-500"><BadgeCheck size={16} className="text-green-600" />{t('Only verified GendaCom agencies are displayed.', 'Hano hagaragara ibigo byemejwe na GendaCom gusa.')}</p>
        </section>
      )}

      {/* SELECTED AGENCY */}
      {selectedAgencyId && (
        <section className="mt-12">
          <div className="rounded-3xl border border-blue-100 bg-blue-50 p-5 dark:border-blue-900/40 dark:bg-blue-950/20">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-blue-600">{t('SELECTED AGENCY', 'IKIGO WAHISEMO')}</p>
                <h2 className="mt-1 text-lg font-extrabold">{selected?.name || 'Agency'}</h2>
                <p className="mt-1 flex items-center gap-1 text-xs text-green-600"><BadgeCheck size={14} />{t('Verified agency', 'Ikigo cyemejwe')}</p>
              </div>
              <button type="button" onClick={() => { setSelectedAgencyId(''); setAgencySearch('') }} className={primary}><ArrowLeft size={16} />{t('Change agency', 'Hindura ikigo')}</button>
            </div>
            {!routesQuery.isLoading && !routesQuery.isError && (
              <div className="mt-5 grid grid-cols-2 gap-3">
                {[[t('Active routes', 'Inzira zikora'), routes.length], [t('Available trips', 'Ingendo zihari'), totalTrips]].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-white p-4 dark:bg-slate-900">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="text-2xl font-extrabold">{value}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {routesQuery.isLoading && <Notice icon={RefreshCw} spin text={t('Loading this agency’s routes and trips...', 'Turimo kuzana inzira n’ingendo z’iki kigo...')} />}
          {routesQuery.isError && <Notice icon={AlertCircle} title={t('Unable to load agency trips', 'Ntibyashobotse kubona ingendo z’iki kigo')} text={routesQuery.error?.response?.data?.message || t('Please try again.', 'Ongera ugerageze.')} action={routesQuery.refetch} actionLabel={t('Try again', 'Ongera ugerageze')} />}
          {!routesQuery.isLoading && !routesQuery.isError && !routes.length && <Notice icon={RouteIcon} title={t('No active routes available', 'Nta nzira zikora zihari')} text={t('This agency has not published any active routes.', 'Iki kigo ntikirashyiraho inzira zikora.')} />}

          <div className="mt-8 space-y-7">
            {routes.map((route) => {
              const stops = route.stops || []
              const trips = route.trips || []
              return (
                <article key={route.route_id} className={`${card} gc-rise overflow-hidden`}>
                  <div className="border-b border-slate-100 p-5 dark:border-slate-800 sm:p-6">
                    <p className="text-xs font-bold uppercase text-blue-600">{t('ROUTE', 'INZIRA')}</p>
                    <h3 className="mt-2 text-xl font-extrabold">{route.route_name}</h3>
                    <p className={`mt-2 flex items-center gap-2 ${muted}`}><Clock3 size={15} />{formatDuration(route.estimated_duration_minutes, isEN)}</p>
                    <RouteStops stops={stops} t={t} />
                  </div>
                  <div className="space-y-4 p-5 sm:p-6">
                    <div className="flex justify-between gap-3">
                      <h4 className="font-bold">{t('Available departures', 'Ingendo zihari')}</h4>
                      <span className="text-xs font-bold text-blue-600">{trips.length} {t('Trips', 'Ingendo')}</span>
                    </div>
                    {!trips.length && <p className={`rounded-xl bg-slate-50 p-5 text-center dark:bg-slate-800 ${muted}`}>{t('No upcoming trips have been scheduled for this route.', 'Nta ngendo ziteganyijwe kuri iyi nzira kugeza ubu.')}</p>}
                    {trips.map((trip) => <TripCard key={trip.trip_id} trip={trip} stops={stops} isEN={isEN} t={t} />)}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}