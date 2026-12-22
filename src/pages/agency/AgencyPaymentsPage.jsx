
import { useMemo, useState } from 'react'

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock3,
  Phone,
  RefreshCw,
  Search,
  UserRound,
  XCircle,
} from 'lucide-react'

import { toast } from 'sonner'
import api from '../../lib/api'

// ========================================
// HELPERS
// ========================================

const formatMoney = (amount, currency = 'RWF') => {
  const value = Number(amount || 0)

  return (
    new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0,
    }).format(value) + ` ${currency}`
  )
}

const formatDate = (date) => {
  if (!date) return 'Ntabwo yatanzwe'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Ntabwo yatanzwe'
  }

  return parsedDate.toLocaleString()
}

const getPaymentId = (payment) =>
  payment.payment_id || payment.id

const getPaymentStatus = (payment) =>
  String(
    payment.status || payment.payment_status || ''
  ).toLowerCase()

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  'Habaye ikibazo. Ongera ugerageze.'

// ========================================
// PAYMENT STATUS
// ========================================

function PaymentStatus({ status }) {
  const normalizedStatus = String(status || '').toLowerCase()

  if (normalizedStatus === 'processing') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
        <Clock3 size={14} />
        Birategereje kwemezwa
      </span>
    )
  }

  if (normalizedStatus === 'successful') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800 dark:bg-green-500/15 dark:text-green-300">
        <CheckCircle2 size={14} />
        Byemejwe
      </span>
    )
  }

  if (normalizedStatus === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 dark:bg-red-500/15 dark:text-red-300">
        <XCircle size={14} />
        Byanzwe
      </span>
    )
  }

  return (
    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-700 dark:text-gray-200">
      {status || 'Ntabwo bizwi'}
    </span>
  )
}

// ========================================
// STAT CARD
// ========================================

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <Icon size={22} />
        </div>
      </div>
    </div>
  )
}

// ========================================
// MAIN PAGE
// ========================================

export default function AgencyPaymentsPage() {
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')

  // ======================================
  // GET AGENCY PAYMENTS
  // ======================================

  const {
    data: payments = [],
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['agency-payments'],

    queryFn: async () => {
      const response = await api.get('/agency/payments')

      const body = response.data

      if (Array.isArray(body?.data?.payments)) {
        return body.data.payments
      }

      if (Array.isArray(body?.data)) {
        return body.data
      }

      if (Array.isArray(body?.payments)) {
        return body.payments
      }

      if (Array.isArray(body)) {
        return body
      }

      return []
    },

    refetchInterval: 15000,
  })

  // ======================================
  // CONFIRM PAYMENT
  // ======================================

  const confirmMutation = useMutation({
    mutationFn: async (paymentId) => {
      const response = await api.patch(
        `/agency/payments/${paymentId}/confirm`
      )

      return response.data
    },

    onSuccess: () => {
      toast.success(
        'Ubwishyu bwemejwe neza kandi amatike yarakozwe.'
      )

      queryClient.invalidateQueries({
        queryKey: ['agency-payments'],
      })
    },

    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  // ======================================
  // REJECT PAYMENT
  // ======================================

  const rejectMutation = useMutation({
    mutationFn: async ({
      paymentId,
      rejectionReason,
    }) => {
      const response = await api.patch(
        `/agency/payments/${paymentId}/reject`,
        {
          rejectionReason,
        }
      )

      return response.data
    },

    onSuccess: () => {
      toast.success(
        'Ubwishyu bwanzwe kandi booking yahagaritswe.'
      )

      queryClient.invalidateQueries({
        queryKey: ['agency-payments'],
      })
    },

    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  // ======================================
  // SEARCH PAYMENTS
  // ======================================

  const filteredPayments = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    if (!keyword) {
      return payments
    }

    return payments.filter((payment) => {
      const searchableValues = [
        payment.passenger_name,
        payment.passenger_phone,

        payment.booking_reference,

        payment.provider_reference,
        payment.provider_name,

        payment.payment_method_type,
        payment.account_name,
        payment.account_number,

        // BUS SEARCH
        payment.bus_name,
        payment.bus_plate_number,
        payment.plate_number,

        // OTHER SEARCH FIELDS
        payment.payment_id,
        payment.booking_status,
      ]

      return searchableValues.some((value) =>
        String(value || '')
          .toLowerCase()
          .includes(keyword)
      )
    })
  }, [payments, search])

  // ======================================
  // STATISTICS
  // ======================================

  const totalPending = payments.reduce(
    (total, payment) =>
      total + Number(payment.amount || 0),
    0
  )

  // ======================================
  // HANDLE CONFIRM
  // ======================================

  const handleConfirm = (payment) => {
    const paymentId = getPaymentId(payment)

    if (!paymentId) {
      toast.error('Payment ID ntibonetse.')
      return
    }

    const confirmed = window.confirm(
      `Urashaka kwemeza ubwishyu bwa ${formatMoney(
        payment.amount,
        payment.currency
      )} bwa booking ${
        payment.booking_reference || ''
      }?`
    )

    if (!confirmed) return

    confirmMutation.mutate(paymentId)
  }

  // ======================================
  // HANDLE REJECT
  // ======================================

  const handleReject = (payment) => {
    const paymentId = getPaymentId(payment)

    if (!paymentId) {
      toast.error('Payment ID ntibonetse.')
      return
    }

    const rejectionReason = window.prompt(
      'Andika impamvu uri kwangira ubu bwishyu:'
    )

    if (rejectionReason === null) return

    if (!rejectionReason.trim()) {
      toast.error(
        'Ugomba kwandika impamvu yo kwanga ubwishyu.'
      )
      return
    }

    const confirmed = window.confirm(
      'Urabyemeza ko ushaka kwanga ubu bwishyu no guhagarika booking?'
    )

    if (!confirmed) return

    rejectMutation.mutate({
      paymentId,
      rejectionReason: rejectionReason.trim(),
    })
  }

  // ======================================
  // CHECK BUSY PAYMENT
  // ======================================

  const isPaymentProcessing = (payment) => {
    const paymentId = getPaymentId(payment)

    return (
      (
        confirmMutation.isPending &&
        confirmMutation.variables === paymentId
      ) ||
      (
        rejectMutation.isPending &&
        rejectMutation.variables?.paymentId === paymentId
      )
    )
  }

  // ======================================
  // PAGE
  // ======================================

  return (
    <div className="space-y-6 p-4 sm:p-6">

      {/* ==================================
          PAGE HEADING
      ================================== */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Ubwishyu bw’abagenzi
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Reba transaction references, wemeze cyangwa wange ubwishyu bwakozwe.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <RefreshCw
            size={17}
            className={
              isFetching ? 'animate-spin' : ''
            }
          />

          Kuvugurura
        </button>
      </div>

      {/* ==================================
          STATISTICS
      ================================== */}

      <div className="grid gap-4 sm:grid-cols-2">

        <StatCard
          title="Ubwishyu butegereje"
          value={payments.length}
          description="Transactions zitaragenzurwa"
          icon={Clock3}
        />

        <StatCard
          title="Amafaranga ategereje"
          value={formatMoney(totalPending)}
          description="Igiteranyo cy’ubwishyu butegereje"
          icon={Banknote}
        />

      </div>

      {/* ==================================
          SEARCH
      ================================== */}

      <div className="relative">

        <Search
          size={19}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />

        <input
          type="search"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="Shakisha izina, booking reference, transaction reference cyangwa plate number ya bus..."
          className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />

      </div>

      {/* ==================================
          ERROR
      ================================== */}

      {isError && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">

          <AlertCircle
            size={20}
            className="mt-0.5 shrink-0"
          />

          <div>
            <p className="font-semibold">
              Ntibyashobotse kubona ubwishyu.
            </p>

            <p className="mt-1 text-sm">
              {getErrorMessage(error)}
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="mt-2 text-sm font-semibold underline"
            >
              Ongera ugerageze
            </button>
          </div>

        </div>
      )}

      {/* ==================================
          LOADING
      ================================== */}

      {isLoading && (
        <div className="rounded-2xl border border-gray-200 bg-white py-16 text-center dark:border-gray-800 dark:bg-gray-900">

          <RefreshCw
            size={25}
            className="mx-auto animate-spin text-blue-600"
          />

          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            Turimo kuzana ubwishyu...
          </p>

        </div>
      )}

      {/* ==================================
          EMPTY STATE
      ================================== */}

      {!isLoading &&
        !isError &&
        filteredPayments.length === 0 && (

          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-16 text-center dark:border-gray-700 dark:bg-gray-900">

            <Banknote
              size={36}
              className="mx-auto text-gray-400"
            />

            <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">
              Nta bwishyu bubonetse
            </h3>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {search
                ? 'Nta bwishyu buhuye n’ijambo washakishije.'
                : 'Nta transaction itegereje kwemezwa kugeza ubu.'}
            </p>

          </div>
        )}

      {/* ==================================
          PAYMENTS LIST
      ================================== */}

      {!isLoading &&
        !isError &&
        filteredPayments.length > 0 && (

          <div className="space-y-4">

            <div className="flex items-center justify-between">

              <h2 className="font-semibold text-gray-900 dark:text-white">
                Transactions
              </h2>

              <span className="text-sm text-gray-500 dark:text-gray-400">
                {filteredPayments.length} yabonetse
              </span>

            </div>

            {filteredPayments.map((payment) => {
              const paymentId = getPaymentId(payment)
              const busy = isPaymentProcessing(payment)
              const paymentStatus = getPaymentStatus(payment)

              const busName =
                payment.bus_name || 'Ntabwo izwi'

              const busPlate =
                payment.bus_plate_number ||
                payment.plate_number ||
                'Ntabwo izwi'

              return (

                <article
                  key={paymentId}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                >

                  {/* CARD HEADER */}

                  <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">

                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Booking reference
                      </p>

                      <h3 className="mt-1 font-bold text-gray-900 dark:text-white">
                        {payment.booking_reference || 'Nta reference'}
                      </h3>
                    </div>

                    <PaymentStatus
                      status={paymentStatus}
                    />

                  </div>

                  {/* PAYMENT DETAILS */}

                  <div className="grid gap-5 p-4 md:grid-cols-2 xl:grid-cols-3">

                    {/* PASSENGER */}

                    <div>

                      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-400">
                        Umugenzi
                      </p>

                      <div className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">

                        <UserRound
                          size={17}
                          className="text-gray-400"
                        />

                        <span>
                          {payment.passenger_name || 'Izina ntirihari'}
                        </span>

                      </div>

                      {payment.passenger_phone && (

                        <div className="mt-2 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">

                          <Phone
                            size={16}
                            className="text-gray-400"
                          />

                          <span>
                            {payment.passenger_phone}
                          </span>

                        </div>
                      )}

                    </div>

                    {/* PAYMENT METHOD */}

                    <div>

                      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-400">
                        Amakuru y’ubwishyu
                      </p>

                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        Uburyo:{' '}

                        <strong>
                          {payment.provider_name ||
                            payment.payment_provider_name ||
                            payment.payment_method_type ||
                            'Ntabwo buzwi'}
                        </strong>
                      </p>

                      <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                        Konti:{' '}

                        <strong>
                          {payment.account_name || 'Ntabwo yatanzwe'}
                        </strong>
                      </p>

                      {payment.account_number && (

                        <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                          Nimero:{' '}

                          <strong>
                            {payment.account_number}
                          </strong>
                        </p>

                      )}

                    </div>

                    {/* TRANSACTION REFERENCE */}

                    <div>

                      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-400">
                        Transaction reference
                      </p>

                      <div className="break-all rounded-lg bg-gray-50 p-3 font-mono text-sm font-semibold text-gray-800 dark:bg-gray-800 dark:text-gray-200">
                        {payment.provider_reference ||
                          'Nta reference yatanzwe'}
                      </div>

                      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        Payment ID: {paymentId || 'Ntabwo ihari'}
                      </p>

                    </div>

                    {/* AMOUNT */}

                    <div>

                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">
                        Amafaranga
                      </p>

                      <p className="text-xl font-bold text-gray-900 dark:text-white">
                        {formatMoney(
                          payment.amount,
                          payment.currency
                        )}
                      </p>

                    </div>

                    {/* BUS DETAILS */}

                    <div>

                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">
                        Amakuru ya Bus
                      </p>

                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        Bus:{' '}

                        <strong>
                          {busName}
                        </strong>
                      </p>

                      <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                        Plate Number:{' '}

                        <strong>
                          {busPlate}
                        </strong>
                      </p>

                    </div>

                    {/* TRIP TIME */}

                    <div>

                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">
                        Urugendo
                      </p>

                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        Gutaha: {formatDate(payment.departure_at)}
                      </p>

                      <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                        Kugera: {formatDate(payment.arrival_at)}
                      </p>

                    </div>

                    {/* BOOKING STATUS */}

                    <div>

                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">
                        Booking status
                      </p>

                      <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {payment.booking_status || 'Ntabwo izwi'}
                      </p>

                    </div>

                  </div>

                  {/* ACTION BUTTONS */}

                  {paymentStatus === 'processing' && (

                    <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50 p-4 sm:flex-row sm:justify-end dark:border-gray-800 dark:bg-gray-800/30">

                      {/* REJECT */}

                      <button
                        type="button"
                        onClick={() =>
                          handleReject(payment)
                        }
                        disabled={busy}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/60 dark:bg-gray-900 dark:text-red-400 dark:hover:bg-red-950/30"
                      >

                        <XCircle size={17} />

                        {rejectMutation.isPending &&
                        rejectMutation.variables?.paymentId === paymentId
                          ? 'Birimo kwangwa...'
                          : 'Reject Payment'}

                      </button>

                      {/* CONFIRM */}

                      <button
                        type="button"
                        onClick={() =>
                          handleConfirm(payment)
                        }
                        disabled={busy}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >

                        <CheckCircle2 size={17} />

                        {confirmMutation.isPending &&
                        confirmMutation.variables === paymentId
                          ? 'Birimo kwemezwa...'
                          : 'Confirm Payment'}

                      </button>

                    </div>

                  )}

                </article>

              )
            })}

          </div>

        )}

      {/* ==================================
          PAYMENT VERIFICATION NOTICE
      ================================== */}

      <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-4 text-sm text-blue-800 dark:bg-blue-500/10 dark:text-blue-300">

        <AlertCircle
          size={18}
          className="mt-0.5 shrink-0"
        />

        <p>
          Mbere yo kwemeza ubwishyu, banza ugenzure neza
          transaction reference ukoresheje amakuru ya provider.
          Gushyira reference muri system byonyine ntibivuze
          ko amafaranga yageze kuri konti.
        </p>

      </div>

    </div>
  )
}
