
import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router'
import {
  ArrowLeft,
  Armchair,
  BusFront,
  CalendarClock,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Ticket,
} from 'lucide-react'
import { toast } from 'sonner'

import api from '../lib/api'
import { useLanguage } from '../context/LanguageContext'
import BookingPayment from '../components/BookingPayment'

const MAX_SEATS = 10

function formatDateTime(value, language) {
  if (!value) return 'Ntabwo iramenyekana'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return String(value)

  return new Intl.DateTimeFormat(
    language === 'EN' ? 'en-GB' : 'rw-RW',
    {
      dateStyle: 'medium',
      timeStyle: 'short',
    }
  ).format(date)
}

function formatPrice(value, currency = 'RWF', language = 'KN') {
  return new Intl.NumberFormat(
    language === 'EN' ? 'en-US' : 'rw-RW',
    {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }
  ).format(Number(value || 0))
}

function formatCountdown(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds
  ).padStart(2, '0')}`
}

function TripSeatsPage() {
  const { tripId } = useParams()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const { language } = useLanguage()

  const boardingRouteStopId =
    searchParams.get('boardingRouteStopId') || ''

  const alightingRouteStopId =
    searchParams.get('alightingRouteStopId') || ''

  const [selectedSeatIds, setSelectedSeatIds] = useState([])
  const [isBooking, setIsBooking] = useState(false)
  const [booking, setBooking] = useState(null)
  const [remainingSeconds, setRemainingSeconds] = useState(0)

  const hasValidParams =
    Boolean(tripId) &&
    Boolean(boardingRouteStopId) &&
    Boolean(alightingRouteStopId)

  // ======================================
  // FETCH SEATS
  // ======================================

  const seatsQuery = useQuery({
    queryKey: [
      'trip-seats',
      tripId,
      boardingRouteStopId,
      alightingRouteStopId,
    ],

    queryFn: async () => {
      const response = await api.get(
        `/trips/${tripId}/seats`,
        {
          params: {
            boardingRouteStopId,
            alightingRouteStopId,
          },
        }
      )

      return response.data.data
    },

    enabled: hasValidParams,
    staleTime: 10 * 1000,
    refetchInterval: booking ? false : 15000,
    retry: 1,
  })

  const trip = seatsQuery.data
  const seats = trip?.seats || []

  // ======================================
  // GROUP SEATS BY ROW
  // ======================================

  const seatRows = useMemo(() => {
    const rows = new Map()

    for (const seat of seats) {
      const rowNumber = Number(seat.seat_row)

      if (!rows.has(rowNumber)) {
        rows.set(rowNumber, [])
      }

      rows.get(rowNumber).push(seat)
    }

    return Array.from(rows.entries())
      .sort(([a], [b]) => a - b)
      .map(([rowNumber, rowSeats]) => ({
        rowNumber,
        seats: rowSeats.sort(
          (a, b) =>
            Number(a.seat_column) - Number(b.seat_column)
        ),
      }))
  }, [seats])

  const maxColumns = Math.max(
    1,
    ...seats.map((seat) => Number(seat.seat_column))
  )

  const selectedSeats = seats.filter((seat) =>
    selectedSeatIds.includes(seat.trip_seat_id)
  )

  const fare = Number(trip?.fare || 0)

  const totalAmount = fare * selectedSeatIds.length

  // ======================================
  // BOOKING COUNTDOWN
  // ======================================

  useEffect(() => {
    if (!booking?.holdExpiresAt) return undefined

    const expiryTime = new Date(
      booking.holdExpiresAt
    ).getTime()

    if (Number.isNaN(expiryTime)) return undefined

    function updateCountdown() {
      const seconds = Math.max(
        0,
        Math.ceil((expiryTime - Date.now()) / 1000)
      )

      setRemainingSeconds(seconds)
    }

    updateCountdown()

    const timer = window.setInterval(
      updateCountdown,
      1000
    )

    return () => window.clearInterval(timer)
  }, [booking?.holdExpiresAt])

  // ======================================
  // REFRESH AVAILABILITY AFTER EXPIRY
  // ======================================

  useEffect(() => {
    if (booking && remainingSeconds === 0) {
      queryClient.invalidateQueries({
        queryKey: [
          'trip-seats',
          tripId,
          boardingRouteStopId,
          alightingRouteStopId,
        ],
      })
    }
  }, [
    booking,
    remainingSeconds,
    queryClient,
    tripId,
    boardingRouteStopId,
    alightingRouteStopId,
  ])

  // ======================================
  // CHECK SEAT AVAILABILITY
  // ======================================

  function isAvailable(seat) {
    return (
      seat.availability_status === 'available' &&
      Number(seat.is_available) === 1 &&
      seat.trip_seat_status === 'available'
    )
  }

  // ======================================
  // SELECT / DESELECT SEAT
  // ======================================

  function toggleSeat(seat) {
    if (!isAvailable(seat) || booking || isBooking) {
      return
    }

    setSelectedSeatIds((current) => {
      if (current.includes(seat.trip_seat_id)) {
        return current.filter(
          (id) => id !== seat.trip_seat_id
        )
      }

      if (current.length >= MAX_SEATS) {
        toast.warning(
          `Ntushobora gufata intebe zirenze ${MAX_SEATS} muri booking imwe.`
        )

        return current
      }

      return [...current, seat.trip_seat_id]
    })
  }

  // ======================================
  // CREATE BOOKING
  // ======================================

  async function handleBooking() {
    if (selectedSeatIds.length === 0) {
      toast.warning('Banza uhitemo intebe.')
      return
    }

    if (isBooking) return

    setIsBooking(true)

    try {
      const response = await api.post('/bookings', {
        tripId,
        boardingRouteStopId,
        alightingRouteStopId,
        tripSeatIds: selectedSeatIds,
      })

      const result = response.data

      if (!result.success) {
        throw new Error(
          result.message || 'Booking ntiyakozwe.'
        )
      }

      setBooking(result.data)
      setSelectedSeatIds([])

      toast.success(
        result.message || 'Booking yakozwe neza.'
      )

      await queryClient.invalidateQueries({
        queryKey: [
          'trip-seats',
          tripId,
          boardingRouteStopId,
          alightingRouteStopId,
        ],
      })

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        'Habaye ikibazo mu gukora booking.'
      )

      queryClient.invalidateQueries({
        queryKey: [
          'trip-seats',
          tripId,
          boardingRouteStopId,
          alightingRouteStopId,
        ],
      })

    } finally {
      setIsBooking(false)
    }
  }

  // ======================================
  // START ANOTHER BOOKING
  // ======================================

  function startAnotherBooking() {
    setBooking(null)
    setRemainingSeconds(0)
    setSelectedSeatIds([])

    seatsQuery.refetch()
  }

  // ======================================
  // INVALID SEARCH PARAMETERS
  // ======================================

  if (!hasValidParams) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">

        <Ticket
          className="mx-auto text-blue-600"
          size={42}
        />

        <h1 className="mt-5 text-xl font-bold">
          Amakuru y'urugendo ntaboneka
        </h1>

        <p className="mt-3 text-sm text-slate-500">
          Ongera ushakishe urugendo kugira ngo uhitemo intebe.
        </p>

        <Link
          to="/"
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white"
        >
          <ArrowLeft size={18} />
          Ahabanza
        </Link>

      </div>
    )
  }

  // ======================================
  // LOADING
  // ======================================

  if (seatsQuery.isLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">

        <LoaderCircle
          size={42}
          className="animate-spin text-blue-600"
        />

        <p className="mt-5 font-semibold">
          Turimo kureba intebe ziboneka...
        </p>

      </div>
    )
  }

  // ======================================
  // ERROR
  // ======================================

  if (seatsQuery.isError || !trip) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">

        <BusFront
          className="mx-auto text-red-500"
          size={42}
        />

        <h1 className="mt-5 text-xl font-bold">
          Ntitwashoboye kubona intebe
        </h1>

        <p className="mt-3 text-sm text-slate-500">
          {seatsQuery.error?.response?.data?.message ||
            'Habaye ikibazo mu kuzana amakuru y’intebe.'}
        </p>

        <button
          type="button"
          onClick={() => seatsQuery.refetch()}
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white"
        >
          <RefreshCw size={17} />
          Ongera ugerageze
        </button>

      </div>
    )
  }

  // ======================================
  // MAIN PAGE
  // ======================================

  return (
    <div className="mx-auto min-h-[65vh] max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

      {/* BACK TO TRIPS */}

      <Link
        to="/ingendo"
        className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
      >
        <ArrowLeft size={18} />
        Subira ku ngendo
      </Link>

      {/* PAGE HEADER */}

      <div className="mt-7">

        <p className="text-sm font-bold text-blue-600">
          GENDA COM · SEAT SELECTION
        </p>

        <h1 className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
          Hitamo intebe yawe
        </h1>

        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
          Hitamo intebe ziboneka, hanyuma ukore booking.
        </p>

      </div>

      {/* TRIP INFORMATION */}

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]">

        <div className="flex flex-wrap items-start justify-between gap-4">

          <div>
            <h2 className="text-xl font-bold">
              {trip.busName}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {trip.plateNumber}
            </p>
          </div>

          <div className="rounded-xl bg-blue-50 px-4 py-3 dark:bg-blue-500/10">

            <p className="text-xs text-blue-600">
              Igiciro kuri buri muntu
            </p>

            <p className="mt-1 text-lg font-extrabold text-blue-700 dark:text-blue-400">
              {formatPrice(
                trip.fare,
                trip.currency,
                language
              )}
            </p>

          </div>

        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">

          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <MapPin size={17} className="text-blue-600" />
              Aho uzurira
            </div>

            <p className="mt-2 font-bold">
              {trip.boarding.stationName}
            </p>

            <p className="text-sm text-slate-500">
              {trip.boarding.city}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <MapPin size={17} className="text-blue-600" />
              Aho umanukira
            </div>

            <p className="mt-2 font-bold">
              {trip.alighting.stationName}
            </p>

            <p className="text-sm text-slate-500">
              {trip.alighting.city}
            </p>
          </div>

        </div>

        <div className="mt-6 grid gap-4 border-t border-slate-200 pt-5 dark:border-slate-700 sm:grid-cols-2">

          <div className="flex items-center gap-3">

            <CalendarClock
              size={20}
              className="text-blue-600"
            />

            <div>
              <p className="text-xs text-slate-500">
                Guhaguruka
              </p>

              <p className="mt-1 text-sm font-semibold">
                {formatDateTime(
                  trip.departureAt,
                  language
                )}
              </p>
            </div>

          </div>

          <div className="flex items-center gap-3">

            <Clock3
              size={20}
              className="text-blue-600"
            />

            <div>
              <p className="text-xs text-slate-500">
                Kugera
              </p>

              <p className="mt-1 text-sm font-semibold">
                {formatDateTime(
                  trip.arrivalAt,
                  language
                )}
              </p>
            </div>

          </div>

        </div>

      </section>

      {/* BOOKING CONFIRMATION AND PAYMENT */}

      {booking && (
        <section className="mt-8 rounded-3xl border border-green-200 bg-green-50 p-6 dark:border-green-900 dark:bg-green-950/20">

          <div className="flex items-center gap-3">

            <CheckCircle2
              className="text-green-600"
              size={28}
            />

            <div>
              <h2 className="text-lg font-bold text-green-800 dark:text-green-300">
                Booking yakozwe neza!
              </h2>

              <p className="mt-1 text-sm text-green-700 dark:text-green-400">
                Intebe zawe zafashwe by’agateganyo.
              </p>
            </div>

          </div>

          {/* BOOKING DETAILS */}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">

            <div className="rounded-xl bg-white p-4 dark:bg-slate-900">

              <p className="text-xs text-slate-500">
                Booking Reference
              </p>

              <p className="mt-1 break-all font-bold">
                {booking.bookingReference}
              </p>

            </div>

            <div className="rounded-xl bg-white p-4 dark:bg-slate-900">

              <p className="text-xs text-slate-500">
                Amafaranga yose
              </p>

              <p className="mt-1 font-bold">
                {formatPrice(
                  booking.totalAmount,
                  booking.currency,
                  language
                )}
              </p>

            </div>

            <div className="rounded-xl bg-white p-4 dark:bg-slate-900">

              <p className="text-xs text-slate-500">
                Intebe wafashe
              </p>

              <p className="mt-1 font-bold">
                {booking.seats
                  ?.map((seat) => seat.seatNumber)
                  .join(', ')}
              </p>

            </div>

            <div className="rounded-xl bg-white p-4 dark:bg-slate-900">

              <p className="text-xs text-slate-500">
                Booking Status
              </p>

              <p className="mt-1 font-bold uppercase text-amber-600">
                {booking.status}
              </p>

            </div>

          </div>

          {/* HOLD COUNTDOWN */}

          <div className="mt-5 rounded-2xl bg-white p-5 dark:bg-slate-900">

            {remainingSeconds > 0 ? (
              <>

                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Igihe usigaranye cyo kwishyura
                </p>

                <p className="mt-2 text-4xl font-extrabold tabular-nums text-amber-600">
                  {formatCountdown(remainingSeconds)}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Igihe nikirangira nta kwishyura kwemejwe, booking izatakaza hold yayo.
                </p>

              </>
            ) : (
              <>

                <p className="font-bold text-red-600">
                  Igihe cyo gufata intebe cyarangiye.
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Ongera urebe intebe zikiboneka mbere yo gukora booking nshya.
                </p>

                <button
                  type="button"
                  onClick={startAnotherBooking}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
                >
                  <RefreshCw size={17} />
                  Ongera uhitemo intebe
                </button>

              </>
            )}

          </div>

          {/* PAYMENT CHECKOUT */}

          {remainingSeconds > 0 && (
            <BookingPayment
              bookingId={booking.bookingId}
              remainingSeconds={remainingSeconds}
            />
          )}

          {/* BOOKING INFORMATION */}

          <p className="mt-4 text-sm text-green-800 dark:text-green-300">
            Ubu booking yawe iracyategereje kwishyurwa. Nta ticket iratangwa kugeza payment yemejwe.
          </p>

        </section>
      )}

      {/* SEAT SELECTION */}

      {!booking && (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_350px]">

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:p-8">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <h2 className="text-xl font-bold">
                Imiterere y'intebe
              </h2>

              <button
                type="button"
                onClick={() => seatsQuery.refetch()}
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600"
              >
                <RefreshCw size={16} />
                Vugurura
              </button>

            </div>

            {/* SEAT LEGEND */}

            <div className="mt-6 flex flex-wrap gap-4 text-xs font-medium text-slate-600 dark:text-slate-300">

              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded border-2 border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800" />
                Ziraboneka
              </div>

              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded bg-blue-600" />
                Wahisemo
              </div>

              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded bg-red-100 dark:bg-red-950" />
                Zafashwe
              </div>

              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded bg-slate-300 dark:bg-slate-700" />
                Zarabujijwe
              </div>

            </div>

            {/* BUS VISUAL */}

            <div className="mx-auto mt-8 max-w-xl rounded-[3rem] border-2 border-slate-300 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-900 sm:p-8">

              <div className="mb-8 flex items-center justify-between border-b border-dashed border-slate-300 pb-5 dark:border-slate-700">

                <div className="flex items-center gap-2 text-sm font-bold text-slate-500">
                  <BusFront size={20} />
                  IMBERE YA BUS
                </div>

                <Armchair
                  size={26}
                  className="text-blue-600"
                />

              </div>

              <div className="space-y-5">

                {seatRows.map((row) => (
                  <div
                    key={row.rowNumber}
                    className="grid items-center gap-2"
                    style={{
                      gridTemplateColumns: `repeat(${maxColumns}, minmax(0, 1fr))`,
                    }}
                  >

                    {Array.from(
                      { length: maxColumns },
                      (_, index) => {
                        const column = index + 1

                        const seat = row.seats.find(
                          (item) =>
                            Number(item.seat_column) === column
                        )

                        if (!seat) {
                          return (
                            <div
                              key={`empty-${row.rowNumber}-${column}`}
                              className="h-12"
                            />
                          )
                        }

                        const available = isAvailable(seat)

                        const selected = selectedSeatIds.includes(
                          seat.trip_seat_id
                        )

                        let seatStyle =
                          'border-slate-300 bg-white text-slate-700 hover:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'

                        if (selected) {
                          seatStyle =
                            'border-blue-600 bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                        } else if (
                          seat.availability_status === 'blocked' ||
                          seat.trip_seat_status === 'blocked'
                        ) {
                          seatStyle =
                            'cursor-not-allowed border-slate-300 bg-slate-300 text-slate-500 opacity-60 dark:border-slate-700 dark:bg-slate-700'
                        } else if (!available) {
                          seatStyle =
                            'cursor-not-allowed border-red-200 bg-red-100 text-red-500 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300'
                        }

                        return (
                          <button
                            key={seat.trip_seat_id}
                            type="button"
                            disabled={!available || isBooking}
                            onClick={() => toggleSeat(seat)}
                            title={`${seat.seat_number} - ${
                              available
                                ? 'Available'
                                : seat.availability_status
                            }`}
                            aria-pressed={selected}
                            className={`flex h-12 min-w-0 items-center justify-center rounded-xl border-2 text-xs font-extrabold transition ${seatStyle}`}
                          >
                            {seat.seat_number}
                          </button>
                        )
                      }
                    )}

                  </div>
                ))}

              </div>

              <div className="mt-8 border-t border-dashed border-slate-300 pt-5 text-center text-xs font-semibold text-slate-400 dark:border-slate-700">
                INYUMA YA BUS
              </div>

            </div>

            {/* SEAT SUMMARY */}

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">

              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                <p className="text-xs text-slate-500">
                  Zose
                </p>

                <p className="mt-1 text-xl font-bold">
                  {trip.seatSummary.total}
                </p>
              </div>

              <div className="rounded-xl bg-green-50 p-3 dark:bg-green-950/20">
                <p className="text-xs text-green-700 dark:text-green-400">
                  Ziraboneka
                </p>

                <p className="mt-1 text-xl font-bold text-green-700 dark:text-green-400">
                  {trip.seatSummary.available}
                </p>
              </div>

              <div className="rounded-xl bg-red-50 p-3 dark:bg-red-950/20">
                <p className="text-xs text-red-700 dark:text-red-400">
                  Zafashwe
                </p>

                <p className="mt-1 text-xl font-bold text-red-700 dark:text-red-400">
                  {trip.seatSummary.occupied}
                </p>
              </div>

              <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
                <p className="text-xs text-slate-500">
                  Zarabujijwe
                </p>

                <p className="mt-1 text-xl font-bold">
                  {trip.seatSummary.blocked}
                </p>
              </div>

            </div>

          </section>

          {/* BOOKING SUMMARY */}

          <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] lg:sticky lg:top-24">

            <h2 className="text-xl font-bold">
              Incamake ya booking
            </h2>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Intebe wahisemo
            </p>

            {selectedSeats.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">

                {selectedSeats.map((seat) => (
                  <span
                    key={seat.trip_seat_id}
                    className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"
                  >
                    {seat.seat_number}
                  </span>
                ))}

              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-900">
                Nta ntebe urahitamo.
              </p>
            )}

            <div className="mt-6 space-y-4 border-t border-slate-200 pt-5 dark:border-slate-700">

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">
                  Umubare w'intebe
                </span>

                <span className="font-bold">
                  {selectedSeatIds.length}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">
                  Igiciro kuri buri ntebe
                </span>

                <span className="font-bold">
                  {formatPrice(
                    fare,
                    trip.currency,
                    language
                  )}
                </span>
              </div>

              <div className="flex justify-between border-t border-slate-200 pt-4 dark:border-slate-700">
                <span className="font-bold">
                  Igiteranyo
                </span>

                <span className="text-xl font-extrabold text-blue-600">
                  {formatPrice(
                    totalAmount,
                    trip.currency,
                    language
                  )}
                </span>
              </div>

            </div>

            <button
              type="button"
              disabled={
                selectedSeatIds.length === 0 ||
                isBooking
              }
              onClick={handleBooking}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBooking ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />

                  Turimo gukora booking...
                </>
              ) : (
                <>
                  <Ticket size={18} />
                  Fata intebe
                </>
              )}
            </button>

            <p className="mt-4 text-center text-xs leading-6 text-slate-500">
              Iyo booking yemerewe, intebe uzihabwa by’agateganyo mu gihe cy’iminota 10.
            </p>

          </aside>

        </div>
      )}

    </div>
  )
}

export default TripSeatsPage
