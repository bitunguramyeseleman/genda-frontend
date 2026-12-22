import { useMemo, useState } from 'react'

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  BusFront,
  CalendarDays,
  Clock3,
  Plus,
  RefreshCw,
  Search,
  Route as RouteIcon,
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
  Armchair,
  ArrowRight,
} from 'lucide-react'

import { toast } from 'sonner'

import api from '../../lib/api'
import { useLanguage } from '../../context/LanguageContext'

// ========================================
// HELPERS
// ========================================

function extractArray(body, keys = []) {
  if (Array.isArray(body)) return body

  if (Array.isArray(body?.data)) {
    return body.data
  }

  for (const key of keys) {
    if (Array.isArray(body?.data?.[key])) {
      return body.data[key]
    }

    if (Array.isArray(body?.[key])) {
      return body[key]
    }
  }

  return []
}

function extractObject(body) {
  const data = body?.data ?? body ?? {}

  const route =
    data?.route ||
    data?.trip ||
    body?.route ||
    body?.trip ||
    data

  const stops =
    data?.stops ||
    data?.routeStops ||
    data?.route_stops ||
    route?.stops ||
    route?.routeStops ||
    route?.route_stops

  return {
    ...(route && typeof route === 'object' ? route : {}),
    ...(Array.isArray(stops) ? { stops } : {}),
    segmentPrices: Array.isArray(data?.segmentPrices)
      ? data.segmentPrices
      : [],
  }
}

function getStopId(stop) {
  return stop?.id || stop?.route_stop_id
}

function getStopName(stop, index) {
  return (
    stop?.station_name ||
    stop?.station?.name ||
    stop?.name ||
    `Stop ${index + 1}`
  )
}

// ========================================
// AUTOMATIC SUB-ROUTES
// ========================================

// Example:
// Kigali -> Rwamagana -> Kayonza -> Nyagatare
//
// Automatically generates:
// Kigali -> Rwamagana
// Kigali -> Kayonza
// Kigali -> Nyagatare
// Rwamagana -> Kayonza
// Rwamagana -> Nyagatare
// Kayonza -> Nyagatare
//
// Prices are calculated by adding the adjacent
// segment prices between the selected stops.

function buildSubRoutes(stops = [], segmentPrices = []) {
  const results = []

  for (
    let fromIndex = 0;
    fromIndex < stops.length - 1;
    fromIndex++
  ) {
    let cumulativePrice = 0
    let priceComplete = true

    for (
      let toIndex = fromIndex + 1;
      toIndex < stops.length;
      toIndex++
    ) {
      const segment = segmentPrices[toIndex - 1]

      const priceText = String(
        segment?.price ?? ''
      ).trim()

      const segmentPrice = Number(priceText)

      const validPrice =
        /^\d{1,10}(?:\.\d{1,2})?$/.test(priceText) &&
        Number.isFinite(segmentPrice) &&
        segmentPrice > 0

      if (!validPrice) {
        priceComplete = false
      } else if (priceComplete) {
        cumulativePrice += segmentPrice
      }

      results.push({
        id: `${fromIndex}-${toIndex}`,

        fromIndex,
        toIndex,

        fromRouteStopId: getStopId(stops[fromIndex]),
        toRouteStopId: getStopId(stops[toIndex]),

        fromName: getStopName(
          stops[fromIndex],
          fromIndex
        ),

        toName: getStopName(
          stops[toIndex],
          toIndex
        ),

        price: priceComplete
          ? cumulativePrice
          : null,
      })
    }
  }

  return results
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    'Habaye ikibazo. Ongera ugerageze.'
  )
}

function formatMoney(amount, currency = 'RWF') {
  return (
    new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 2,
    }).format(Number(amount || 0)) +
    ` ${currency}`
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

function getStatusLabel(status, isEN) {
  const labels = {
    scheduled: isEN ? 'Scheduled' : 'Biteganyijwe',
    boarding: isEN ? 'Boarding' : 'Abagenzi barinjira',
    departed: isEN ? 'Departed' : 'Yatangiye',
    completed: isEN ? 'Completed' : 'Yarangiye',
    cancelled: isEN ? 'Cancelled' : 'Yahagaritswe',
  }

  return labels[status] || status || 'Unknown'
}

function getStatusClass(status) {
  const styles = {
    scheduled:
      'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',

    boarding:
      'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',

    departed:
      'bg-purple-100 text-purple-700 dark:bg-purple-500/10 dark:text-purple-300',

    completed:
      'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-300',

    cancelled:
      'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-300',
  }

  return styles[status] ||
    'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
}

// ========================================
// SMALL COMPONENTS
// ========================================

function StatusBadge({ status, isEN }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusClass(status)}`}
    >
      {getStatusLabel(status, isEN)}
    </span>
  )
}

function FormField({ label, children, hint }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
        {label}
      </label>

      {children}

      {hint && (
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
    </div>
  )
}

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white'

const selectClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white'

// ========================================
// MAIN PAGE
// ========================================

export default function AgencyTripsPage() {
  const { language } = useLanguage()
  const isEN = language === 'EN'

  const queryClient = useQueryClient()

  // ======================================
  // PAGE STATES
  // ======================================

  const [showCreateForm, setShowCreateForm] = useState(false)

  const [statusFilter, setStatusFilter] = useState('all')

  const [search, setSearch] = useState('')

  const [routeIds, setRouteIds] = useState([])
  const [nextRouteId, setNextRouteId] = useState('')
  const [busId, setBusId] = useState('')

  const [departureAt, setDepartureAt] = useState('')
  const [arrivalAt, setArrivalAt] = useState('')

  // ======================================
  // GET AGENCY TRIPS
  // ======================================

  const tripsQuery = useQuery({
    queryKey: ['agency-trips', statusFilter],

    queryFn: async () => {
      const params =
        statusFilter !== 'all'
          ? { status: statusFilter }
          : {}

      const response = await api.get(
        '/agency/trips',
        { params }
      )

      return extractArray(response.data, ['trips'])
    },

    refetchInterval: 30000,
    retry: 1,
  })

  const trips = tripsQuery.data || []

  // ======================================
  // GET AGENCY ROUTE TEMPLATES
  // Only routes with all fares configured can be used in a trip.
  // ======================================

  const routesQuery = useQuery({
    queryKey: ['agency-trip-form-routes'],

    queryFn: async () => {
      const response = await api.get('/agency/routes')

      return extractArray(response.data, ['routes'])
        .filter((route) =>
          route.status === 'active' &&
          Number(route.is_fully_priced) === 1
        )
    },

    enabled: showCreateForm,
    staleTime: 30000,
    retry: 1,
  })

  // ======================================
  // GET AGENCY BUSES
  // ======================================

  const busesQuery = useQuery({
    queryKey: ['agency-trip-form-buses'],

    queryFn: async () => {
      const response = await api.get('/agency/buses')

      return extractArray(response.data, ['buses'])
        .filter((bus) => bus.status === 'active')
    },

    enabled: showCreateForm,
    staleTime: 30000,
    retry: 1,
  })

  const routes = routesQuery.data || []
  const buses = busesQuery.data || []

  const selectedRoutes = routeIds
    .map((id) => routes.find((route) => route.id === id))
    .filter(Boolean)

  const lastSelectedRoute = selectedRoutes[selectedRoutes.length - 1] || null

  const availableNextRoutes = routes.filter((route) =>
    !routeIds.includes(route.id) &&
    (
      !lastSelectedRoute ||
      route.origin_station_id === lastSelectedRoute.destination_station_id
    )
  )

  // ======================================
  // GET DETAILS FOR EVERY SELECTED ROUTE
  // Promise.all preserves the selected order.
  // ======================================

  const routeDetailsQuery = useQuery({
    queryKey: ['agency-trip-route-details', routeIds],

    queryFn: async () => Promise.all(
      routeIds.map(async (id) => {
        const response = await api.get(`/agency/routes/${id}`)
        return extractObject(response.data)
      })
    ),

    enabled: routeIds.length > 0 && showCreateForm,
    retry: 1,
  })

  const selectedRouteDetails = routeDetailsQuery.data || []

  // Merge selected source routes into one continuous trip path.
  // Every next route shares its first station with the previous route's end.
  const routeStops = useMemo(() => {
    const merged = []

    selectedRouteDetails.forEach((route, routeIndex) => {
      const stops = [
        ...(route?.stops || route?.routeStops || route?.route_stops || []),
      ].sort((a, b) =>
        Number(a.stop_order || 0) - Number(b.stop_order || 0)
      )

      merged.push(...(routeIndex === 0 ? stops : stops.slice(1)))
    })

    return merged
  }, [selectedRouteDetails])

  // Fares come from Routes Management; no fare is entered while creating a trip.
  const segmentPrices = useMemo(() => {
    return selectedRouteDetails.flatMap((route) => {
      const routeName = route?.name || ''
      const sourcePrices = Array.isArray(route?.segmentPrices)
        ? route.segmentPrices
        : []

      return sourcePrices.map((segment) => ({
        fromRouteStopId: segment.from_route_stop_id,
        toRouteStopId: segment.to_route_stop_id,
        fromName: segment.from_station_name || segment.fromName || '',
        toName: segment.to_station_name || segment.toName || '',
        price: String(segment.price ?? ''),
        currency: segment.currency || 'RWF',
        sourceRouteName: routeName,
      }))
    })
  }, [selectedRouteDetails])

  const routeHasRepeatedStations = useMemo(() => {
    const stationIds = routeStops
      .map((stop) => stop.station_id || stop.stationId)
      .filter(Boolean)

    return new Set(stationIds).size !== stationIds.length
  }, [routeStops])

  const routeDetailsAreReady =
    routeIds.length > 0 &&
    selectedRouteDetails.length === routeIds.length &&
    routeStops.length >= 2 &&
    segmentPrices.length === routeStops.length - 1

  // ======================================
  // CREATE TRIP MUTATION
  // ======================================

  const createTripMutation = useMutation({
    mutationFn: async (payload) => {
      const response = await api.post(
        '/agency/trips',
        payload
      )

      return response.data
    },

    onSuccess: async (response) => {
      toast.success(
        response?.message ||
          (isEN
            ? 'Trip created successfully.'
            : 'Urugendo rwabitswe neza.')
      )

      setShowCreateForm(false)

      setRouteIds([])
      setNextRouteId('')
      setBusId('')
      setDepartureAt('')
      setArrivalAt('')

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['agency-trips'],
        }),

        queryClient.invalidateQueries({
          queryKey: ['agency-dashboard'],
        }),

        queryClient.invalidateQueries({
          queryKey: ['public-agency-routes'],
        }),
      ])
    },

    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  // ======================================
  // SEARCH TRIPS
  // ======================================

  const filteredTrips = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    if (!keyword) return trips

    return trips.filter((trip) => {
      const values = [
        trip.route_name,
        trip.origin_station_name,
        trip.destination_station_name,
        trip.bus_name,
        trip.plate_number,
        trip.status,
      ]

      return values.some((value) =>
        String(value || '')
          .toLowerCase()
          .includes(keyword)
      )
    })
  }, [trips, search])

  // ======================================
  // PRICE SUMMARY FROM REGISTERED ROUTES
  // ======================================

  const totalPrice = useMemo(() => {
    return segmentPrices.reduce((total, segment) => {
      const value = Number(segment.price)
      return total + (
        Number.isFinite(value) && value > 0
          ? value
          : 0
      )
    }, 0)
  }, [segmentPrices])

  const invalidPriceCount = segmentPrices.filter((segment) => {
    const price = String(segment.price ?? '').trim()
    const numericPrice = Number(price)

    return (
      !/^\d{1,10}(?:\.\d{1,2})?$/.test(price) ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      numericPrice > 9999999999.99 ||
      segment.currency !== 'RWF'
    )
  }).length

  const generatedSubRoutes = useMemo(() => {
    return buildSubRoutes(routeStops, segmentPrices)
  }, [routeStops, segmentPrices])

  // ======================================
  // SELECT / REMOVE SOURCE ROUTES
  // ======================================

  function addRouteToTrip() {
    if (routeIds.length >= 20) {
      toast.error(
        isEN
          ? 'A trip can contain at most 20 registered routes.'
          : 'Urugendo ntirushobora kurenza routes 20.'
      )
      return
    }

    const route = availableNextRoutes.find((item) => item.id === nextRouteId)

    if (!route) {
      toast.error(
        isEN
          ? 'Choose a route that connects to the previous route.'
          : 'Hitamo inzira ihurira n’aho inzira ibanza irangirira.'
      )
      return
    }

    setRouteIds((current) => [...current, route.id])
    setNextRouteId('')
  }

  function removeLastRoute() {
    setRouteIds((current) => current.slice(0, -1))
    setNextRouteId('')
  }

  // ======================================
  // CREATE TRIP SUBMIT
  // ======================================

  function handleCreateTrip(event) {
    event.preventDefault()

    if (routeIds.length === 0 || !busId) {
      toast.error(
        isEN
          ? 'Select at least one connected route and a bus.'
          : 'Hitamo routes nibura imwe n’imodoka.'
      )
      return
    }

    if (routeDetailsQuery.isLoading || routeDetailsQuery.isError) {
      toast.error(
        isEN
          ? 'Wait until all selected route details have loaded.'
          : 'Banza utegereze ko amakuru ya routes wahisemo yuzura.'
      )
      return
    }

    if (!departureAt || !arrivalAt) {
      toast.error(
        isEN
          ? 'Enter departure and arrival date and time.'
          : 'Shyiramo itariki n’isaha byo kugenda no kugera.'
      )
      return
    }

    if (
      new Date(arrivalAt).getTime() <=
      new Date(departureAt).getTime()
    ) {
      toast.error(
        isEN
          ? 'Arrival must be later than departure.'
          : 'Igihe cyo kugera kigomba kuba nyuma y’icyo kugenda.'
      )
      return
    }

    if (new Date(departureAt).getTime() <= Date.now()) {
      toast.error(
        isEN
          ? 'Departure must be in the future.'
          : 'Igihe cyo kugenda kigomba kuba kiri mu gihe kizaza.'
      )
      return
    }

    if (!routeDetailsAreReady) {
      toast.error(
        isEN
          ? 'Every selected route must have complete stops and saved fares.'
          : 'Buri route wahisemo igomba kuba ifite amagaraje n’ibiciro byuzuye.'
      )
      return
    }

    if (routeHasRepeatedStations) {
      toast.error(
        isEN
          ? 'The selected routes create a repeated station or loop.'
          : 'Routes wahisemo zisubiramo gare imwe. Ongera uzitondeke.'
      )
      return
    }

    if (invalidPriceCount > 0) {
      toast.error(
        isEN
          ? 'One or more registered route fares are invalid.'
          : 'Hari igiciro kitari cyo muri routes wahisemo. Banza ugikosore muri Routes Management.'
      )
      return
    }

    createTripMutation.mutate({
      routeIds,
      busId,
      departureAt,
      arrivalAt,
    })
  }

  // ======================================
  // CLOSE CREATE FORM
  // ======================================

  function closeCreateForm() {
    if (createTripMutation.isPending) return

    setShowCreateForm(false)
    setRouteIds([])
    setNextRouteId('')
    setBusId('')
    setDepartureAt('')
    setArrivalAt('')
  }

  // ======================================
  // STATISTICS
  // ======================================

  const statistics = {
    total: trips.length,

    scheduled: trips.filter(
      (trip) => trip.status === 'scheduled'
    ).length,

    boarding: trips.filter(
      (trip) => trip.status === 'boarding'
    ).length,

    completed: trips.filter(
      (trip) => trip.status === 'completed'
    ).length,
  }

  // ======================================
  // RENDER
  // ======================================

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <p className="text-sm font-semibold text-blue-600">
            {isEN ? 'AGENCY OPERATIONS' : 'IMICUNGIRE Y’INGENDO'}
          </p>

          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {isEN ? 'Trips & Schedules' : 'Ingendo n’amasaha'}
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {isEN
              ? 'Create and manage trips, schedules, buses and route fares.'
              : 'Kora kandi ucunge ingendo, amasaha, imodoka n’ibiciro by’inzira.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
        >
          <Plus size={19} />

          {isEN ? 'Create trip' : 'Ongeraho urugendo'}
        </button>

      </div>

      {/* STATISTICS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              {isEN ? 'Total trips' : 'Ingendo zose'}
            </p>

            <CalendarDays
              size={21}
              className="text-blue-600"
            />
          </div>

          <p className="mt-3 text-2xl font-extrabold">
            {statistics.total}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              {isEN ? 'Scheduled' : 'Ziteganyijwe'}
            </p>

            <Clock3
              size={21}
              className="text-blue-600"
            />
          </div>

          <p className="mt-3 text-2xl font-extrabold">
            {statistics.scheduled}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              {isEN ? 'Boarding' : 'Abagenzi barinjira'}
            </p>

            <BusFront
              size={21}
              className="text-amber-600"
            />
          </div>

          <p className="mt-3 text-2xl font-extrabold">
            {statistics.boarding}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              {isEN ? 'Completed' : 'Zarangiye'}
            </p>

            <CheckCircle2
              size={21}
              className="text-green-600"
            />
          </div>

          <p className="mt-3 text-2xl font-extrabold">
            {statistics.completed}
          </p>
        </div>

      </div>

      {/* CREATE TRIP FORM */}

      {showCreateForm && (

        <section className="overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-sm dark:border-blue-900/50 dark:bg-[#111827]">

          <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800 sm:p-6">

            <div>
              <h2 className="text-lg font-extrabold">
                {isEN ? 'Create a new trip' : 'Ongeraho urugendo rushya'}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {isEN
                  ? 'Choose a bus and connect the registered routes in travel order.'
                  : 'Hitamo imodoka, uhuze routes z’ikigo mu buryo imodoka izazinyuramo.'}
              </p>
            </div>

            <button
              type="button"
              onClick={closeCreateForm}
              disabled={createTripMutation.isPending}
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
              aria-label="Close form"
            >
              <X size={21} />
            </button>

          </div>

          <form
            onSubmit={handleCreateTrip}
            className="space-y-6 p-5 sm:p-6"
          >

            {/* FORM LOADING AND ERROR */}

            {(routesQuery.isError || busesQuery.isError) && (

              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/20 dark:text-red-300">

                <AlertCircle
                  size={19}
                  className="shrink-0"
                />

                <div>
                  <p className="font-bold">
                    {isEN
                      ? 'Unable to load routes or buses.'
                      : 'Ntibyashobotse kubona routes cyangwa buses.'}
                  </p>

                  <p className="mt-1">
                    {getErrorMessage(
                      routesQuery.error || busesQuery.error
                    )}
                  </p>

                </div>

              </div>
            )}

            {/* BUS AND CONNECTED ROUTES */}

            <div className="grid gap-5 md:grid-cols-2">

              <FormField
                label={isEN ? 'Select bus' : 'Hitamo imodoka'}
                hint={
                  isEN
                    ? 'Only active buses registered by your agency are shown.'
                    : 'Hano hagaragara imodoka active ikigo cyawe cyamaze kwinjiza.'
                }
              >
                <select
                  value={busId}
                  onChange={(event) => setBusId(event.target.value)}
                  required
                  disabled={
                    busesQuery.isLoading ||
                    busesQuery.isError ||
                    createTripMutation.isPending
                  }
                  className={selectClass}
                >
                  <option value="">
                    {busesQuery.isLoading
                      ? (isEN ? 'Loading buses...' : 'Turimo kuzana imodoka...')
                      : (isEN ? 'Choose a bus' : 'Hitamo imodoka')}
                  </option>

                  {buses.map((bus) => (
                    <option key={bus.id} value={bus.id}>
                      {bus.bus_name} — {bus.plate_number}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label={isEN ? 'Add registered route' : 'Ongeraho route yanditswe'}
                hint={
                  routeIds.length === 0
                    ? (isEN
                      ? 'Choose the first route for this trip.'
                      : 'Banza uhitemo route imodoka izaheraho.')
                    : (isEN
                      ? `Next route must start at ${lastSelectedRoute?.destination_station_name || 'the previous destination'}.`
                      : `Route ikurikira igomba gutangirira kuri ${lastSelectedRoute?.destination_station_name || 'aho ibanza irangirira'}.`)
                }
              >
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    value={nextRouteId}
                    onChange={(event) => setNextRouteId(event.target.value)}
                    disabled={
                      routesQuery.isLoading ||
                      routesQuery.isError ||
                      availableNextRoutes.length === 0 ||
                      createTripMutation.isPending
                    }
                    className={selectClass}
                  >
                    <option value="">
                      {routesQuery.isLoading
                        ? (isEN ? 'Loading routes...' : 'Turimo kuzana routes...')
                        : availableNextRoutes.length === 0
                          ? (routeIds.length === 0
                            ? (isEN ? 'No priced routes available' : 'Nta routes zifite ibiciro zihari')
                            : (isEN ? 'No route continues from here' : 'Nta route ihari ihereye aha'))
                          : (isEN ? 'Choose route' : 'Hitamo route')}
                    </option>

                    {availableNextRoutes.map((route) => (
                      <option key={route.id} value={route.id}>
                        {route.name} · {route.origin_station_name} → {route.destination_station_name} · {formatMoney(route.route_price)}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={addRouteToTrip}
                    disabled={!nextRouteId || routeIds.length >= 20 || createTripMutation.isPending}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus size={17} />
                    {isEN ? 'Add route' : 'Ongeraho'}
                  </button>
                </div>
              </FormField>

            </div>

            {routesQuery.data?.length === 0 && !routesQuery.isLoading && !routesQuery.isError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-200">
                {isEN
                  ? 'No active routes with complete fares were found. Register routes and their fares in Routes Management first.'
                  : 'Nta routes active zifite ibiciro byuzuye ziraboneka. Banza uzishyire muri Routes Management.'}
              </div>
            )}

            {/* SELECTED ROUTE SEQUENCE */}

            {routeIds.length > 0 && (
              <div className="space-y-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4 dark:border-blue-500/20 dark:bg-blue-500/5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                      {isEN ? 'Trip route sequence' : 'Uruhererekane rwa routes z’urugendo'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {isEN
                        ? 'Routes are used in the exact order shown below.'
                        : 'Routes zizakoreshwa uko zikurikirana hano.'}
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                    {routeIds.length} {isEN ? 'routes' : 'routes'}
                  </span>
                </div>

                <div className="space-y-2">
                  {selectedRoutes.map((route, index) => (
                    <div key={route.id} className="flex items-center gap-3 rounded-xl border border-white bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-xs font-extrabold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{route.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {route.origin_station_name} → {route.destination_station_name}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-extrabold text-blue-700 dark:text-blue-300">
                        {formatMoney(route.route_price)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {isEN
                      ? 'The next route must begin where the previous route ends.'
                      : 'Route ikurikira igomba gutangirira aho iyibanza yarangiriye.'}
                  </p>
                  <button
                    type="button"
                    onClick={removeLastRoute}
                    disabled={createTripMutation.isPending}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/20"
                  >
                    <X size={14} />
                    {isEN ? 'Remove last route' : 'Kuraho iya nyuma'}
                  </button>
                </div>
              </div>
            )}

            {/* ROUTE DETAILS LOADING / ERROR */}

            {routeIds.length > 0 && routeDetailsQuery.isLoading && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <RefreshCw size={16} className="animate-spin" />
                {isEN ? 'Loading selected route details and fares...' : 'Turimo kuzana amagaraje n’ibiciro bya routes wahisemo...'}
              </div>
            )}

            {routeIds.length > 0 && routeDetailsQuery.isError && (
              <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/20 dark:text-red-300">
                {getErrorMessage(routeDetailsQuery.error)}
                <button
                  type="button"
                  onClick={() => routeDetailsQuery.refetch()}
                  className="ml-2 font-bold underline"
                >
                  {isEN ? 'Retry' : 'Ongera'}
                </button>
              </div>
            )}

            {/* COMBINED STATION PATH */}

            {routeStops.length > 0 && (
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {isEN ? 'Full trip path' : 'Amagaraje yose imodoka izanyuramo'}
                  </p>
                  <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                    {routeStops.length} stops
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {routeStops.map((stop, index) => (
                    <div key={`${getStopId(stop) || stop.station_id || index}-${index}`} className="flex items-center gap-2">
                      <span className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {getStopName(stop, index)}
                      </span>
                      {index < routeStops.length - 1 && (
                        <ArrowRight size={14} className="text-blue-600" />
                      )}
                    </div>
                  ))}
                </div>

                {routeHasRepeatedStations && (
                  <p className="mt-3 text-xs font-semibold text-red-600 dark:text-red-400">
                    {isEN
                      ? 'This route sequence visits a station more than once. Remove or replace a route.'
                      : 'Uruhererekane rwa routes rusubiramo gare. Kuraho cyangwa uhindure route.'}
                  </p>
                )}
              </div>
            )}

            {/* DEPARTURE AND ARRIVAL */}

            <div className="grid gap-5 md:grid-cols-2">

              <FormField
                label={isEN ? 'Departure date and time' : 'Itariki n’isaha byo kugenda'}
              >
                <input
                  type="datetime-local"
                  value={departureAt}
                  onChange={(event) =>
                    setDepartureAt(event.target.value)
                  }
                  required
                  disabled={createTripMutation.isPending}
                  className={inputClass}
                />
              </FormField>

              <FormField
                label={isEN ? 'Arrival date and time' : 'Itariki n’isaha byo kugera'}
              >
                <input
                  type="datetime-local"
                  value={arrivalAt}
                  onChange={(event) =>
                    setArrivalAt(event.target.value)
                  }
                  min={departureAt || undefined}
                  required
                  disabled={createTripMutation.isPending}
                  className={inputClass}
                />
              </FormField>

            </div>

            {/* REGISTERED ROUTE FARES / TOTAL PRICE */}

            {routeDetailsAreReady && (
              <div className="space-y-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white">
                      {isEN ? 'Saved route fares' : 'Ibiciro byabitswe kuri routes'}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {isEN
                        ? 'These fares were registered in Routes Management. They are not entered again for each trip.'
                        : 'Ibi biciro byashyizwe muri Routes Management. Ntabwo byongera kwandikwa buri gihe ukoze urugendo.'}
                    </p>
                  </div>
                  <p className="text-2xl font-extrabold text-blue-700 dark:text-blue-300">
                    {formatMoney(totalPrice)}
                  </p>
                </div>

                <div className="space-y-2">
                  {segmentPrices.map((segment, index) => (
                    <div key={`${segment.fromRouteStopId}-${segment.toRouteStopId}-${index}`} className="flex flex-col justify-between gap-2 rounded-xl bg-slate-50 px-3 py-3 dark:bg-slate-900 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {segment.fromName} → {segment.toName}
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {segment.sourceRouteName}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-sm font-extrabold text-blue-700 dark:text-blue-300">
                        {formatMoney(segment.price, segment.currency)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="overflow-hidden rounded-2xl border border-blue-100 dark:border-blue-500/20">
                  <div className="flex flex-col justify-between gap-2 border-b border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="font-extrabold text-slate-900 dark:text-white">
                        {isEN ? 'Passenger sub-routes and fares' : 'Sub-routes n’ibiciro abagenzi bazabona'}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {isEN
                          ? 'GendaCom adds consecutive fares to calculate the fare between any two stops.'
                          : 'GendaCom iteranya ibiciro bikurikirana kugira ngo ibare aho umugenzi ava n’aho ajya.'}
                      </p>
                    </div>
                    <span className="w-fit rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                      {generatedSubRoutes.length} {isEN ? 'journeys' : 'ingendo'}
                    </span>
                  </div>

                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                    {generatedSubRoutes.map((subRoute, index) => (
                      <div key={subRoute.id} className="flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center">
                        <p className="min-w-0 text-sm font-semibold text-slate-800 dark:text-slate-200">
                          <span className="mr-2 text-xs text-slate-400">{index + 1}.</span>
                          {subRoute.fromName}
                          <ArrowRight size={14} className="mx-2 inline text-blue-600" />
                          {subRoute.toName}
                        </p>
                        <span className="pl-6 text-sm font-extrabold text-blue-700 dark:text-blue-300 sm:pl-0">
                          {subRoute.price !== null
                            ? formatMoney(subRoute.price)
                            : (isEN ? 'Fare unavailable' : 'Igiciro ntikiboneka')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* FORM ACTIONS */}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={closeCreateForm}
                disabled={createTripMutation.isPending}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {isEN ? 'Cancel' : 'Hagarika'}
              </button>

              <button
                type="submit"
                disabled={
                  createTripMutation.isPending ||
                  routesQuery.isLoading ||
                  busesQuery.isLoading ||
                  routeDetailsQuery.isLoading ||
                  routeIds.length === 0 ||
                  !busId ||
                  !routeDetailsAreReady ||
                  routeHasRepeatedStations ||
                  invalidPriceCount > 0
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >

                {createTripMutation.isPending ? (
                  <>
                    <RefreshCw
                      size={17}
                      className="animate-spin"
                    />

                    {isEN
                      ? 'Saving trip...'
                      : 'Turimo kubika urugendo...'}
                  </>
                ) : (
                  <>
                    <Plus size={18} />

                    {isEN
                      ? 'Save trip and seats'
                      : 'Bika urugendo n’imyanya'}
                  </>
                )}

              </button>

            </div>

          </form>

        </section>
      )}

      {/* ==================================
          TRIP LIST
      ================================== */}

      <section className="space-y-5">

        {/* LIST HEADER */}

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

          <div>
            <h2 className="text-lg font-extrabold">
              {isEN ? 'Agency trips' : 'Ingendo z’ikigo'}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {isEN
                ? 'Trips and schedules managed by your agency.'
                : 'Ingendo n’amasaha bicungwa n’ikigo cyawe.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => tripsQuery.refetch()}
            disabled={tripsQuery.isFetching}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={16}
              className={
                tripsQuery.isFetching
                  ? 'animate-spin'
                  : ''
              }
            />

            {isEN ? 'Refresh' : 'Kuvugurura'}
          </button>

        </div>

        {/* SEARCH AND FILTER */}

        <div className="grid gap-3 sm:grid-cols-[1fr_210px]">

          <div className="relative">

            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder={
                isEN
                  ? 'Search route, bus or plate number...'
                  : 'Shakisha route, bus cyangwa plaque...'
              }
              className={`${inputClass} pl-11`}
            />

          </div>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
            className={selectClass}
          >
            <option value="all">
              {isEN ? 'All statuses' : 'Status zose'}
            </option>

            <option value="scheduled">
              {getStatusLabel('scheduled', isEN)}
            </option>

            <option value="boarding">
              {getStatusLabel('boarding', isEN)}
            </option>

            <option value="departed">
              {getStatusLabel('departed', isEN)}
            </option>

            <option value="completed">
              {getStatusLabel('completed', isEN)}
            </option>

            <option value="cancelled">
              {getStatusLabel('cancelled', isEN)}
            </option>
          </select>

        </div>

        {/* LOADING */}

        {tripsQuery.isLoading && (

          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center dark:border-slate-800 dark:bg-[#111827]">

            <RefreshCw
              size={27}
              className="mx-auto animate-spin text-blue-600"
            />

            <p className="mt-3 text-sm text-slate-500">
              {isEN
                ? 'Loading agency trips...'
                : 'Turimo kuzana ingendo z’ikigo...'}
            </p>

          </div>
        )}

        {/* ERROR */}

        {tripsQuery.isError && (

          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/20">

            <div className="flex items-start gap-3">

              <AlertCircle
                size={22}
                className="shrink-0 text-red-600"
              />

              <div>
                <p className="font-bold text-red-700 dark:text-red-300">
                  {isEN
                    ? 'Unable to load trips.'
                    : 'Ntibyashobotse kubona ingendo.'}
                </p>

                <p className="mt-1 text-sm text-red-600 dark:text-red-300">
                  {getErrorMessage(tripsQuery.error)}
                </p>
              </div>

            </div>

            <button
              type="button"
              onClick={() => tripsQuery.refetch()}
              className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white"
            >
              {isEN ? 'Try again' : 'Ongera ugerageze'}
            </button>

          </div>
        )}

        {/* EMPTY */}

        {!tripsQuery.isLoading &&
          !tripsQuery.isError &&
          filteredTrips.length === 0 && (

            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">

              <BusFront
                size={36}
                className="mx-auto text-slate-400"
              />

              <h3 className="mt-4 font-bold">
                {search
                  ? (isEN
                      ? 'No matching trips'
                      : 'Nta ngendo zihuye n’icyo washakishije')
                  : (isEN
                      ? 'No trips found'
                      : 'Nta ngendo ziraboneka')}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {isEN
                  ? 'Create your first trip using the Create Trip button.'
                  : 'Koresha Ongeraho urugendo kugira ngo ukore trip nshya.'}
              </p>

            </div>
          )}

        {/* TRIPS */}

        {!tripsQuery.isLoading &&
          !tripsQuery.isError &&
          filteredTrips.length > 0 && (

            <div className="space-y-4">

              {filteredTrips.map((trip) => (

                <article
                  key={trip.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                >

                  {/* TRIP TOP */}

                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">

                    <div>

                      <div className="flex flex-wrap items-center gap-2">

                        <h3 className="font-extrabold text-slate-900 dark:text-white">
                          {trip.route_name}
                        </h3>

                        <StatusBadge
                          status={trip.status}
                          isEN={isEN}
                        />

                      </div>

                      <p className="mt-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                        <MapPin
                          size={15}
                          className="text-blue-600"
                        />

                        {trip.origin_station_name}
                        {' → '}
                        {trip.destination_station_name}
                      </p>

                    </div>

                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                      <RouteIcon size={22} />
                    </div>

                  </div>

                  {/* TRIP DETAILS */}

                  <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <div>
                      <p className="text-xs text-slate-500">
                        {isEN ? 'Bus' : 'Imodoka'}
                      </p>

                      <p className="mt-1 font-bold">
                        {trip.bus_name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {trip.plate_number}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        {isEN ? 'Departure' : 'Kugenda'}
                      </p>

                      <p className="mt-1 text-sm font-semibold">
                        {formatDate(trip.departure_at, isEN)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        {isEN ? 'Arrival' : 'Kugera'}
                      </p>

                      <p className="mt-1 text-sm font-semibold">
                        {formatDate(trip.arrival_at, isEN)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        {isEN ? 'Full route fare' : 'Igiciro cy’inzira yose'}
                      </p>

                      <p className="mt-1 text-lg font-extrabold text-blue-600 dark:text-blue-400">
                        {formatMoney(
                          trip.base_price,
                          trip.currency
                        )}
                      </p>
                    </div>

                  </div>

                  {/* SEAT STATISTICS */}

                  <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">

                    <div>
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Armchair size={14} />

                        {isEN ? 'Total seats' : 'Intebe zose'}
                      </p>

                      <p className="mt-1 font-bold">
                        {Number(trip.total_seats || 0)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        {isEN ? 'Available' : 'Zisigaye'}
                      </p>

                      <p className="mt-1 font-bold text-green-600">
                        {Number(trip.available_seats || 0)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        {isEN ? 'Blocked' : 'Zahagaritswe'}
                      </p>

                      <p className="mt-1 font-bold text-red-600">
                        {Number(trip.blocked_seats || 0)}
                      </p>
                    </div>

                  </div>

                </article>

              ))}

            </div>
          )}

      </section>

    </div>
  )
}