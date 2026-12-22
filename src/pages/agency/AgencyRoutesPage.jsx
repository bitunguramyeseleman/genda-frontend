
import { useEffect, useMemo, useState } from 'react'

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  Route as RouteIcon,
  Plus,
  X,
  Save,
  Pencil,
  Eye,
  MapPin,
  Clock3,
  BusFront,
  RefreshCw,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  LoaderCircle,
  Wallet,
} from 'lucide-react'

import { toast } from 'sonner'

import api from '../../lib/api'
import { useLanguage } from '../../context/LanguageContext'

// ========================================
// AUTOMATIC SUB-ROUTE HELPERS
// ========================================

function getStopDisplayName(stop) {
  const name =
    stop?.station_name ||
    stop?.station?.name ||
    stop?.name ||
    'Station'

  const city = stop?.city || stop?.station?.city

  return city && city !== name
    ? `${name} — ${city}`
    : name
}

function formatMoney(amount, currency = 'RWF') {
  return `${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(Number(amount || 0))} ${currency}`
}

// Creates every forward journey between two stops.
// Example: A -> B -> C -> D produces 6 sub-routes.
// These are calculated from the master route; they are not saved as routes.
function buildSubRoutes(stops = [], segmentPrices = []) {
  const result = []

  for (let fromIndex = 0; fromIndex < stops.length - 1; fromIndex++) {
    for (let toIndex = fromIndex + 1; toIndex < stops.length; toIndex++) {
      let total = 0
      let complete = true

      for (let segmentIndex = fromIndex; segmentIndex < toIndex; segmentIndex++) {
        const rawPrice = String(segmentPrices[segmentIndex]?.price ?? '').trim()
        const price = Number(rawPrice)
        const valid = /^\d{1,10}(?:\.\d{1,2})?$/.test(rawPrice) &&
          Number.isFinite(price) && price > 0

        if (!valid) {
          complete = false
          break
        }

        total += price
      }

      result.push({
        id: `${fromIndex}-${toIndex}`,
        fromName: getStopDisplayName(stops[fromIndex]),
        toName: getStopDisplayName(stops[toIndex]),
        fromIndex,
        toIndex,
        price: complete ? total : null,
      })
    }
  }

  return result
}

// ========================================
// AGENCY ROUTES PAGE
// ========================================

function AgencyRoutesPage() {
  const queryClient = useQueryClient()
  const { language } = useLanguage()

  const isEN = language === 'EN'

  // ======================================
  // STATES
  // ======================================

  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingRoute, setEditingRoute] = useState(null)

  const [detailsRouteId, setDetailsRouteId] = useState(null)
  const [detailsMode, setDetailsMode] = useState(null)

  const initialForm = {
    name: '',
    estimatedDurationMinutes: '',
    stationIds: ['', ''],
  }

  const [form, setForm] = useState(initialForm)
  const [routePriceValues, setRoutePriceValues] = useState({})

  // ======================================
  // TRANSLATIONS
  // ======================================

  const text = {
    title: isEN ? 'Routes & Stations' : 'Inzira n’amagaraje',

    description: isEN
      ? 'Create and manage your agency routes.'
      : 'Kora kandi ucunge inzira z’ikigo cyawe.',

    addRoute: isEN ? 'Create route' : 'Kora inzira nshya',

    search: isEN ? 'Search routes...' : 'Shakisha inzira...',

    routeName: isEN ? 'Route name' : 'Izina ry’inzira',

    routeNamePlaceholder: isEN
      ? 'e.g. Kigali - Huye Express'
      : 'Urugero: Kigali - Huye Express',

    duration: isEN
      ? 'Estimated duration (minutes)'
      : 'Igihe cy’urugendo (iminota)',

    origin: isEN ? 'Origin station' : 'Gare itangirirwaho',

    destination: isEN
      ? 'Destination station'
      : 'Gare isozerwaho',

    intermediate: isEN
      ? 'Intermediate station'
      : 'Gare yo hagati',

    selectStation: isEN ? 'Select station' : 'Hitamo gare',

    addStop: isEN
      ? 'Add intermediate stop'
      : 'Ongeramo gare yo hagati',

    removeStop: isEN ? 'Remove' : 'Kuraho',

    moveUp: isEN ? 'Move up' : 'Zamura',

    moveDown: isEN ? 'Move down' : 'Manura',

    save: isEN ? 'Save route' : 'Bika inzira',

    update: isEN ? 'Update route' : 'Hindura inzira',

    cancel: isEN ? 'Cancel' : 'Hagarika',

    edit: isEN ? 'Edit' : 'Hindura',

    stops: isEN ? 'Stops' : 'Amagaraje',

    subRoutes: isEN ? 'Possible sub-routes' : 'Sub-routes zishoboka',

    subRoutesTitle: isEN
      ? 'Automatically generated sub-routes'
      : 'Sub-routes zakozwe na system',

    subRoutesDescription: isEN
      ? 'Passengers can travel between any two stops in this order.'
      : 'Abagenzi bashobora guhitamo aho bahera n’aho bagera muri uru rutonde.',

    subRoutesNote: isEN
      ? 'Set the fare for each pair of consecutive stops. Longer journeys are calculated by adding those fares.'
      : 'Shyiraho igiciro hagati ya buri magare abiri akurikirana. Ibiciro by’ingendo ndende bibarwa hateranywa ibyo biciro.',

    completeStopsForPreview: isEN
      ? 'Select all stops in the correct order to preview sub-routes.'
      : 'Hitamo amagaraje yose mu buryo akurikirana kugira ngo ubone sub-routes.',

    trips: isEN ? 'Trips' : 'Ingendo',

    minutes: isEN ? 'minutes' : 'iminota',

    active: isEN ? 'Active' : 'Irakora',

    inactive: isEN ? 'Inactive' : 'Ntiyikora',

    noRoutes: isEN ? 'No routes found' : 'Nta nzira iraboneka',

    noRoutesDescription: isEN
      ? 'Create your first route to get started.'
      : 'Kora inzira ya mbere kugira ngo utangire.',

    noStations: isEN
      ? 'No active stations available.'
      : 'Nta magaraje akora aboneka.',

    loading: isEN
      ? 'Loading routes...'
      : 'Turimo gushaka inzira...',

    loadingStations: isEN
      ? 'Loading stations...'
      : 'Turimo gushaka amagaraje...',

    loadingDetails: isEN
      ? 'Loading route details...'
      : 'Turimo kuzana amakuru y’inzira...',

    loadError: isEN
      ? 'Unable to load routes.'
      : 'Ntibyashobotse kuzana inzira.',

    stationsError: isEN
      ? 'Unable to load stations.'
      : 'Ntibyashobotse kuzana amagaraje.',

    detailsError: isEN
      ? 'Unable to load route details.'
      : 'Ntibyashobotse kubona amakuru y’iyi nzira.',

    requiredFields: isEN
      ? 'Complete the route name and select all stations.'
      : 'Uzuza izina ry’inzira kandi uhitemo amagaraje yose.',

    duplicateStations: isEN
      ? 'A station cannot appear twice in one route.'
      : 'Gare imwe ntishobora gusubirwamo mu nzira imwe.',

    created: isEN
      ? 'Route created successfully.'
      : 'Inzira yabitswe neza.',

    updated: isEN
      ? 'Route updated successfully.'
      : 'Inzira yahinduwe neza.',

    createError: isEN
      ? 'Unable to create route.'
      : 'Ntibyashobotse kubika inzira.',

    updateError: isEN
      ? 'Unable to update route.'
      : 'Ntibyashobotse guhindura inzira.',

    editDescription: isEN
      ? 'Update the route name, duration, stations and saved fares.'
      : 'Hindura izina, igihe, amagaraje n’ibiciro by’inzira.',

    createDescription: isEN
      ? 'Select the stations in travel order and set the fare for every consecutive pair.'
      : 'Hitamo amagaraje uko akurikirana, ushyireho n’igiciro hagati ya buri magare abiri akurikirana.',

    viewDetails: isEN
      ? 'View details'
      : 'Reba inzira yose',

    routeDetails: isEN
      ? 'Route details'
      : 'Amakuru y’inzira',

    arrival: isEN ? 'Arrival' : 'Kuhagera',

    departure: isEN ? 'Departure' : 'Guhaguruka',

    close: isEN ? 'Close' : 'Funga',

    originLabel: isEN ? 'Origin' : 'Intangiriro',

    destinationLabel: isEN ? 'Destination' : 'Iherezo',

    intermediateLabel: isEN
      ? 'Intermediate'
      : 'Gare yo hagati',

    journeySequence: isEN
      ? 'Journey sequence'
      : 'Uko urugendo rukurikirana',

    lockedRouteTitle: isEN
      ? 'Route stations are locked'
      : 'Amagaraje y’iyi route ararinzwe',

    lockedRouteDescription: isEN
      ? 'This route has already been used by trips. Its stations are locked, but you can update its name, duration and fares for future trips.'
      : 'Iyi route yamaze gukoreshwa mu ngendo. Amagaraje yayo ararinzwe, ariko ushobora guhindura izina, igihe n’ibiciro bizakoreshwa mu ngendo nshya.',

    noStops: isEN
      ? 'No route stops were found.'
      : 'Nta magaraje y’iyi nzira yabonetse.',

    stopUpdateError: isEN
      ? 'Unable to update route stations.'
      : 'Ntibyashobotse guhindura amagaraje y’inzira.',

    editingLoadError: isEN
      ? 'Unable to load stations for editing.'
      : 'Ntibyashobotse kuzana amagaraje yo guhindura.',
  }

  // ======================================
  // FORM HELPERS
  // ======================================

  function resetForm() {
    setForm({
      name: '',
      estimatedDurationMinutes: '',
      stationIds: ['', ''],
    })
    setRoutePriceValues({})
  }

  function closeForm() {
    setFormOpen(false)
    setEditingRoute(null)
    setDetailsRouteId(null)
    setDetailsMode(null)

    resetForm()
  }

  // ======================================
  // FETCH ROUTES
  // ======================================

  const {
    data: routes = [],
    isLoading: routesLoading,
    isError: routesError,
    refetch: refetchRoutes,
  } = useQuery({
    queryKey: ['agency-routes'],

    queryFn: async () => {
      const response = await api.get('/agency/routes')

      return response.data.data || []
    },
  })

  // ======================================
  // FETCH ACTIVE STATIONS
  // ======================================

  const {
    data: stations = [],
    isLoading: stationsLoading,
    isError: stationsError,
  } = useQuery({
    queryKey: ['stations'],

    queryFn: async () => {
      const response = await api.get('/stations')

      return response.data.data || []
    },
  })

  // ======================================
  // FETCH SELECTED ROUTE DETAILS
  // ======================================

  const {
    data: selectedRoute,
    isLoading: detailsLoading,
    isError: detailsError,
    refetch: refetchDetails,
  } = useQuery({
    queryKey: ['agency-route-details', detailsRouteId],

    queryFn: async () => {
      const response = await api.get(
        `/agency/routes/${detailsRouteId}`
      )

      return response.data.data
    },

    enabled: Boolean(detailsRouteId),
  })

  // ======================================
  // PREPARE EDIT FORM FROM ROUTE DETAILS
  // ======================================

  useEffect(() => {
    if (
      !editingRoute ||
      !selectedRoute ||
      selectedRoute.id !== editingRoute.id ||
      !Array.isArray(selectedRoute.stops)
    ) {
      return
    }

    setForm({
      name: selectedRoute.name || '',

      estimatedDurationMinutes:
        selectedRoute.estimated_duration_minutes ?? '',

      stationIds: [...selectedRoute.stops]
        .sort((a, b) => a.stop_order - b.stop_order)
        .map((stop) => stop.station_id),
    })

    const savedPrices = Array.isArray(selectedRoute.segmentPrices)
      ? selectedRoute.segmentPrices
      : []

    setRoutePriceValues(Object.fromEntries(
      savedPrices.map((item) => [
        `${item.from_station_id}:${item.to_station_id}`,
        String(item.price ?? ''),
      ])
    ))
  }, [editingRoute, selectedRoute])

  const editingDetailsReady =
    Boolean(
      editingRoute &&
      selectedRoute &&
      selectedRoute.id === editingRoute.id &&
      Array.isArray(selectedRoute.stops)
    )

  const routeHasTrips =
    Number(editingRoute?.total_trips ?? 0) > 0

  // ======================================
  // AUTOMATIC SUB-ROUTES PREVIEW
  // ======================================

  const selectedFormStops = useMemo(() => {
    return form.stationIds.map((stationId) =>
      stations.find((station) => station.id === stationId) || null
    )
  }, [form.stationIds, stations])

  const hasCompleteRouteStops =
    form.stationIds.length >= 2 &&
    form.stationIds.every(Boolean) &&
    selectedFormStops.every(Boolean)

  const formSegmentPrices = useMemo(() => {
    return form.stationIds.slice(0, -1).map((fromStationId, index) => {
      const toStationId = form.stationIds[index + 1]
      const fromStation = stations.find((item) => item.id === fromStationId)
      const toStation = stations.find((item) => item.id === toStationId)

      return {
        fromStationId,
        toStationId,
        fromName: fromStation ? getStopDisplayName(fromStation) : text.selectStation,
        toName: toStation ? getStopDisplayName(toStation) : text.selectStation,
        price: routePriceValues[`${fromStationId}:${toStationId}`] ?? '',
      }
    })
  }, [form.stationIds, routePriceValues, stations, text.selectStation])

  const formSubRoutes = useMemo(() => {
    if (!hasCompleteRouteStops) return []
    return buildSubRoutes(selectedFormStops, formSegmentPrices)
  }, [hasCompleteRouteStops, selectedFormStops, formSegmentPrices])

  const selectedRouteStops = useMemo(() => {
    if (!Array.isArray(selectedRoute?.stops)) return []

    return [...selectedRoute.stops].sort(
      (a, b) => a.stop_order - b.stop_order
    )
  }, [selectedRoute])

  const detailsSegmentPrices = useMemo(() => {
    const savedPrices = selectedRoute?.segmentPrices || []

    return selectedRouteStops.slice(0, -1).map((stop, index) => {
      const nextStop = selectedRouteStops[index + 1]
      const saved = savedPrices.find((item) =>
        item.from_route_stop_id === stop.id &&
        item.to_route_stop_id === nextStop.id
      )

      return { price: saved?.price ?? '' }
    })
  }, [selectedRoute, selectedRouteStops])

  const detailsSubRoutes = useMemo(() => {
    return buildSubRoutes(selectedRouteStops, detailsSegmentPrices)
  }, [selectedRouteStops, detailsSegmentPrices])

  // ======================================
  // CREATE ROUTE
  // ======================================

  const createMutation = useMutation({
    mutationFn: async (payload) => {
      const response = await api.post(
        '/agency/routes',
        payload
      )

      return response.data
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['agency-routes'],
      })
      queryClient.invalidateQueries({
        queryKey: ['agency-trip-form-routes'],
      })

      toast.success(text.created)

      closeForm()
    },

    onError: (error) => {
      toast.error(
        error.response?.data?.message || text.createError
      )
    },
  })

  // ======================================
  // UPDATE ROUTE AND ITS STOPS
  // ======================================

  const updateMutation = useMutation({
    mutationFn: async ({
      routeId,
      payload,
      stops,
    }) => {
      // Update stops first, but only when they changed.
      // Backend prevents this when the route has trips/bookings.

      if (stops !== null) {
        await api.put(
          `/agency/routes/${routeId}/stops`,
          { stops, segmentPrices: payload.segmentPrices }
        )
      }

      // Update route name, duration and saved route fares.

      const { segmentPrices, ...routeFields } = payload
      const response = await api.patch(
        `/agency/routes/${routeId}`,
        stops === null
          ? { ...routeFields, segmentPrices }
          : routeFields
      )

      return {
        routeId,
        data: response.data,
      }
    },

    onSuccess: ({ routeId }) => {
      queryClient.invalidateQueries({
        queryKey: ['agency-routes'],
      })
      queryClient.invalidateQueries({
        queryKey: ['agency-trip-form-routes'],
      })

      queryClient.invalidateQueries({
        queryKey: ['agency-route-details', routeId],
      })

      toast.success(text.updated)

      closeForm()
    },

    onError: (error) => {
      toast.error(
        error.response?.data?.message ||
          text.updateError
      )
    },
  })

  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending

  // ======================================
  // FORM OPENING
  // ======================================

  function openCreateForm() {
    setEditingRoute(null)
    setDetailsRouteId(null)
    setDetailsMode(null)

    resetForm()
    setRoutePriceValues({})

    setFormOpen(true)
  }

  function openEditForm(route) {
    setEditingRoute(route)

    setDetailsRouteId(route.id)
    setDetailsMode('edit')

    setForm({
      name: route.name || '',

      estimatedDurationMinutes:
        route.estimated_duration_minutes ?? '',

      stationIds: [],
    })
    setRoutePriceValues({})

    setFormOpen(true)
  }

  // ======================================
  // STATION FORM FUNCTIONS
  // ======================================

  function updateStation(index, stationId) {
    setForm((current) => ({
      ...current,

      stationIds: current.stationIds.map((id, i) =>
        i === index ? stationId : id
      ),
    }))
  }

  function addIntermediateStop() {
    setForm((current) => {
      const lastStation =
        current.stationIds[current.stationIds.length - 1]

      return {
        ...current,

        stationIds: [
          ...current.stationIds.slice(0, -1),
          '',
          lastStation,
        ],
      }
    })
  }

  function removeIntermediateStop(index) {
    setForm((current) => ({
      ...current,

      stationIds: current.stationIds.filter(
        (_, i) => i !== index
      ),
    }))
  }

  function moveIntermediateStop(index, direction) {
    setForm((current) => {
      const stationIds = [...current.stationIds]

      const targetIndex = index + direction

      // Origin and destination must remain fixed
      if (
        index <= 0 ||
        index >= stationIds.length - 1 ||
        targetIndex <= 0 ||
        targetIndex >= stationIds.length - 1
      ) {
        return current
      }

      ;[stationIds[index], stationIds[targetIndex]] = [
        stationIds[targetIndex],
        stationIds[index],
      ]

      return {
        ...current,
        stationIds,
      }
    })
  }

  // ======================================
  // COMPARE EXISTING STOPS
  // ======================================

  function haveStopsChanged() {
    if (!editingRoute || !editingDetailsReady) {
      return false
    }

    const oldStationIds = [...selectedRoute.stops]
      .sort((a, b) => a.stop_order - b.stop_order)
      .map((stop) => stop.station_id)

    return (
      JSON.stringify(oldStationIds) !==
      JSON.stringify(form.stationIds)
    )
  }

  // ======================================
  // SUBMIT FORM
  // ======================================

  function handleSubmit(event) {
    event.preventDefault()

    const name = form.name.trim()

    const duration =
      form.estimatedDurationMinutes === ''
        ? null
        : Number(form.estimatedDurationMinutes)

    // Validate route name

    if (name.length < 3 || name.length > 180) {
      toast.error(text.requiredFields)
      return
    }

    // Validate duration

    if (
      form.estimatedDurationMinutes !== '' &&
      (!Number.isInteger(duration) || duration < 1)
    ) {
      toast.error(
        isEN
          ? 'Enter a valid duration.'
          : 'Andika igihe cy’urugendo cyemewe.'
      )

      return
    }

    // ==================================
    // UPDATE EXISTING ROUTE
    // ==================================

    if (editingRoute) {
      if (!editingDetailsReady) {
        toast.error(text.editingLoadError)
        return
      }

      const stationIds = form.stationIds

      if (
        stationIds.length < 2 ||
        stationIds.some((id) => !id)
      ) {
        toast.error(text.requiredFields)
        return
      }

      if (
        new Set(stationIds).size !== stationIds.length
      ) {
        toast.error(text.duplicateStations)
        return
      }

      const stopsChanged = haveStopsChanged()

      // Do not change stations for a route with trips.

      if (routeHasTrips && stopsChanged) {
        toast.error(text.lockedRouteDescription)
        return
      }

      // Backend also checks trips and bookings.
      // We send null when stops did not change.

      const normalizedSegmentPrices = formSegmentPrices.map((segment) => ({
        fromStationId: segment.fromStationId,
        toStationId: segment.toStationId,
        price: String(segment.price ?? '').trim(),
      }))

      const invalidPrice = normalizedSegmentPrices.some((segment) => {
        const value = Number(segment.price)
        return !/^\d{1,10}(?:\.\d{1,2})?$/.test(segment.price) ||
          !Number.isFinite(value) || value <= 0
      })

      if (invalidPrice) {
        toast.error(isEN
          ? 'Enter a valid fare for every consecutive pair of stops.'
          : 'Shyiramo igiciro cyemewe hagati ya buri magare abiri akurikirana.')
        return
      }

      const stopsPayload = stopsChanged
        ? stationIds.map((stationId) => ({
            stationId,
            arrivalOffsetMinutes: null,
            departureOffsetMinutes: null,
          }))
        : null

      updateMutation.mutate({
        routeId: editingRoute.id,

        payload: {
          name,
          estimatedDurationMinutes: duration,
          segmentPrices: normalizedSegmentPrices,
        },

        stops: stopsPayload,
      })

      return
    }

    // ==================================
    // CREATE NEW ROUTE
    // ==================================

    const stationIds = form.stationIds

    if (
      stationIds.length < 2 ||
      stationIds.some((id) => !id)
    ) {
      toast.error(text.requiredFields)
      return
    }

    if (
      new Set(stationIds).size !== stationIds.length
    ) {
      toast.error(text.duplicateStations)
      return
    }

    const normalizedSegmentPrices = formSegmentPrices.map((segment) => ({
      fromStationId: segment.fromStationId,
      toStationId: segment.toStationId,
      price: String(segment.price ?? '').trim(),
    }))

    const invalidPrice = normalizedSegmentPrices.some((segment) => {
      const value = Number(segment.price)
      return !/^\d{1,10}(?:\.\d{1,2})?$/.test(segment.price) ||
        !Number.isFinite(value) || value <= 0
    })

    if (invalidPrice) {
      toast.error(isEN
        ? 'Enter a valid fare for every consecutive pair of stops.'
        : 'Shyiramo igiciro cyemewe hagati ya buri magare abiri akurikirana.')
      return
    }

    const payload = {
      name,

      originStationId: stationIds[0],

      destinationStationId:
        stationIds[stationIds.length - 1],

      estimatedDurationMinutes: duration,

      stops: stationIds.map((stationId) => ({
        stationId,
        arrivalOffsetMinutes: null,
        departureOffsetMinutes: null,
      })),

      segmentPrices: normalizedSegmentPrices,
    }

    createMutation.mutate(payload)
  }

  // ======================================
  // SEARCH FILTER
  // ======================================

  const filteredRoutes = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    if (!keyword) {
      return routes
    }

    return routes.filter((route) =>
      [
        route.name,
        route.origin_station_name,
        route.destination_station_name,
      ]
        .filter(Boolean)
        .some((value) =>
          value.toLowerCase().includes(keyword)
        )
    )
  }, [routes, search])

  // ======================================
  // STATION SELECT
  // ======================================

  function renderStationSelect(index, label, disabled = false) {
    const selectedId = form.stationIds[index]

    const selectedElsewhere =
      form.stationIds.filter(
        (id, i) => i !== index && id
      )

    const availableStations = stations.filter(
      (station) =>
        !selectedElsewhere.includes(station.id)
    )

    return (
      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
          {label}

          {index > 0 &&
            index < form.stationIds.length - 1 && (
              <span className="ml-2 text-xs font-normal text-slate-400">
                #{index + 1}
              </span>
            )}
        </label>

        <select
          value={selectedId || ''}
          onChange={(event) =>
            updateStation(index, event.target.value)
          }
          required
          disabled={disabled || stationsLoading}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-[#111D30] dark:text-white"
        >
          <option value="">
            {text.selectStation}
          </option>

          {availableStations.map((station) => (
            <option
              key={station.id}
              value={station.id}
            >
              {station.name} — {station.city}
            </option>
          ))}
        </select>
      </div>
    )
  }

  // ======================================
  // ROUTE DETAILS FUNCTIONS
  // ======================================

  function openRouteDetails(routeId) {
    setDetailsRouteId(routeId)
    setDetailsMode('view')
  }

  function closeRouteDetails() {
    setDetailsRouteId(null)
    setDetailsMode(null)
  }

  // ======================================
  // RENDER
  // ======================================

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-2.5 text-white shadow-lg shadow-blue-600/20">
              <RouteIcon size={23} />
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight">
              {text.title}
            </h1>
          </div>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {text.description}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          disabled={
            stationsLoading ||
            stationsError ||
            stations.length < 2
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={19} />

          {text.addRoute}
        </button>
      </div>

      {/* CREATE / EDIT FORM */}

      {formOpen && (
        <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm dark:border-blue-500/20 dark:bg-[#0D1626]">

          {/* FORM HEADER */}

          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
            <div>
              <h2 className="font-extrabold">
                {editingRoute
                  ? text.edit
                  : text.addRoute}
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {editingRoute
                  ? text.editDescription
                  : text.createDescription}
              </p>
            </div>

            <button
              type="button"
              onClick={closeForm}
              disabled={isSaving}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
              aria-label={text.cancel}
            >
              <X size={20} />
            </button>
          </div>

          {/* FORM BODY */}

          <form
            onSubmit={handleSubmit}
            className="space-y-5 p-5 sm:p-6"
          >

            {/* ROUTE NAME */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                {text.routeName}
              </label>

              <input
                type="text"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                maxLength={180}
                required
                placeholder={text.routeNamePlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#111D30] dark:text-white"
              />
            </div>

            {/* DURATION */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                {text.duration}
              </label>

              <input
                type="number"
                min="1"
                step="1"
                value={form.estimatedDurationMinutes}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    estimatedDurationMinutes: event.target.value,
                  }))
                }
                placeholder="180"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#111D30] dark:text-white sm:max-w-xs"
              />
            </div>

            {/* EDIT MODE LOADING */}

            {editingRoute &&
              !editingDetailsReady &&
              !detailsError && (
                <div className="flex items-center gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />

                  {text.loadingDetails}
                </div>
              )}

            {/* EDIT MODE ERROR */}

            {editingRoute && detailsError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
                {text.editingLoadError}

                <button
                  type="button"
                  onClick={() => refetchDetails()}
                  className="ml-2 font-bold underline"
                >
                  {isEN ? 'Try again' : 'Ongera ugerageze'}
                </button>
              </div>
            )}

            {/* ROUTE STOPS */}

            {editingDetailsReady || !editingRoute ? (
              <>
                {/* LOCKED ROUTE WARNING */}

                {editingRoute && routeHasTrips && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/10">
                    <p className="font-bold text-amber-800 dark:text-amber-300">
                      {text.lockedRouteTitle}
                    </p>

                    <p className="mt-1 text-sm text-amber-700 dark:text-amber-200">
                      {text.lockedRouteDescription}
                    </p>
                  </div>
                )}

                {!editingRoute && stationsError && (
                  <p className="text-sm text-red-500">
                    {text.stationsError}
                  </p>
                )}

                {stationsLoading ? (
                  <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                    {text.loadingStations}
                  </div>
                ) : stations.length < 2 ? (
                  <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                    {text.noStations}
                  </p>
                ) : (
                  <div className="space-y-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#111D30]/60">

                    <div className="flex items-center gap-2">
                      <MapPin
                        size={19}
                        className="text-blue-600"
                      />

                      <h3 className="text-sm font-extrabold">
                        {text.stops}
                      </h3>
                    </div>

                    {/* STATION ROWS */}

                    <div className="space-y-4">
                      {form.stationIds.map((_, index) => {
                        const lastIndex =
                          form.stationIds.length - 1

                        const isFirst = index === 0
                        const isLast = index === lastIndex
                        const isIntermediate =
                          !isFirst && !isLast

                        let label = text.intermediate

                        if (isFirst) {
                          label = text.origin
                        }

                        if (isLast) {
                          label = text.destination
                        }

                        const controlsDisabled =
                          Boolean(editingRoute && routeHasTrips)

                        return (
                          <div
                            key={`station-${index}`}
                            className="flex items-end gap-2"
                          >
                            <div className="min-w-0 flex-1">
                              {renderStationSelect(
                                index,
                                label,
                                controlsDisabled
                              )}
                            </div>

                            {isIntermediate && (
                              <div className="mb-0.5 flex shrink-0 items-center gap-1">

                                {/* MOVE UP */}

                                <button
                                  type="button"
                                  onClick={() =>
                                    moveIntermediateStop(index, -1)
                                  }
                                  disabled={
                                    controlsDisabled ||
                                    index === 1
                                  }
                                  title={text.moveUp}
                                  className="rounded-lg border border-slate-200 p-2.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-30 dark:border-slate-700 dark:hover:bg-blue-500/10"
                                >
                                  <ArrowUp size={17} />
                                </button>

                                {/* MOVE DOWN */}

                                <button
                                  type="button"
                                  onClick={() =>
                                    moveIntermediateStop(index, 1)
                                  }
                                  disabled={
                                    controlsDisabled ||
                                    index === lastIndex - 1
                                  }
                                  title={text.moveDown}
                                  className="rounded-lg border border-slate-200 p-2.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-30 dark:border-slate-700 dark:hover:bg-blue-500/10"
                                >
                                  <ArrowDown size={17} />
                                </button>

                                {/* REMOVE */}

                                <button
                                  type="button"
                                  onClick={() =>
                                    removeIntermediateStop(index)
                                  }
                                  disabled={controlsDisabled}
                                  title={text.removeStop}
                                  className="rounded-lg border border-slate-200 p-2.5 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-30 dark:border-slate-700 dark:hover:bg-red-500/10"
                                >
                                  <X size={17} />
                                </button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {/* ADD INTERMEDIATE STOP */}

                    <button
                      type="button"
                      onClick={addIntermediateStop}
                      disabled={Boolean(
                        editingRoute && routeHasTrips
                      )}
                      className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-blue-500/10"
                    >
                      <Plus size={17} />

                      {text.addStop}
                    </button>

                    {/* AGENCY ROUTE FARES */}

                    <div className="space-y-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/5">
                      <div>
                        <h4 className="font-extrabold text-slate-900 dark:text-white">
                          {isEN ? 'Set fares between consecutive stops' : 'Shyiraho ibiciro hagati y’amagaraje akurikirana'}
                        </h4>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {isEN
                            ? 'These fares are saved to your agency routes and reused when you create trips.'
                            : 'Ibi biciro bibikwa kuri routes z’ikigo cyawe, bikongera gukoreshwa igihe utegura trip.'}
                        </p>
                      </div>

                      {formSegmentPrices.map((segment, index) => (
                        <div
                          key={`${segment.fromStationId}-${segment.toStationId}-${index}`}
                          className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-[#111D30] sm:grid-cols-[1fr_180px] sm:items-center"
                        >
                          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                            {segment.fromName}
                            <ArrowRight size={14} className="mx-2 inline text-blue-600" />
                            {segment.toName}
                          </p>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-500">
                              {isEN ? 'Fare (RWF)' : 'Igiciro (RWF)'}
                            </label>
                            <input
                              type="number"
                              min="0.01"
                              max="9999999999.99"
                              step="0.01"
                              value={segment.price}
                              onChange={(event) => {
                                const key = `${segment.fromStationId}:${segment.toStationId}`
                                setRoutePriceValues((current) => ({ ...current, [key]: event.target.value }))
                              }}
                              required
                              disabled={isSaving}
                              placeholder="3200"
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0D1626] dark:text-white"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* AUTOMATIC SUB-ROUTES PREVIEW */}

                    <div className="overflow-hidden rounded-xl border border-blue-100 bg-white dark:border-blue-500/20 dark:bg-[#0D1626]">
                      <div className="flex flex-col justify-between gap-2 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center">
                        <div>
                          <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {text.subRoutesTitle}
                          </h4>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {text.subRoutesDescription}
                          </p>
                        </div>

                        <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                          {formSubRoutes.length} {text.subRoutes}
                        </span>
                      </div>

                      {hasCompleteRouteStops ? (
                        <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                          {formSubRoutes.map((subRoute, index) => (
                            <div
                              key={subRoute.id}
                              className="flex items-center justify-between gap-3 px-4 py-3"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {index + 1}
                                </span>

                                <p className="min-w-0 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                  <span>{subRoute.fromName}</span>
                                  <ArrowRight
                                    size={14}
                                    className="mx-2 inline text-blue-600"
                                  />
                                  <span>{subRoute.toName}</span>
                                </p>
                              </div>
                              <span className="shrink-0 text-xs font-extrabold text-blue-700 dark:text-blue-300">
                                {subRoute.price === null
                                  ? (isEN ? 'Fare incomplete' : 'Igiciro ntikiruzura')
                                  : formatMoney(subRoute.price, 'RWF')}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
                          {text.completeStopsForPreview}
                        </p>
                      )}

                      <p className="border-t border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                        {text.subRoutesNote}
                      </p>
                    </div>
                  </div>
                )}
              </>
            ) : null}

            {/* FORM ACTIONS */}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeForm}
                disabled={isSaving}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {text.cancel}
              </button>

              <button
                type="submit"
                disabled={
                  isSaving ||
                  stationsLoading ||
                  (editingRoute && !editingDetailsReady) ||
                  (editingRoute && detailsError) ||
                  (!editingRoute && stations.length < 2)
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={18} />
                )}

                {editingRoute
                  ? text.update
                  : text.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SEARCH */}

      <div className="relative">
        <MapPin
          size={19}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          type="search"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder={text.search}
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#0D1626] dark:text-white"
        />
      </div>

      {/* ROUTES LIST */}

      {routesLoading ? (
        <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-500">
          <LoaderCircle
            size={22}
            className="animate-spin"
          />

          {text.loading}
        </div>
      ) : routesError ? (
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-500/20 dark:bg-[#0D1626]">
          <p className="text-sm text-red-500">
            {text.loadError}
          </p>

          <button
            type="button"
            onClick={() => refetchRoutes()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white"
          >
            <RefreshCw size={16} />

            {isEN ? 'Try again' : 'Ongera ugerageze'}
          </button>
        </div>
      ) : filteredRoutes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-[#0D1626]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10">
            <RouteIcon size={27} />
          </div>

          <h3 className="mt-4 font-extrabold">
            {text.noRoutes}
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {text.noRoutesDescription}
          </p>

          {!search && (
            <button
              type="button"
              onClick={openCreateForm}
              disabled={stations.length < 2}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              <Plus size={18} />

              {text.addRoute}
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredRoutes.map((route) => (
            <article
              key={route.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 dark:border-slate-800 dark:bg-[#0D1626] dark:hover:border-blue-500/30"
            >
              {/* CARD HEADER */}

              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    <BusFront size={22} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate font-extrabold">
                      {route.name}
                    </h3>

                    <span
                      className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        route.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {route.status === 'active'
                        ? text.active
                        : text.inactive}
                    </span>
                  </div>
                </div>

                {/* CARD ACTIONS */}

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openRouteDetails(route.id)
                    }
                    title={text.viewDetails}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-blue-600 transition hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-blue-500/10"
                  >
                    <Eye size={14} />

                    {text.viewDetails}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditForm(route)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-blue-500/10"
                  >
                    <Pencil size={14} />

                    {text.edit}
                  </button>
                </div>
              </div>

              {/* ROUTE STATIONS */}

              <div className="mt-5 flex items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-[#111D30]">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    {text.origin}
                  </p>

                  <p className="mt-1 truncate text-sm font-bold">
                    {route.origin_station_name}
                  </p>
                </div>

                <ArrowRight
                  size={20}
                  className="shrink-0 text-blue-600"
                />

                <div className="min-w-0 flex-1 text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    {text.destination}
                  </p>

                  <p className="mt-1 truncate text-sm font-bold">
                    {route.destination_station_name}
                  </p>
                </div>
              </div>

              {/* ROUTE STATISTICS */}

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#111D30]">
                  <MapPin
                    size={17}
                    className="text-blue-600"
                  />

                  <p className="mt-2 text-lg font-extrabold">
                    {route.total_stops ?? 0}
                  </p>

                  <p className="text-[11px] text-slate-500">
                    {text.stops}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#111D30]">
                  <Clock3
                    size={17}
                    className="text-blue-600"
                  />

                  <p className="mt-2 text-lg font-extrabold">
                    {route.estimated_duration_minutes ?? '—'}
                  </p>

                  <p className="text-[11px] text-slate-500">
                    {text.minutes}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#111D30]">
                  <BusFront
                    size={17}
                    className="text-blue-600"
                  />

                  <p className="mt-2 text-lg font-extrabold">
                    {route.total_trips ?? 0}
                  </p>

                  <p className="text-[11px] text-slate-500">
                    {text.trips}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#111D30]">
                  <RouteIcon
                    size={17}
                    className="text-blue-600"
                  />

                  <p className="mt-2 text-lg font-extrabold">
                    {(() => {
                      const stopCount = Number(route.total_stops || 0)
                      return stopCount >= 2
                        ? (stopCount * (stopCount - 1)) / 2
                        : 0
                    })()}
                  </p>

                  <p className="text-[11px] text-slate-500">
                    {text.subRoutes}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#111D30]">
                  <Wallet size={17} className="text-blue-600" />

                  <p className="mt-2 text-sm font-extrabold">
                    {Number(route.is_fully_priced) === 1
                      ? formatMoney(route.route_price)
                      : (isEN ? 'Incomplete' : 'Ntibiruzura')}
                  </p>

                  <p className="text-[11px] text-slate-500">
                    {isEN ? 'Registered route fare' : 'Igiciro cy’inzira'}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ROUTE DETAILS MODAL */}

      {detailsMode === 'view' && detailsRouteId && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeRouteDetails()
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="route-details-title"
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0D1626]"
          >

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-800">
              <div className="min-w-0">
                <h2
                  id="route-details-title"
                  className="truncate text-lg font-extrabold"
                >
                  {detailsLoading
                    ? text.loadingDetails
                    : selectedRoute?.name || text.routeDetails}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {text.routeDetails}
                </p>
              </div>

              <button
                type="button"
                onClick={closeRouteDetails}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={text.close}
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL CONTENT */}

            <div className="p-5">
              {detailsLoading ? (
                <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-slate-500">
                  <LoaderCircle
                    size={22}
                    className="animate-spin"
                  />

                  {text.loadingDetails}
                </div>
              ) : detailsError ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-red-500">
                    {text.detailsError}
                  </p>

                  <button
                    type="button"
                    onClick={() => refetchDetails()}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white"
                  >
                    <RefreshCw size={16} />

                    {isEN ? 'Try again' : 'Ongera ugerageze'}
                  </button>
                </div>
              ) : selectedRoute ? (
                <>
                  {/* ROUTE SUMMARY */}

                  <div className="mb-6 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-4 dark:bg-[#111D30]">
                      <p className="text-xs text-slate-500">
                        {text.duration}
                      </p>

                      <p className="mt-2 text-xl font-extrabold">
                        {selectedRoute.estimated_duration_minutes ?? '—'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4 dark:bg-[#111D30]">
                      <p className="text-xs text-slate-500">
                        {text.stops}
                      </p>

                      <p className="mt-2 text-xl font-extrabold">
                        {selectedRouteStops.length}
                      </p>
                    </div>
                  </div>

                  {/* JOURNEY SEQUENCE */}

                  <h3 className="mb-4 font-extrabold">
                    {text.journeySequence}
                  </h3>

                  {selectedRouteStops.length > 0 ? (
                    <div className="space-y-0">
                      {selectedRouteStops.map(
                        (stop, index) => {
                          const first = index === 0

                          const last =
                            index === selectedRouteStops.length - 1

                          let stopType = text.intermediateLabel

                          if (first) {
                            stopType = text.originLabel
                          } else if (last) {
                            stopType = text.destinationLabel
                          }

                          return (
                            <div
                              key={stop.id}
                              className="relative flex gap-4 pb-6 last:pb-0"
                            >
                              <div className="flex flex-col items-center">
                                <div
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                                    first
                                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                                      : last
                                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                                  }`}
                                >
                                  {index + 1}
                                </div>

                                {!last && (
                                  <div className="mt-1 min-h-8 w-0.5 flex-1 bg-slate-200 dark:bg-slate-700" />
                                )}
                              </div>

                              <div className="min-w-0 flex-1 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <h4 className="font-bold">
                                      {stop.station_name}
                                    </h4>

                                    <p className="mt-1 text-xs text-slate-500">
                                      {stop.city}

                                      {stop.district
                                        ? `, ${stop.district}`
                                        : ''}
                                    </p>
                                  </div>

                                  <span
                                    className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                                      first
                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                                        : last
                                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                                          : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                                    }`}
                                  >
                                    {stopType}
                                  </span>
                                </div>

                                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                                  <div>
                                    <p className="text-slate-400">
                                      {text.arrival}
                                    </p>

                                    <p className="mt-1 font-semibold">
                                      {stop.arrival_offset_minutes == null
                                        ? '—'
                                        : `${stop.arrival_offset_minutes} min`}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-slate-400">
                                      {text.departure}
                                    </p>

                                    <p className="mt-1 font-semibold">
                                      {stop.departure_offset_minutes == null
                                        ? '—'
                                        : `${stop.departure_offset_minutes} min`}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )
                        }
                      )}
                    </div>
                  ) : (
                    <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500 dark:bg-[#111D30]">
                      {text.noStops}
                    </p>
                  )}

                  {/* AUTOMATIC SUB-ROUTES */}

                  {detailsSubRoutes.length > 0 && (
                    <div className="mt-8 overflow-hidden rounded-xl border border-blue-100 dark:border-blue-500/20">
                      <div className="flex flex-col justify-between gap-2 border-b border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#111D30] sm:flex-row sm:items-center">
                        <div>
                          <h3 className="font-extrabold">
                            {text.subRoutesTitle}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {text.subRoutesNote}
                          </p>
                        </div>

                        <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                          {detailsSubRoutes.length} {text.subRoutes}
                        </span>
                      </div>

                      <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                        {detailsSubRoutes.map((subRoute, index) => (
                          <div
                            key={subRoute.id}
                            className="flex items-center gap-3 px-4 py-3"
                          >
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {index + 1}
                            </span>

                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                {subRoute.fromName}
                                <ArrowRight
                                  size={14}
                                  className="mx-2 inline text-blue-600"
                                />
                                {subRoute.toName}
                              </p>
                              <p className="mt-1 text-xs font-bold text-blue-600 dark:text-blue-400">
                                {subRoute.price === null
                                  ? (isEN ? 'Fare not configured' : 'Igiciro ntikirashyirwaho')
                                  : `${formatMoney(subRoute.price, 'RWF')}`}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>

            {/* MODAL FOOTER */}

            <div className="flex justify-end border-t border-slate-100 p-5 dark:border-slate-800">
              <button
                type="button"
                onClick={closeRouteDetails}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
              >
                {text.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AgencyRoutesPage
