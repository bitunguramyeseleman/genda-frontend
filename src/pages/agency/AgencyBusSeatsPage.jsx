
import { useState } from 'react'

import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import {
  useNavigate,
  useParams,
} from 'react-router'

import {
  ArrowLeft,
  BusFront,
  Armchair,
  Plus,
  RefreshCw,
  Save,
  AlertCircle,
  CheckCircle2,
  LayoutGrid,
  Trash2,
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

function getRowLabel(number) {
  let value = number
  let label = ''

  while (value > 0) {
    value--

    label =
      String.fromCharCode(65 + (value % 26)) +
      label

    value = Math.floor(value / 26)
  }

  return label
}

// ==========================================
// SEAT STATUS
// ==========================================

function SeatStatus({ active, isEN }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
        active
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
          : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300'
      }`}
    >
      {active
        ? isEN ? 'Active' : 'Irakoreshwa'
        : isEN ? 'Inactive' : 'Ntikoreshwa'
      }
    </span>
  )
}

// ==========================================
// SEAT TYPE COLORS
// ==========================================

function getSeatStyle(type) {
  switch (type) {
    case 'vip':
      return 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400'

    case 'accessible':
      return 'border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-400'

    default:
      return 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400'
  }
}

// ==========================================
// LOADING SKELETON
// ==========================================

function SeatsSkeleton() {
  return (
    <div className="animate-pulse space-y-5">

      <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>

      <div className="h-96 rounded-2xl bg-slate-200 dark:bg-slate-800" />

    </div>
  )
}

// ==========================================
// MAIN PAGE
// ==========================================

function AgencyBusSeatsPage() {
  const { busId } = useParams()

  const navigate = useNavigate()

  const queryClient = useQueryClient()

  const { language } = useLanguage()

  const isEN = language === 'EN'

  // ========================================
  // FORM STATE
  // ========================================

  const [rows, setRows] = useState('5')
  const [columns, setColumns] = useState('4')
  const [startRow, setStartRow] = useState('')
  const [seatType, setSeatType] = useState('standard')

  const [draftSeats, setDraftSeats] = useState([])

  // ========================================
  // TRANSLATIONS
  // ========================================

  const text = {
    title: isEN ? 'Bus Seat Management' : 'Imicungire y’Imyanya',

    description: isEN
      ? 'Manage the seating arrangement of this bus.'
      : 'Tegura kandi ucunge imyanya y’abagenzi muri iyi modoka.',

    back: isEN ? 'Back to buses' : 'Subira ku modoka',

    totalSeats: isEN ? 'Total seats' : 'Imyanya yose',

    activeSeats: isEN ? 'Active seats' : 'Imyanya ikoreshwa',

    inactiveSeats: isEN ? 'Inactive seats' : 'Imyanya idakoreshwa',

    seatLayout: isEN ? 'Current seat layout' : 'Imiterere y’imyanya',

    addSeats: isEN ? 'Add seats' : 'Ongeramo imyanya',

    generate: isEN ? 'Generate seat layout' : 'Tegura imyanya',

    rows: isEN ? 'Number of rows' : 'Imirongo',

    columns: isEN ? 'Seats per row' : 'Imyanya kuri buri murongo',

    startRow: isEN ? 'Starting row' : 'Umurongo utangiriraho',

    seatType: isEN ? 'Seat type' : 'Ubwoko bw’imyanya',

    standard: isEN ? 'Standard' : 'Standard',

    vip: isEN ? 'VIP' : 'VIP',

    accessible: isEN ? 'Accessible' : 'Ufasha abafite ubumuga',

    save: isEN ? 'Save seats' : 'Bika imyanya',

    saving: isEN ? 'Saving seats...' : 'Turimo kubika imyanya...',

    preview: isEN ? 'Seat layout preview' : 'Uko imyanya izaba iteye',

    remove: isEN ? 'Remove' : 'Kuraho',

    noSeats: isEN
      ? 'No seats have been added to this bus.'
      : 'Nta myanya irashyirwa muri iyi modoka.',

    noSeatsDescription: isEN
      ? 'Use the seat generator to create your bus seating arrangement.'
      : 'Koresha uburyo bwo gutegura imyanya kugira ngo uyishyire muri iyi modoka.',

    loading: isEN
      ? 'Loading bus seats...'
      : 'Imyanya irimo gufunguka...',

    error: isEN
      ? 'Unable to load bus information.'
      : 'Ntibyashobotse kubona amakuru y’imodoka.',

    retry: isEN ? 'Try again' : 'Ongera ugerageze',

    generateFirst: isEN
      ? 'Generate seats before saving.'
      : 'Banza utegure imyanya mbere yo kuyibika.',

    invalidNumbers: isEN
      ? 'Enter valid row and column numbers.'
      : 'Andika umubare w’imirongo n’imyanya wemewe.',

    maxSeats: isEN
      ? 'You can add up to 200 seats at a time.'
      : 'Ushobora kongeramo imyanya 200 gusa icyarimwe.',

    maxRows: isEN
      ? 'The maximum supported row number is 100.'
      : 'Umurongo ntushobora kurenga 100.',

    duplicate: isEN
      ? 'Some seat numbers already exist. Generate a different layout.'
      : 'Hari imyanya isanzwe iri muri iyi modoka. Hindura uko wayiteguye.',

    saveSuccess: isEN
      ? 'Seats saved successfully.'
      : 'Imyanya yabitswe neza.',

    saveError: isEN
      ? 'Unable to save seats.'
      : 'Ntibyashobotse kubika imyanya.',

    existing: isEN ? 'Existing seats' : 'Imyanya isanzwe',

    draft: isEN ? 'New seats to add' : 'Imyanya mishya igiye kongerwamo',

    front: isEN ? 'FRONT / DRIVER' : 'IMBERE / UMWOFARI',

    legend: isEN ? 'Seat types' : 'Ubwoko bw’imyanya',

    standardLabel: isEN ? 'Standard seat' : 'Umwanya usanzwe',

    vipLabel: isEN ? 'VIP seat' : 'Umwanya wa VIP',

    accessibleLabel: isEN ? 'Accessible seat' : 'Umwanya w’abafite ubumuga',

    inactiveLabel: isEN ? 'Inactive seat' : 'Umwanya udakoreshwa',

    information: isEN
      ? 'This operation adds new seats. It does not delete existing seats.'
      : 'Iki gikorwa cyongeramo imyanya mishya. Nta myanya isanzwe gisiba.',

    noDraft: isEN
      ? 'Generate a layout to preview the new seats.'
      : 'Tegura imyanya kugira ngo urebe uko izaba iteye.',

    added: isEN ? 'Added' : 'Yongeweho',

    row: isEN ? 'Row' : 'Umurongo',
  }

  // ========================================
  // FETCH BUS AND SEATS
  // ========================================

  const {
    data: response,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['agency-bus-seats', busId],

    queryFn: async () => {
      const result = await api.get(
        `/agency/buses/${busId}/seats`
      )

      return result.data
    },

    enabled: Boolean(busId),

    staleTime: 30 * 1000,

    retry: 1,
  })

  const bus = response?.data?.bus

  const seats = response?.data?.seats || []

  // ========================================
  // EXISTING SEAT STATISTICS
  // ========================================

  const activeSeats = seats.filter(
    (seat) => Number(seat.is_active) === 1
  ).length

  const inactiveSeats = seats.length - activeSeats

  const positionedSeats = seats.filter(
    (seat) =>
      seat.seat_row !== null &&
      seat.seat_column !== null
  )

  const unpositionedSeats = seats.filter(
    (seat) =>
      seat.seat_row === null ||
      seat.seat_column === null
  )

  const maxColumn = Math.max(
    1,
    ...positionedSeats.map(
      (seat) => Number(seat.seat_column)
    )
  )

  const minRow = positionedSeats.length > 0
    ? Math.min(
        ...positionedSeats.map(
          (seat) => Number(seat.seat_row)
        )
      )
    : 1

  const maxRow = Math.max(
    1,
    ...positionedSeats.map(
      (seat) => Number(seat.seat_row)
    )
  )

  // ========================================
  // GENERATE SEATS
  // ========================================

  function handleGenerate() {
    const rowCount = Number(rows)
    const columnCount = Number(columns)

    const highestExistingRow = positionedSeats.reduce(
      (maximum, seat) => Math.max(
        maximum,
        Number(seat.seat_row || 0)
      ),
      0
    )

    const firstRow = startRow === ''
      ? highestExistingRow + 1
      : Number(startRow)

    if (
      !Number.isInteger(rowCount) ||
      !Number.isInteger(columnCount) ||
      !Number.isInteger(firstRow) ||
      rowCount < 1 ||
      columnCount < 1 ||
      firstRow < 1 ||
      rowCount > 100 ||
      columnCount > 100 ||
      firstRow > 100
    ) {
      toast.error(text.invalidNumbers)
      return
    }

    if (rowCount * columnCount > 200) {
      toast.error(text.maxSeats)
      return
    }

    if (firstRow + rowCount - 1 > 100) {
      toast.error(text.maxRows)
      return
    }

    const generatedSeats = []

    for (let row = 0; row < rowCount; row++) {
      for (let column = 1; column <= columnCount; column++) {
        const actualRow = firstRow + row

        const seatNumber =
          `${getRowLabel(actualRow)}${column}`

        generatedSeats.push({
          seat_number: seatNumber,
          seat_type: seatType,
          seat_row: actualRow,
          seat_column: column,
        })
      }
    }

    setDraftSeats(generatedSeats)
  }

  // ========================================
  // CHECK DUPLICATES
  // ========================================

  const existingSeatNumbers = new Set(
    seats.map(
      (seat) => String(seat.seat_number).toLowerCase()
    )
  )

  const duplicateSeats = draftSeats.filter(
    (seat) => existingSeatNumbers.has(
      seat.seat_number.toLowerCase()
    )
  )

  const hasDuplicates = duplicateSeats.length > 0

  // ========================================
  // SAVE SEATS MUTATION
  // ========================================

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (draftSeats.length === 0) {
        throw new Error(text.generateFirst)
      }

      if (hasDuplicates) {
        throw new Error(text.duplicate)
      }

      return api.post(
        `/agency/buses/${busId}/seats`,
        {
          seats: draftSeats,
        }
      )
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['agency-bus-seats', busId],
      })

      queryClient.invalidateQueries({
        queryKey: ['agency-buses'],
      })

      queryClient.invalidateQueries({
        queryKey: ['agency-dashboard'],
      })

      toast.success(text.saveSuccess)

      setDraftSeats([])
      setStartRow('')
    },

    onError: (error) => {
      toast.error(
        error?.response?.data?.message ||
        error.message ||
        text.saveError
      )
    },
  })

  // ========================================
  // REMOVE DRAFT SEAT
  // ========================================

  function removeDraftSeat(seatNumber) {
    setDraftSeats((previous) =>
      previous.filter(
        (seat) => seat.seat_number !== seatNumber
      )
    )
  }

  // ========================================
  // LOADING
  // ========================================

  if (isPending) {
    return (
      <div className="space-y-4">

        <p className="text-sm text-slate-500 dark:text-slate-400">
          {text.loading}
        </p>

        <SeatsSkeleton />

      </div>
    )
  }

  // ========================================
  // ERROR
  // ========================================

  if (isError || !response?.success || !bus) {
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

          <div className="mt-6 flex justify-center gap-3">

            <button
              type="button"
              onClick={() => navigate('/agency/center/buses')}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold dark:border-slate-700"
            >
              {text.back}
            </button>

            <button
              type="button"
              disabled={isFetching}
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >

              <RefreshCw
                size={17}
                className={isFetching ? 'animate-spin' : ''}
              />

              {text.retry}

            </button>

          </div>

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

          <button
            type="button"
            onClick={() => navigate('/agency/center/buses')}
            className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
          >

            <ArrowLeft size={17} />

            {text.back}

          </button>

          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Armchair size={17} />
            {bus.plate_number}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {text.title}
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {bus.bus_name} · {bus.bus_type}
          </p>

        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white p-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-[#0D1626] dark:text-slate-300 dark:hover:bg-slate-800 sm:self-auto"
        >

          <RefreshCw
            size={18}
            className={isFetching ? 'animate-spin' : ''}
          />

          {isEN ? 'Refresh' : 'Vugurura'}

        </button>

      </div>

      {/* BUS INFORMATION */}

      <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 dark:border-blue-500/10 dark:bg-blue-500/5">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
          <BusFront size={24} />
        </div>

        <div>

          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            {isEN ? 'Selected bus' : 'Imodoka wahisemo'}
          </p>

          <h2 className="mt-1 text-lg font-extrabold">
            {bus.bus_name}
          </h2>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {bus.plate_number} · {bus.bus_type}
          </p>

        </div>

      </div>

      {/* STATISTICS */}

      <section className="grid gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1626]">

          <div className="mb-4 flex items-center justify-between">

            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Armchair size={22} />
            </div>

            <span className="text-xs text-slate-400">
              {text.existing}
            </span>

          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            {text.totalSeats}
          </p>

          <h3 className="mt-1 text-2xl font-extrabold">
            {formatNumber(seats.length)}
          </h3>

        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1626]">

          <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 w-fit">
            <CheckCircle2 size={22} />
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            {text.activeSeats}
          </p>

          <h3 className="mt-1 text-2xl font-extrabold">
            {formatNumber(activeSeats)}
          </h3>

        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1626]">

          <div className="mb-4 rounded-xl bg-slate-100 p-3 text-slate-600 dark:bg-slate-700 dark:text-slate-300 w-fit">
            <Armchair size={22} />
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            {text.inactiveSeats}
          </p>

          <h3 className="mt-1 text-2xl font-extrabold">
            {formatNumber(inactiveSeats)}
          </h3>

        </div>

      </section>

      {/* CURRENT SEAT LAYOUT */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">

        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center dark:border-slate-800">

          <div>

            <h2 className="font-bold">
              {text.seatLayout}
            </h2>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {text.existing}
            </p>

          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            {formatNumber(seats.length)} {text.totalSeats}
          </span>

        </div>

        <div className="p-5 sm:p-8">

          {seats.length === 0 ? (

            <div className="py-12 text-center">

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10">
                <Armchair size={30} />
              </div>

              <h3 className="mt-4 font-bold">
                {text.noSeats}
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                {text.noSeatsDescription}
              </p>

            </div>

          ) : (

            <div className="mx-auto max-w-2xl">

              <div className="mb-8 rounded-xl border border-slate-200 bg-slate-50 py-3 text-center text-xs font-extrabold tracking-widest text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                {text.front}
              </div>

              {positionedSeats.length > 0 && (

                <div
                  className="grid gap-3"
                  style={{
                    gridTemplateColumns: `repeat(${maxColumn}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${maxRow - minRow + 1}, minmax(48px, auto))`,
                  }}
                >

                  {positionedSeats.map((seat) => (

                    <div
                      key={seat.id}
                      title={`${seat.seat_number} · ${seat.seat_type}`}
                      style={{
                        gridColumnStart: Number(seat.seat_column),
                        gridRowStart: Number(seat.seat_row) - minRow + 1,
                      }}
                      className={`flex min-h-12 items-center justify-center gap-1 rounded-xl border p-2 text-xs font-extrabold ${
                        Number(seat.is_active) === 1
                          ? getSeatStyle(seat.seat_type)
                          : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800'
                      }`}
                    >

                      <Armchair size={14} />

                      {seat.seat_number}

                    </div>

                  ))}

                </div>

              )}

              {unpositionedSeats.length > 0 && (

                <div className="mt-6">

                  <p className="mb-3 text-xs font-bold text-slate-500 dark:text-slate-400">
                    {isEN ? 'Other seats' : 'Indi myanya'}
                  </p>

                  <div className="flex flex-wrap gap-3">

                    {unpositionedSeats.map((seat) => (

                      <div
                        key={seat.id}
                        className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-bold ${
                          Number(seat.is_active) === 1
                            ? getSeatStyle(seat.seat_type)
                            : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800'
                        }`}
                      >

                        <Armchair size={15} />

                        {seat.seat_number}

                      </div>

                    ))}

                  </div>

                </div>

              )}

            </div>

          )}

          {/* LEGEND */}

          {seats.length > 0 && (

            <div className="mt-8 flex flex-wrap gap-4 border-t border-slate-200 pt-5 dark:border-slate-800">

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-3 w-3 rounded bg-blue-500" />
                {text.standardLabel}
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-3 w-3 rounded bg-amber-500" />
                {text.vipLabel}
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-3 w-3 rounded bg-violet-500" />
                {text.accessibleLabel}
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-3 w-3 rounded bg-slate-300" />
                {text.inactiveLabel}
              </div>

            </div>

          )}

        </div>

      </section>

      {/* ADD SEATS FORM */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">

        <div className="flex items-center gap-3 border-b border-slate-200 p-5 dark:border-slate-800">

          <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <LayoutGrid size={23} />
          </div>

          <div>

            <h2 className="font-bold">
              {text.addSeats}
            </h2>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {text.description}
            </p>

          </div>

        </div>

        <div className="space-y-6 p-5">

          {/* INFORMATION NOTICE */}

          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-500/20 dark:bg-blue-500/5">

            <Info
              size={19}
              className="mt-0.5 shrink-0 text-blue-600"
            />

            <p className="text-xs leading-5 text-blue-700 dark:text-blue-400">
              {text.information}
            </p>

          </div>

          {/* INPUTS */}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            <div>

              <label className="mb-2 block text-sm font-bold">
                {text.rows}
              </label>

              <input
                type="number"
                min="1"
                max="100"
                value={rows}
                onChange={(event) => setRows(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
              />

            </div>

            <div>

              <label className="mb-2 block text-sm font-bold">
                {text.columns}
              </label>

              <input
                type="number"
                min="1"
                max="100"
                value={columns}
                onChange={(event) => setColumns(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
              />

            </div>

            <div>

              <label className="mb-2 block text-sm font-bold">
                {text.startRow}
              </label>

              <input
                type="number"
                min="1"
                max="100"
                placeholder={String(maxRow + 1)}
                value={startRow}
                onChange={(event) => setStartRow(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
              />

            </div>

            <div>

              <label className="mb-2 block text-sm font-bold">
                {text.seatType}
              </label>

              <select
                value={seatType}
                onChange={(event) => setSeatType(event.target.value)}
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

          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
          >

            <Plus size={18} />

            {text.generate}

          </button>

          {/* DRAFT PREVIEW */}

          <div className="border-t border-slate-200 pt-6 dark:border-slate-800">

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

              <div>

                <h3 className="font-bold">
                  {text.preview}
                </h3>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {formatNumber(draftSeats.length)} {text.draft}
                </p>

              </div>

              {draftSeats.length > 0 && (

                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  {text.added}
                </span>

              )}

            </div>

            {draftSeats.length === 0 ? (

              <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">

                <LayoutGrid
                  size={28}
                  className="mx-auto text-slate-300 dark:text-slate-600"
                />

                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  {text.noDraft}
                </p>

              </div>

            ) : (

              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900/60 sm:p-6">

                <div className="mx-auto mb-6 max-w-2xl rounded-xl border border-slate-200 bg-white py-3 text-center text-xs font-extrabold tracking-widest text-slate-500 dark:border-slate-700 dark:bg-[#0D1626]">
                  {text.front}
                </div>

                <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">

                  {draftSeats.map((seat) => (

                    <div
                      key={seat.seat_number}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-xs font-bold ${getSeatStyle(seat.seat_type)}`}
                    >

                      <span className="flex items-center gap-2">
                        <Armchair size={16} />
                        {seat.seat_number}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeDraftSeat(seat.seat_number)}
                        aria-label={`Remove ${seat.seat_number}`}
                        className="rounded-lg p-1 transition hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <Trash2 size={14} />
                      </button>

                    </div>

                  ))}

                </div>

              </div>

            )}

            {/* DUPLICATE WARNING */}

            {hasDuplicates && (

              <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">

                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0 text-amber-600"
                />

                <p className="text-xs leading-5 text-amber-700 dark:text-amber-400">
                  {text.duplicate}
                  {' '}
                  ({duplicateSeats.map((seat) => seat.seat_number).join(', ')})
                </p>

              </div>

            )}

            {/* SAVE */}

            {draftSeats.length > 0 && (

              <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row">

                <button
                  type="button"
                  onClick={() => setDraftSeats([])}
                  disabled={saveMutation.isPending}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {isEN ? 'Clear preview' : 'Siba ibyateguwe'}
                </button>

                <button
                  type="button"
                  onClick={() => saveMutation.mutate()}
                  disabled={
                    saveMutation.isPending ||
                    draftSeats.length === 0 ||
                    hasDuplicates
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {saveMutation.isPending ? (
                    <RefreshCw
                      size={18}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={18} />
                  )}

                  {saveMutation.isPending
                    ? text.saving
                    : text.save
                  }

                </button>

              </div>

            )}

          </div>

        </div>

      </section>

    </div>
  )
}

export default AgencyBusSeatsPage
