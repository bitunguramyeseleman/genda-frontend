
import { useState } from 'react'

import { useQuery } from '@tanstack/react-query'

import {
  Link,
  useParams,
} from 'react-router'

import { QRCodeSVG } from 'qrcode.react'
import QRCode from 'qrcode'
import { jsPDF } from 'jspdf'

import {
  AlertCircle,
  ArrowLeft,
  BusFront,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  LoaderCircle,
  RefreshCw,
  Ticket,
} from 'lucide-react'

import api from '../lib/api'

// ========================================
// HELPERS
// ========================================

const formatDate = (date) => {
  if (!date) return 'Ntabwo yatanzwe'

  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) {
    return 'Ntabwo yatanzwe'
  }

  return parsed.toLocaleString()
}

const formatMoney = (amount, currency = 'RWF') => {
  return (
    new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0,
    }).format(Number(amount || 0)) +
    ` ${currency}`
  )
}

// ========================================
// DOWNLOAD ONE LONG PDF TICKET
// ========================================

async function downloadTicketPDF(ticket) {
  if (!ticket?.qr_code_data || !ticket?.ticket_number) {
    throw new Error('Amakuru ya ticket ntabwo yuzuye.')
  }

  const width = 80
  const height = 260

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [width, height],
    compress: true,
  })

  const pageWidth = 80
  const left = 7
  const contentWidth = 66

  let y = 13

  // Outer ticket border

  doc.setDrawColor(210, 218, 230)
  doc.setLineWidth(0.4)
  doc.roundedRect(3, 3, 74, 254, 2, 2, 'S')

  // Brand heading

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(37, 99, 235)

  doc.text('GendaCom', pageWidth / 2, y, {
    align: 'center',
  })

  y += 5

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)

  doc.text('BUS TRAVEL TICKET', pageWidth / 2, y, {
    align: 'center',
  })

  y += 7

  // Divider

  doc.setDrawColor(190, 200, 215)
  doc.line(left, y, 73, y)

  y += 7

  // Ticket number

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)

  doc.text('TICKET NUMBER', left, y)

  y += 5

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(15, 23, 42)

  const ticketNumberLines = doc.splitTextToSize(
    ticket.ticket_number,
    contentWidth
  )

  doc.text(ticketNumberLines, left, y)

  y += ticketNumberLines.length * 5 + 4

  doc.setDrawColor(220, 226, 235)
  doc.line(left, y, 73, y)

  y += 6

  // Reusable compact field

  const addField = (label, value) => {
    if (
      value === undefined ||
      value === null ||
      String(value).trim() === ''
    ) {
      return
    }

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor(100, 116, 139)

    doc.text(String(label).toUpperCase(), left, y)

    y += 4

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(15, 23, 42)

    const lines = doc.splitTextToSize(
      String(value),
      contentWidth
    )

    doc.text(lines, left, y)

    y += lines.length * 4.5 + 4
  }

  // Passenger and booking information

  addField(
    'Passenger',
    ticket.passenger_name
  )

  addField(
    'Booking Reference',
    ticket.booking_reference
  )

  // Journey information

  addField(
    'Bus',
    ticket.bus_name
  )

  addField(
    'Plate Number',
    ticket.plate_number
  )

  addField(
    'Departure',
    formatDate(ticket.departure_at)
  )

  addField(
    'Arrival',
    formatDate(ticket.arrival_at)
  )

  addField(
    'Fare',
    formatMoney(ticket.seat_price, ticket.currency)
  )

  // Optional details, displayed only when backend provides them.

  addField(
    'From',
    ticket.boarding_station_name
  )

  addField(
    'To',
    ticket.alighting_station_name
  )

  addField(
    'Seat',
    ticket.seat_number
  )

  y += 2

  // QR divider

  doc.setDrawColor(190, 200, 215)
  doc.line(left, y, 73, y)

  y += 7

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(15, 23, 42)

  doc.text('SCAN TO VERIFY TICKET', pageWidth / 2, y, {
    align: 'center',
  })

  y += 5

  // Generate QR image

  const qrDataUrl = await QRCode.toDataURL(
    ticket.qr_code_data,
    {
      errorCorrectionLevel: 'H',
      margin: 1,
      width: 400,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    }
  )

  const qrSize = 43
  const qrX = (pageWidth - qrSize) / 2

  doc.addImage(
    qrDataUrl,
    'PNG',
    qrX,
    y,
    qrSize,
    qrSize
  )

  y += qrSize + 7

  // Ticket status

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(22, 163, 74)

  doc.text(
    `STATUS: ${String(ticket.ticket_status || 'VALID').toUpperCase()}`,
    pageWidth / 2,
    y,
    {
      align: 'center',
    }
  )

  y += 6

  // Footer

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)

  doc.text(
    'Keep this ticket safe for your journey.',
    pageWidth / 2,
    y,
    {
      align: 'center',
    }
  )

  // Download one PDF file for this ticket

  const safeTicketNumber = ticket.ticket_number.replace(
    /[^a-zA-Z0-9-_]/g,
    '-'
  )

  doc.save(`GendaCom-${safeTicketNumber}.pdf`)
}

// ========================================
// PASSENGER TICKET PAGE
// ========================================

export default function PassengerTicketPage() {
  const { bookingId } = useParams()

  const [downloadingTicketId, setDownloadingTicketId] =
    useState(null)

  // ======================================
  // GET TICKETS
  // ======================================

  const {
    data,
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: [
      'passenger-tickets',
      bookingId,
    ],

    queryFn: async () => {
      const response = await api.get(
        `/tickets/booking/${bookingId}`
      )

      return response.data?.data || {}
    },

    refetchInterval: (query) => {
      const result = query.state.data

      if (
        result?.paymentStatus === 'successful' &&
        result?.tickets?.length > 0
      ) {
        return false
      }

      if (
        ['failed', 'cancelled', 'refunded'].includes(
          result?.paymentStatus
        )
      ) {
        return false
      }

      return 5000
    },
  })

  const tickets = data?.tickets || []

  const paymentSuccessful =
    data?.paymentStatus === 'successful'

  const bookingConfirmed =
    data?.bookingStatus === 'confirmed'

  // ======================================
  // DOWNLOAD HANDLER
  // ======================================

  async function handleDownload(ticket) {
    if (downloadingTicketId) return

    setDownloadingTicketId(ticket.ticket_id)

    try {
      await downloadTicketPDF(ticket)

    } catch (error) {
      console.error('Ticket download error:', error)

      window.alert(
        error.message ||
        'Ntibyashobotse gukuramo ticket.'
      )

    } finally {
      setDownloadingTicketId(null)
    }
  }

  // ======================================
  // LOADING
  // ======================================

  if (isLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">

        <div className="text-center">

          <RefreshCw
            size={30}
            className="mx-auto animate-spin text-blue-600"
          />

          <p className="mt-4 text-sm text-gray-500">
            Turimo kuzana amatike yawe...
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
      <div className="mx-auto max-w-xl p-6">

        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/30">

          <AlertCircle
            size={35}
            className="mx-auto text-red-600"
          />

          <h2 className="mt-3 font-bold text-red-700 dark:text-red-300">
            Ntibyashobotse kubona ticket.
          </h2>

          <p className="mt-2 text-sm text-red-600 dark:text-red-300">
            {error?.response?.data?.message ||
              'Ongera ugerageze.'}
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white"
          >
            Ongera ugerageze
          </button>

        </div>

      </div>
    )
  }

  // ======================================
  // PAYMENT WAITING
  // ======================================

  if (
    !paymentSuccessful ||
    !bookingConfirmed ||
    tickets.length === 0
  ) {
    const paymentFailed = [
      'failed',
      'cancelled',
      'refunded',
    ].includes(data?.paymentStatus)

    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">

        <div className="rounded-3xl border border-amber-200 bg-white p-6 text-center shadow-sm dark:border-amber-900/50 dark:bg-gray-900 sm:p-10">

          <div className={`mx-auto flex size-16 items-center justify-center rounded-full ${
            paymentFailed
              ? 'bg-red-100 text-red-600'
              : 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
          }`}>
            {paymentFailed ? (
              <AlertCircle size={30} />
            ) : (
              <Clock3 size={30} />
            )}
          </div>

          <h1 className="mt-5 text-2xl font-bold text-gray-900 dark:text-white">
            {paymentFailed
              ? 'Ubwishyu ntabwo bwemejwe'
              : 'Ubwishyu buracyagenzurwa'}
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500 dark:text-gray-400">
            {paymentFailed
              ? 'Ubwishyu bwawe ntabwo bwemejwe. Reba amakuru yawe cyangwa uvugane n’ikigo.'
              : 'Twakiriye amakuru y’ubwishyu bwawe. Ticket izagaragara hano ikigo nikimara kwemeza ko amafaranga yageze kuri konti.'}
          </p>

          <div className="mt-6 rounded-xl bg-gray-50 p-4 text-left dark:bg-gray-800">

            <p className="text-xs text-gray-500 dark:text-gray-400">
              Booking Reference
            </p>

            <p className="mt-1 break-all font-bold text-gray-900 dark:text-white">
              {data?.bookingReference || 'Ntabwo ihari'}
            </p>

            <div className="mt-4 flex items-center justify-between gap-3">

              <span className="text-sm text-gray-500 dark:text-gray-400">
                Payment status
              </span>

              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                {data?.paymentStatus || 'pending'}
              </span>

            </div>

          </div>

          {!paymentFailed && (

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">

              <RefreshCw
                size={14}
                className={isFetching ? 'animate-spin' : ''}
              />

              Turimo kugenzura ubwishyu buri masegonda 5.

            </div>

          )}

          <Link
            to="/ingendo"
            className="mt-7 inline-flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <ArrowLeft size={17} />
            Garuka ku ngendo
          </Link>

        </div>

      </div>
    )
  }

  // ======================================
  // TICKETS AVAILABLE
  // ======================================

  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-8 sm:px-6">

      {/* PAGE HEADING */}

      <div className="text-center">

        <CheckCircle2
          size={36}
          className="mx-auto text-green-600"
        />

        <h1 className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
          Amatike yawe yiteguye
        </h1>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Ubwishyu bwemejwe neza. Manura ticket yawe.
        </p>

      </div>

      {/* BOOKING REFERENCE */}

      <div className="rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-900/50 dark:bg-green-950/20">

        <p className="text-xs font-medium text-green-700 dark:text-green-400">
          Booking Reference
        </p>

        <p className="mt-1 break-all font-bold text-green-800 dark:text-green-300">
          {data.bookingReference}
        </p>

      </div>

      {/* TICKETS */}

      {tickets.map((ticket) => (

        <article
          key={ticket.ticket_id}
          className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
        >

          {/* TICKET HEADING */}

          <div className="border-b border-dashed border-gray-200 p-5 text-center dark:border-gray-700">

            <div className="flex items-center justify-center gap-2">

              <BusFront
                size={25}
                className="text-blue-600"
              />

              <h2 className="text-xl font-extrabold text-blue-600">
                GendaCom
              </h2>

            </div>

            <p className="mt-1 text-xs font-semibold tracking-widest text-gray-500">
              BUS TRAVEL TICKET
            </p>

          </div>

          {/* PASSENGER */}

          <div className="space-y-5 p-5">

            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                UMUGENZI
              </p>

              <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
                {ticket.passenger_name}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                TICKET NUMBER
              </p>

              <p className="mt-1 break-all font-bold text-gray-900 dark:text-white">
                {ticket.ticket_number}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                BUS
              </p>

              <p className="mt-1 font-bold text-gray-900 dark:text-white">
                {ticket.bus_name}
              </p>

              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {ticket.plate_number}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">

              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  DEPARTURE
                </p>

                <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                  {formatDate(ticket.departure_at)}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  ARRIVAL
                </p>

                <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                  {formatDate(ticket.arrival_at)}
                </p>
              </div>

            </div>

            {(ticket.boarding_station_name ||
              ticket.alighting_station_name) && (

              <div className="grid grid-cols-2 gap-4">

                {ticket.boarding_station_name && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      FROM
                    </p>

                    <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                      {ticket.boarding_station_name}
                    </p>
                  </div>
                )}

                {ticket.alighting_station_name && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      TO
                    </p>

                    <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                      {ticket.alighting_station_name}
                    </p>
                  </div>
                )}

              </div>

            )}

            {ticket.seat_number && (
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  SEAT
                </p>

                <p className="mt-1 font-bold text-gray-900 dark:text-white">
                  {ticket.seat_number}
                </p>
              </div>
            )}

            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                FARE
              </p>

              <p className="mt-1 text-lg font-extrabold text-gray-900 dark:text-white">
                {formatMoney(
                  ticket.seat_price,
                  ticket.currency
                )}
              </p>
            </div>

          </div>

          {/* QR CODE */}

          <div className="border-t border-dashed border-gray-200 p-6 text-center dark:border-gray-700">

            <p className="text-xs font-bold tracking-wide text-gray-800 dark:text-white">
              SCAN TO VERIFY TICKET
            </p>

            <div className="mx-auto mt-4 inline-flex rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700">

              <QRCodeSVG
                value={ticket.qr_code_data}
                size={180}
                level="H"
                includeMargin
              />

            </div>

            <p className="mt-3 text-xs font-semibold text-green-600">
              {String(ticket.ticket_status).toUpperCase()}
            </p>

          </div>

          {/* DOWNLOAD BUTTON */}

          <div className="border-t border-gray-100 p-4 dark:border-gray-800">

            <button
              type="button"
              onClick={() => handleDownload(ticket)}
              disabled={Boolean(downloadingTicketId)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >

              {downloadingTicketId === ticket.ticket_id ? (

                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />

                  Turimo gutegura PDF...
                </>

              ) : (

                <>
                  <Download size={18} />

                  Download Ticket PDF
                </>

              )}

            </button>

          </div>

        </article>

      ))}

      <p className="text-center text-xs text-gray-500 dark:text-gray-400">
        Bika ticket yawe. Erekana QR code igihe ugiye kwinjira muri bus.
      </p>

    </div>
  )
}
