
import { useState } from 'react'
import { useNavigate } from 'react-router'

import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import {
  BusFront,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  X,
  AlertCircle,
  CheckCircle2,
  Activity,
  CalendarDays,
  ArrowUpRight,
  Armchair,
  Wrench,
  Power,
  Save,
  Info,
} from 'lucide-react'

import { toast } from 'sonner'

import { useLanguage } from '../../context/LanguageContext'
import api from '../../lib/api'

// ==========================================
// HELPERS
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
    }
  ).format(date)
}

function getRowLabel(number) {
  let value = number
  let label = ''

  while (value > 0) {
    value--
    label = String.fromCharCode(65 + (value % 26)) + label
    value = Math.floor(value / 26)
  }

  return label
}

// ==========================================
// GENERATE SEAT LAYOUT
// ==========================================

function generateSeatLayout(totalSeats, layout, seatType) {
  const columnPositions =
    layout === '2+1'
      ? [1, 2, 4]
      : [1, 2, 4, 5]

  const seats = []

  for (let index = 0; index < totalSeats; index++) {
    const row = Math.floor(index / columnPositions.length) + 1
    const position = index % columnPositions.length

    seats.push({
      seat_number: `${getRowLabel(row)}${position + 1}`,
      seat_type: seatType,
      seat_row: row,
      seat_column: columnPositions[position],
    })
  }

  return seats
}

// ==========================================
// BUS STATUS
// ==========================================

function BusStatus({ status, isEN }) {
  const config = {
    active: {
      label: isEN ? 'Active' : 'Irakora',
      style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
    },

    inactive: {
      label: isEN ? 'Inactive' : 'Ntabwo ikora',
      style: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
    },

    maintenance: {
      label: isEN ? 'Maintenance' : 'Mu isanwa',
      style: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
    },
  }

  const item = config[status] || config.inactive

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${item.style}`}>
      {item.label}
    </span>
  )
}

// ==========================================
// STAT CARD
// ==========================================

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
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

      <h3 className="mt-1 text-2xl font-extrabold tracking-tight">
        {formatNumber(value)}
      </h3>

    </div>
  )
}

// ==========================================
// LOADING SKELETON
// ==========================================

function BusSkeleton() {
  return (
    <div className="animate-pulse space-y-4">

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>

      <div className="h-16 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800" />

    </div>
  )
}

// ==========================================
// INITIAL FORM DATA
// ==========================================

const initialForm = {
  plate_number: '',
  bus_name: '',
  bus_type: 'Standard',
  status: 'active',

  seat_count: '',
  seat_layout: '2+2',
  seat_type: 'standard',
}

// ==========================================
// MAIN PAGE
// ==========================================

function AgencyBusesPage() {
  const navigate = useNavigate()

  const { language } = useLanguage()
  const isEN = language === 'EN'

  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingBus, setEditingBus] = useState(null)
  const [form, setForm] = useState(initialForm)

  // ========================================
  // TRANSLATIONS
  // ========================================

  const text = {
    title: isEN ? 'Bus Management' : 'Imicungire y’Imodoka',

    description: isEN
      ? 'Register buses and configure their seats.'
      : 'Andikisha imodoka n’imyanya yayo icyarimwe.',

    addBus: isEN ? 'Register New Bus' : 'Andikisha Imodoka',

    totalBuses: isEN ? 'Total buses' : 'Imodoka zose',

    activeBuses: isEN ? 'Active buses' : 'Imodoka zikora',

    maintenance: isEN ? 'Under maintenance' : 'Imodoka mu isanwa',

    totalSeats: isEN ? 'Total seats' : 'Imyanya yose',

    search: isEN
      ? 'Search by plate number or bus name...'
      : 'Shakisha ukoresheje plaque cyangwa izina...',

    allBuses: isEN ? 'All buses' : 'Imodoka zose',

    plate: isEN ? 'Plate number' : 'Plaque',

    busName: isEN ? 'Bus name' : 'Izina ry’imodoka',

    busType: isEN ? 'Bus type' : 'Ubwoko bw’imodoka',

    seats: isEN ? 'Seats' : 'Imyanya',

    status: isEN ? 'Status' : 'Imiterere',

    date: isEN ? 'Date added' : 'Itariki yongewemo',

    actions: isEN ? 'Actions' : 'Ibikorwa',

    manageSeats: isEN ? 'Manage seats' : 'Cunga imyanya',

    edit: isEN ? 'Edit' : 'Hindura',

    activate: isEN ? 'Activate' : 'Ongera ukore',

    deactivate: isEN ? 'Deactivate' : 'Hagarika',

    addTitle: isEN
      ? 'Register New Bus'
      : 'Andikisha Imodoka Nshya',

    editTitle: isEN
      ? 'Update Bus Information'
      : 'Hindura Amakuru y’Imodoka',

    busDetails: isEN
      ? 'Bus information'
      : 'Amakuru y’imodoka',

    seatConfiguration: isEN
      ? 'Seat configuration'
      : 'Gushyiraho imyanya',

    seatCount: isEN
      ? 'Total number of seats'
      : 'Umubare w’imyanya',

    seatLayout: isEN
      ? 'Seating arrangement'
      : 'Imiterere y’imyanya',

    layout22: isEN
      ? '2 + 2 (Four seats per row)'
      : '2 + 2 (Imyanya ine kuri buri murongo)',

    layout21: isEN
      ? '2 + 1 (Three seats per row)'
      : '2 + 1 (Imyanya itatu kuri buri murongo)',

    seatType: isEN
      ? 'Default seat type'
      : 'Ubwoko bw’imyanya',

    standard: 'Standard',

    vip: 'VIP',

    accessible: isEN
      ? 'Accessible'
      : 'Ufasha abafite ubumuga',

    seatPreview: isEN
      ? 'Seat layout preview'
      : 'Uko imyanya izaba iteye',

    aisle: isEN ? 'AISLE' : 'INZIRA',

    seatsReady: isEN
      ? 'Seats ready to be registered'
      : 'Imyanya yiteguye kwandikwa',

    addTitleDescription: isEN
      ? 'Enter bus details and configure all passenger seats.'
      : 'Andika amakuru y’imodoka kandi utegure imyanya yose y’abagenzi.',

    editDescription: isEN
      ? 'Update the bus information.'
      : 'Hindura amakuru y’imodoka.',

    save: isEN
      ? 'Register Bus & Seats'
      : 'Bika Imodoka n’Imyanya',

    update: isEN
      ? 'Update Bus'
      : 'Hindura Imodoka',

    cancel: isEN ? 'Cancel' : 'Hagarika',

    saving: isEN
      ? 'Registering bus and seats...'
      : 'Turimo kubika imodoka n’imyanya...',

    platePlaceholder: isEN
      ? 'e.g. RAB 123 A'
      : 'Urugero: RAB 123 A',

    busNamePlaceholder: isEN
      ? 'Enter bus name'
      : 'Andika izina ry’imodoka',

    busTypePlaceholder: isEN
      ? 'e.g. Standard, VIP, Minibus'
      : 'Urugero: Standard, VIP, Minibus',

    noBuses: isEN
      ? 'No buses registered yet.'
      : 'Nta modoka zirashyirwa muri system.',

    noSearchResults: isEN
      ? 'No buses match your search.'
      : 'Nta modoka ijyanye n’icyo washakishije.',

    noBusesDescription: isEN
      ? 'Register your first bus to get started.'
      : 'Tangira wandikisha imodoka ya mbere y’ikigo cyawe.',

    error: isEN
      ? 'Unable to load buses.'
      : 'Ntibyashobotse kubona imodoka.',

    retry: isEN ? 'Try again' : 'Ongera ugerageze',

    refresh: isEN ? 'Refresh' : 'Ongera uvugurure',

    addSuccess: isEN
      ? 'Bus and seats registered successfully.'
      : 'Imodoka n’imyanya yayo byabitswe neza.',

    updateSuccess: isEN
      ? 'Bus updated successfully.'
      : 'Amakuru y’imodoka yahinduwe neza.',

    statusSuccess: isEN
      ? 'Bus status updated.'
      : 'Imiterere y’imodoka yahinduwe neza.',

    formError: isEN
      ? 'Please check the information you entered.'
      : 'Ongera urebe amakuru wanditse.',

    emptyRequired: isEN
      ? 'All bus fields are required.'
      : 'Ugomba kuzuza amakuru yose y’imodoka.',

    invalidSeatCount: isEN
      ? 'Enter a valid seat count between 1 and 200.'
      : 'Shyiramo umubare w’imyanya uri hagati ya 1 na 200.',

    active: isEN ? 'Active' : 'Irakora',

    inactive: isEN ? 'Inactive' : 'Ntabwo ikora',

    busManagement: isEN ? 'Agency fleet' : 'Imodoka z’ikigo',

    updated: isEN
      ? 'Information retrieved from your agency database.'
      : 'Amakuru ava muri database y’ikigo cyawe.',

    seatInformation: isEN
      ? 'All seats will be saved together with this bus.'
      : 'Imyanya yose izabikwa hamwe n’iyi modoka mu gikorwa kimwe.',

    noSeatPreview: isEN
      ? 'Enter the number of seats to generate a preview.'
      : 'Andika umubare w’imyanya kugira ngo ubone uko izaba iteye.',

    rows: isEN ? 'Rows' : 'Imirongo',

    manageSeatHint: isEN
      ? 'You can update seat details later.'
      : 'Ushobora guhindura imyanya nyuma yo kubika imodoka.',
  }

  // ========================================
  // FORM DERIVED DATA
  // ========================================

  const numericSeatCount = Number(form.seat_count)

  const seatPreview =
    !editingBus &&
    Number.isInteger(numericSeatCount) &&
    numericSeatCount >= 1 &&
    numericSeatCount <= 200
      ? generateSeatLayout(
          numericSeatCount,
          form.seat_layout,
          form.seat_type
        )
      : []

  const seatsPerRow =
    form.seat_layout === '2+1' ? 3 : 4

  const previewRowCount = Math.ceil(
    seatPreview.length / seatsPerRow
  )

  // ========================================
  // FETCH BUSES
  // ========================================

  const {
    data: response,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['agency-buses', search],

    queryFn: async () => {
      const result = await api.get(
        '/agency/buses',
        {
          params: search.trim()
            ? { search: search.trim() }
            : {},
        }
      )

      return result.data
    },

    staleTime: 30 * 1000,
    retry: 1,
    refetchOnWindowFocus: true,
  })

  const buses = response?.data || []

  // ========================================
  // STATISTICS
  // ========================================

  const totalBuses = buses.length

  const activeBuses = buses.filter(
    (bus) => bus.status === 'active'
  ).length

  const maintenanceBuses = buses.filter(
    (bus) => bus.status === 'maintenance'
  ).length

  const totalSeats = buses.reduce(
    (total, bus) => total + Number(bus.total_seats || 0),
    0
  )

  // ========================================
  // SAVE BUS AND SEATS MUTATION
  // ========================================

  const saveMutation = useMutation({
    mutationFn: async ({ busId, payload }) => {
      if (busId) {
        return api.patch(
          `/agency/buses/${busId}`,
          payload
        )
      }

      return api.post(
        '/agency/buses',
        payload
      )
    },

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['agency-buses'],
      })

      queryClient.invalidateQueries({
        queryKey: ['agency-dashboard'],
      })

      toast.success(
        variables.busId
          ? text.updateSuccess
          : text.addSuccess
      )

      setModalOpen(false)
      setEditingBus(null)
      setForm(initialForm)
    },

    onError: (error) => {
      toast.error(
        error?.response?.data?.message ||
        text.formError
      )
    },
  })

  // ========================================
  // CHANGE BUS STATUS
  // ========================================

  const statusMutation = useMutation({
    mutationFn: async ({ busId, status }) => {
      return api.patch(
        `/agency/buses/${busId}`,
        { status }
      )
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['agency-buses'],
      })

      queryClient.invalidateQueries({
        queryKey: ['agency-dashboard'],
      })

      toast.success(text.statusSuccess)
    },

    onError: (error) => {
      toast.error(
        error?.response?.data?.message ||
        text.formError
      )
    },
  })

  // ========================================
  // MODAL FUNCTIONS
  // ========================================

  function openCreateModal() {
    setEditingBus(null)
    setForm(initialForm)
    setModalOpen(true)
  }

  function openEditModal(bus) {
    setEditingBus(bus)

    setForm({
      ...initialForm,
      plate_number: bus.plate_number || '',
      bus_name: bus.bus_name || '',
      bus_type: bus.bus_type || 'Standard',
      status: bus.status || 'active',
    })

    setModalOpen(true)
  }

  function closeModal() {
    if (saveMutation.isPending) return

    setModalOpen(false)
    setEditingBus(null)
    setForm(initialForm)
  }

  // ========================================
  // FORM HANDLERS
  // ========================================

  function handleFormChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // ========================================
  // SUBMIT BUS FORM
  // ========================================

  function handleSubmit(event) {
    event.preventDefault()

    const plateNumber = form.plate_number.trim().toUpperCase()
    const busName = form.bus_name.trim()
    const busType = form.bus_type.trim()

    if (!plateNumber || !busName || !busType) {
      toast.error(text.emptyRequired)
      return
    }

    const payload = {
      plate_number: plateNumber,
      bus_name: busName,
      bus_type: busType,
    }

    if (editingBus) {
      // Editing bus information only.
      // Existing seats are not replaced.

      payload.status = form.status
    } else {
      // New bus must contain seat configuration.

      const count = Number(form.seat_count)

      if (
        !Number.isInteger(count) ||
        count < 1 ||
        count > 200
      ) {
        toast.error(text.invalidSeatCount)
        return
      }

      const seats = generateSeatLayout(
        count,
        form.seat_layout,
        form.seat_type
      )

      payload.seats = seats
    }

    saveMutation.mutate({
      busId: editingBus?.id || null,
      payload,
    })
  }

  // ========================================
  // CHANGE BUS STATUS
  // ========================================

  function toggleBusStatus(bus) {
    const nextStatus =
      bus.status === 'active'
        ? 'inactive'
        : 'active'

    const confirmed = window.confirm(
      isEN
        ? `Are you sure you want to set this bus to ${nextStatus}?`
        : 'Urashaka guhindura imiterere y’iyi modoka?'
    )

    if (!confirmed) return

    statusMutation.mutate({
      busId: bus.id,
      status: nextStatus,
    })
  }

  // ========================================
  // LOADING
  // ========================================

  if (isPending) {
    return (
      <div className="space-y-4">

        <p className="text-sm text-slate-500 dark:text-slate-400">
          {isEN ? 'Loading buses...' : 'Imodoka zirimo gufunguka...'}
        </p>

        <BusSkeleton />

      </div>
    )
  }

  // ========================================
  // ERROR
  // ========================================

  if (isError || !response?.success) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">

        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-7 text-center dark:border-red-500/20 dark:bg-[#0D1626]">

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400">
            <AlertCircle size={28} />
          </div>

          <h2 className="mt-5 text-lg font-bold">
            {text.error}
          </h2>

          <p className="mt-3 break-words text-sm text-slate-500 dark:text-slate-400">
            {error?.response?.data?.message || text.error}
          </p>

          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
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
  // PAGE UI
  // ========================================

  return (
    <div className="mx-auto max-w-[1600px] space-y-8">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>

          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Activity size={16} />
            {text.busManagement}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {text.title}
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
            title={text.refresh}
            className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D1626] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={19}
              className={isFetching ? 'animate-spin' : ''}
            />
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
          >
            <Plus size={19} />
            {text.addBus}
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
            {text.allBuses}
          </p>

          <p className="mt-1 text-xs leading-5 text-emerald-700 dark:text-emerald-400">
            {text.updated}
          </p>

        </div>

      </div>

      {/* STATISTICS */}

      <section>

        <h2 className="mb-4 text-lg font-bold">
          {text.allBuses}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title={text.totalBuses}
            value={totalBuses}
            icon={BusFront}
            color="blue"
          />

          <StatCard
            title={text.activeBuses}
            value={activeBuses}
            icon={Power}
            color="emerald"
          />

          <StatCard
            title={text.maintenance}
            value={maintenanceBuses}
            icon={Wrench}
            color="amber"
          />

          <StatCard
            title={text.totalSeats}
            value={totalSeats}
            icon={Armchair}
            color="violet"
          />

        </div>

      </section>

      {/* BUS TABLE */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">

        {/* TABLE HEADER */}

        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 dark:border-slate-800 sm:flex-row sm:items-center">

          <div>

            <h2 className="font-bold">
              {text.allBuses}
            </h2>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {formatNumber(totalBuses)} {isEN ? 'registered buses' : 'imodoka zashyizwe muri system'}
            </p>

          </div>

          <div className="relative w-full sm:max-w-xs">

            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={text.search}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
            />

          </div>

        </div>

        {/* TABLE */}

        <div className="overflow-x-auto">

          <table className="w-full min-w-[850px] text-left">

            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400 dark:bg-slate-900/50">

              <tr>

                <th className="px-5 py-4 font-semibold">
                  {text.plate}
                </th>

                <th className="px-5 py-4 font-semibold">
                  {text.busName}
                </th>

                <th className="px-5 py-4 font-semibold">
                  {text.busType}
                </th>

                <th className="px-5 py-4 font-semibold">
                  {text.seats}
                </th>

                <th className="px-5 py-4 font-semibold">
                  {text.status}
                </th>

                <th className="px-5 py-4 font-semibold">
                  {text.date}
                </th>

                <th className="px-5 py-4 text-right font-semibold">
                  {text.actions}
                </th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">

              {buses.length > 0 ? (

                buses.map((bus) => (

                  <tr
                    key={bus.id}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10">
                          <BusFront size={19} />
                        </div>

                        <span className="text-sm font-bold">
                          {bus.plate_number}
                        </span>

                      </div>

                    </td>

                    <td className="px-5 py-4 text-sm font-semibold">
                      {bus.bus_name}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-500 dark:text-slate-400">
                      {bus.bus_type}
                    </td>

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-2">

                        <Armchair
                          size={17}
                          className="text-blue-600"
                        />

                        <span className="text-sm font-semibold">
                          {formatNumber(bus.total_seats)}
                        </span>

                        <span className="text-xs text-slate-400">
                          ({formatNumber(bus.active_seats)} {isEN ? 'active' : 'zikora'})
                        </span>

                      </div>

                    </td>

                    <td className="px-5 py-4">

                      <BusStatus
                        status={bus.status}
                        isEN={isEN}
                      />

                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(bus.created_at, language)}
                    </td>

                    {/* ACTIONS */}

                    <td className="px-5 py-4">

                      <div className="flex items-center justify-end gap-2">

                        <button
                          type="button"
                          title={text.manageSeats}
                          aria-label={`${text.manageSeats}: ${bus.bus_name}`}
                          onClick={() =>
                            navigate(
                              `/agency/center/buses/${bus.id}/seats`
                            )
                          }
                          className="rounded-lg border border-slate-200 p-2 text-blue-600 transition hover:border-blue-200 hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-blue-500/10"
                        >
                          <Armchair size={16} />
                        </button>

                        <button
                          type="button"
                          title={text.edit}
                          onClick={() => openEditModal(bus)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-blue-500/10"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title={
                            bus.status === 'active'
                              ? text.deactivate
                              : text.activate
                          }
                          disabled={statusMutation.isPending}
                          onClick={() => toggleBusStatus(bus)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-blue-500/10"
                        >

                          {bus.status === 'active'
                            ? <Power size={16} />
                            : <CheckCircle2 size={16} />
                          }

                        </button>

                      </div>

                    </td>

                  </tr>

                ))

              ) : (

                <tr>

                  <td colSpan={7} className="px-5 py-16 text-center">

                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10">
                      <BusFront size={30} />
                    </div>

                    <h3 className="mt-4 text-base font-bold">
                      {search ? text.noSearchResults : text.noBuses}
                    </h3>

                    <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                      {text.noBusesDescription}
                    </p>

                    {!search && (
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                      >
                        <Plus size={18} />
                        {text.addBus}
                      </button>
                    )}

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* BUS REGISTRATION / EDIT MODAL */}

      {modalOpen && (

        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal()
            }
          }}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bus-form-title"
            className="my-8 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0D1626]"
          >

            {/* MODAL HEADER */}

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1626]">

              <div className="flex items-center gap-3">

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10">
                  <BusFront size={22} />
                </div>

                <div>

                  <h2
                    id="bus-form-title"
                    className="text-lg font-extrabold"
                  >
                    {editingBus ? text.editTitle : text.addTitle}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {editingBus
                      ? text.editDescription
                      : text.addTitleDescription
                    }
                  </p>

                </div>

              </div>

              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={closeModal}
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X size={21} />
              </button>

            </div>

            {/* FORM */}

            <form
              onSubmit={handleSubmit}
              className="space-y-7 p-5 sm:p-6"
            >

              {/* BUS INFORMATION */}

              <section>

                <div className="mb-5 flex items-center gap-3">

                  <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-500/10">
                    <BusFront size={20} />
                  </div>

                  <div>
                    <h3 className="font-bold">
                      {text.busDetails}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {text.description}
                    </p>
                  </div>

                </div>

                <div className="grid gap-5 sm:grid-cols-2">

                  {/* PLATE */}

                  <div>

                    <label htmlFor="plate_number" className="mb-2 block text-sm font-bold">
                      {text.plate}
                    </label>

                    <input
                      id="plate_number"
                      name="plate_number"
                      value={form.plate_number}
                      onChange={handleFormChange}
                      placeholder={text.platePlaceholder}
                      maxLength={40}
                      required
                      autoFocus
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold uppercase outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
                    />

                  </div>

                  {/* BUS NAME */}

                  <div>

                    <label htmlFor="bus_name" className="mb-2 block text-sm font-bold">
                      {text.busName}
                    </label>

                    <input
                      id="bus_name"
                      name="bus_name"
                      value={form.bus_name}
                      onChange={handleFormChange}
                      placeholder={text.busNamePlaceholder}
                      maxLength={150}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
                    />

                  </div>

                  {/* BUS TYPE */}

                  <div>

                    <label htmlFor="bus_type" className="mb-2 block text-sm font-bold">
                      {text.busType}
                    </label>

                    <input
                      id="bus_type"
                      name="bus_type"
                      list="bus-type-options"
                      value={form.bus_type}
                      onChange={handleFormChange}
                      placeholder={text.busTypePlaceholder}
                      maxLength={80}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
                    />

                    <datalist id="bus-type-options">
                      <option value="Standard" />
                      <option value="VIP" />
                      <option value="Minibus" />
                      <option value="Coach" />
                    </datalist>

                  </div>

                  {/* STATUS ONLY FOR EDIT */}

                  {editingBus && (

                    <div>

                      <label htmlFor="bus_status" className="mb-2 block text-sm font-bold">
                        {text.status}
                      </label>

                      <select
                        id="bus_status"
                        name="status"
                        value={form.status}
                        onChange={handleFormChange}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900"
                      >

                        <option value="active">
                          {text.active}
                        </option>

                        <option value="inactive">
                          {text.inactive}
                        </option>

                        <option value="maintenance">
                          {text.maintenance}
                        </option>

                      </select>

                    </div>

                  )}

                </div>

              </section>

              {/* SEAT CONFIGURATION - CREATE ONLY */}

              {!editingBus && (

                <section className="border-t border-slate-200 pt-6 dark:border-slate-800">

                  <div className="mb-5 flex items-center gap-3">

                    <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-500/10">
                      <Armchair size={20} />
                    </div>

                    <div>

                      <h3 className="font-bold">
                        {text.seatConfiguration}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {text.seatInformation}
                      </p>

                    </div>

                  </div>

                  {/* SEAT SETTINGS */}

                  <div className="grid gap-5 sm:grid-cols-3">

                    {/* TOTAL SEATS */}

                    <div>

                      <label htmlFor="seat_count" className="mb-2 block text-sm font-bold">
                        {text.seatCount}
                      </label>

                      <input
                        id="seat_count"
                        name="seat_count"
                        type="number"
                        min="1"
                        max="200"
                        step="1"
                        value={form.seat_count}
                        onChange={handleFormChange}
                        placeholder="29"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
                      />

                    </div>

                    {/* LAYOUT */}

                    <div>

                      <label htmlFor="seat_layout" className="mb-2 block text-sm font-bold">
                        {text.seatLayout}
                      </label>

                      <select
                        id="seat_layout"
                        name="seat_layout"
                        value={form.seat_layout}
                        onChange={handleFormChange}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900"
                      >

                        <option value="2+2">
                          2 + 2
                        </option>

                        <option value="2+1">
                          2 + 1
                        </option>

                      </select>

                    </div>

                    {/* SEAT TYPE */}

                    <div>

                      <label htmlFor="seat_type" className="mb-2 block text-sm font-bold">
                        {text.seatType}
                      </label>

                      <select
                        id="seat_type"
                        name="seat_type"
                        value={form.seat_type}
                        onChange={handleFormChange}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900"
                      >

                        <option value="standard">
                          {text.standard}
                        </option>

                        <option value="vip">
                          {text.vip}
                        </option>

                        <option value="accessible">
                          {text.accessible}
                        </option>

                      </select>

                    </div>

                  </div>

                  {/* LAYOUT DESCRIPTION */}

                  <div className="mt-4 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-500/20 dark:bg-blue-500/5">

                    <Info size={19} className="mt-0.5 shrink-0 text-blue-600" />

                    <p className="text-xs leading-5 text-blue-700 dark:text-blue-400">
                      {form.seat_layout === '2+2'
                        ? text.layout22
                        : text.layout21
                      }
                      {' — '}
                      {text.aisle}: column ya 3 isigwamo intebe.
                    </p>

                  </div>

                  {/* LIVE SEAT PREVIEW */}

                  <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60 sm:p-6">

                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                      <div>

                        <h4 className="font-bold">
                          {text.seatPreview}
                        </h4>

                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {text.seatsReady}
                        </p>

                      </div>

                      <div className="rounded-full bg-blue-600 px-4 py-2 text-sm font-extrabold text-white">
                        {formatNumber(seatPreview.length)} / 200
                      </div>

                    </div>

                    {seatPreview.length === 0 ? (

                      <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">

                        <Armchair size={28} className="mx-auto text-slate-400" />

                        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                          {text.noSeatPreview}
                        </p>

                      </div>

                    ) : (

                      <div className="max-h-80 space-y-3 overflow-y-auto pr-1">

                        <div className="mb-5 rounded-xl border border-slate-200 bg-white py-3 text-center text-[10px] font-extrabold tracking-[0.2em] text-slate-400 dark:border-slate-700 dark:bg-[#0D1626]">
                          {isEN ? 'FRONT / DRIVER' : 'IMBERE / UMWOFARI'}
                        </div>

                        {Array.from(
                          { length: previewRowCount },
                          (_, index) => {
                            const row = index + 1

                            const rowSeats = seatPreview.filter(
                              (seat) => seat.seat_row === row
                            )

                            const leftSeats = rowSeats.filter(
                              (seat) => seat.seat_column < 3
                            )

                            const rightSeats = rowSeats.filter(
                              (seat) => seat.seat_column > 3
                            )

                            return (
                              <div
                                key={row}
                                className="flex items-center justify-center gap-3"
                              >

                                {/* LEFT SIDE */}

                                <div className="flex flex-1 justify-end gap-2">
                                  {leftSeats.map((seat) => (
                                    <div
                                      key={seat.seat_number}
                                      title={seat.seat_number}
                                      className="flex min-h-12 min-w-0 flex-1 max-w-16 flex-col items-center justify-center rounded-xl border border-blue-200 bg-blue-50 p-2 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400"
                                    >
                                      <Armchair size={17} />
                                      <span className="mt-1 text-[10px] font-extrabold">
                                        {seat.seat_number}
                                      </span>
                                    </div>
                                  ))}
                                </div>

                                {/* AISLE */}

                                <div className="flex w-8 shrink-0 items-center justify-center">
                                  <span className="text-[8px] font-bold text-slate-400 [writing-mode:vertical-rl]">
                                    {text.aisle}
                                  </span>
                                </div>

                                {/* RIGHT SIDE */}

                                <div className="flex flex-1 justify-start gap-2">
                                  {rightSeats.map((seat) => (
                                    <div
                                      key={seat.seat_number}
                                      title={seat.seat_number}
                                      className="flex min-h-12 min-w-0 flex-1 max-w-16 flex-col items-center justify-center rounded-xl border border-blue-200 bg-blue-50 p-2 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400"
                                    >
                                      <Armchair size={17} />
                                      <span className="mt-1 text-[10px] font-extrabold">
                                        {seat.seat_number}
                                      </span>
                                    </div>
                                  ))}
                                </div>

                              </div>
                            )
                          }
                        )}

                      </div>

                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-4 dark:border-slate-700">

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="h-3 w-3 rounded bg-blue-500" />
                        {text.standard}
                      </div>

                      <div className="text-xs text-slate-500">
                        {text.rows}: {previewRowCount}
                      </div>

                      <div className="text-xs text-slate-500">
                        {text.seats}: {seatPreview.length}
                      </div>

                    </div>

                  </div>

                </section>

              )}

              {/* EDIT NOTICE */}

              {editingBus && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">

                  <Info size={19} className="mt-0.5 shrink-0 text-amber-600" />

                  <p className="text-xs leading-5 text-amber-700 dark:text-amber-400">
                    {text.manageSeatHint}
                  </p>

                </div>
              )}

              {/* MODAL ACTIONS */}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  disabled={saveMutation.isPending}
                  onClick={closeModal}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {text.cancel}
                </button>

                <button
                  type="submit"
                  disabled={
                    saveMutation.isPending ||
                    (!editingBus && seatPreview.length === 0)
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {saveMutation.isPending ? (
                    <RefreshCw size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}

                  {saveMutation.isPending
                    ? text.saving
                    : editingBus
                      ? text.update
                      : text.save
                  }

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  )
}

export default AgencyBusesPage
