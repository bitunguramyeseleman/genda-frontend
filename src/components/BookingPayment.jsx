
import { useEffect, useState } from 'react'

import {
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  Smartphone,
  Landmark,
  Banknote,
  Wallet,
  CreditCard,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Copy,
} from 'lucide-react'

import { toast } from 'sonner'

import api from '../lib/api'

import { useLanguage } from '../context/LanguageContext'

import { useNavigate } from 'react-router'

// ========================================
// BOOKING PAYMENT
// ========================================

function BookingPayment({
  bookingId,
  remainingSeconds,
}) {
  const { language } = useLanguage()

  const isEN = language === 'EN'

  const queryClient = useQueryClient()

  const navigate = useNavigate()

  // ======================================
  // STATES
  // ======================================

  const [selectedMethodId, setSelectedMethodId] = useState('')

  const [payment, setPayment] = useState(null)

  const [transactionReference, setTransactionReference] = useState('')

  const [isCreatingPayment, setIsCreatingPayment] = useState(false)

  const [isSubmittingReference, setIsSubmittingReference] = useState(false)

  const [referenceSubmitted, setReferenceSubmitted] = useState(false)

  // ======================================
  // TRANSLATIONS
  // ======================================

  const text = {
    title: isEN ? 'Complete your payment' : 'Komeza wishyure',

    description: isEN
      ? 'Choose how you want to pay for your booking.'
      : 'Hitamo uburyo ushaka gukoresha wishyura booking yawe.',

    methods: isEN
      ? 'Available payment methods'
      : 'Uburyo bwo kwishyura buhari',

    loading: isEN
      ? 'Loading payment methods...'
      : 'Turimo kuzana uburyo bwo kwishyura...',

    noMethods: isEN
      ? 'This agency has not configured an active payment method.'
      : 'Iki kigo ntikirashyiraho uburyo bwo kwishyura bukora.',

    continue: isEN
      ? 'Continue to payment'
      : 'Komeza kwishyura',

    creating: isEN
      ? 'Preparing payment...'
      : 'Turimo gutegura payment...',

    accountName: isEN
      ? 'Account name'
      : 'Amazina ya konti',

    accountNumber: isEN
      ? 'Account number'
      : 'Numero ya konti',

    merchantCode: isEN
      ? 'Merchant code'
      : 'Merchant Code',

    instructions: isEN
      ? 'Payment instructions'
      : 'Amabwiriza yo kwishyura',

    transactionReference: isEN
      ? 'Transaction reference'
      : 'Transaction Reference',

    referencePlaceholder: isEN
      ? 'Enter the reference from your payment receipt'
      : 'Andika reference wahawe nyuma yo kwishyura',

    submitReference: isEN
      ? 'Submit payment reference'
      : 'Ohereza transaction reference',

    submitting: isEN
      ? 'Submitting...'
      : 'Turimo kohereza...',

    pending: isEN
      ? 'Payment is waiting for your transaction reference.'
      : 'Payment irategereje transaction reference yawe.',

    processing: isEN
      ? 'Your transaction reference has been received and is being verified.'
      : 'Transaction reference yawe yakiriwe, irimo kugenzurwa.',

    successful: isEN
      ? 'Payment has been confirmed.'
      : 'Payment yemejwe neza.',

    failed: isEN
      ? 'Payment verification failed.'
      : 'Payment ntiyemejwe.',

    cancelled: isEN
      ? 'Payment was cancelled.'
      : 'Payment yahagaritswe.',

    refunded: isEN
      ? 'Payment was refunded.'
      : 'Amafaranga yasubijwe.',

    cashInstructions: isEN
      ? 'Pay at the agency using the instructions above. The agency must verify and confirm receipt.'
      : 'Ishyura ku kigo ukurikije amabwiriza yatanzwe. Ikigo kigomba kugenzura ko amafaranga yakiriwe.',

    expired: isEN
      ? 'Your seat hold has expired. Create a new booking to continue.'
      : 'Igihe cyo gufata intebe cyarangiye. Ongera ukore booking.',

    refresh: isEN
      ? 'Refresh status'
      : 'Reba status nshya',

    copied: isEN
      ? 'Copied.'
      : 'Amakuru yakoporowe.',

    copy: isEN
      ? 'Copy'
      : 'Koporora',

    status: isEN
      ? 'Payment status'
      : 'Imiterere ya payment',

    bankTransfer: isEN
      ? 'Bank transfer'
      : 'Kohereza kuri banki',

    mobileMoney: isEN
      ? 'Mobile Money'
      : 'Mobile Money',

    cash: isEN
      ? 'Cash'
      : 'Amafaranga mu ntoki',

    other: isEN
      ? 'Other payment'
      : 'Ubundi buryo',

    security: isEN
      ? 'Never share your PIN or password with anyone.'
      : 'Ntuzigere usangiza undi muntu PIN cyangwa password byawe.',
  }

  // ======================================
  // GO TO PASSENGER TICKET PAGE
  // ======================================

  function goToTicketPage() {
    navigate(`/amatike/${bookingId}`, {
      replace: true,
    })
  }

  // ======================================
  // PAYMENT METHODS
  // ======================================

  const methodsQuery = useQuery({
    queryKey: [
      'booking-payment-methods',
      bookingId,
    ],

    queryFn: async () => {
      const response = await api.get(
        `/payments/bookings/${bookingId}/methods`
      )

      return response.data.data
    },

    enabled:
      Boolean(bookingId) &&
      remainingSeconds > 0,

    staleTime: 10000,

    retry: 1,
  })

  const methods =
    methodsQuery.data?.paymentMethods || []

  useEffect(() => {
    if (methods.length === 0) return

    const selectedStillExists = methods.some(
      (method) => method.id === selectedMethodId
    )

    if (!selectedStillExists) {
      setSelectedMethodId(methods[0].id)
    }
  }, [
    methods,
    selectedMethodId,
  ])

  const selectedMethod = methods.find(
    (method) => method.id === selectedMethodId
  )

  // ======================================
  // PAYMENT STATUS
  // ======================================

  const paymentStatusQuery = useQuery({
    queryKey: [
      'payment-status',
      payment?.paymentId,
    ],

    queryFn: async () => {
      const response = await api.get(
        `/payments/${payment.paymentId}`
      )

      return response.data.data
    },

    enabled:
      Boolean(payment?.paymentId) &&
      referenceSubmitted,

    refetchInterval: (query) => {
      const status = query.state.data?.status

      if (
        [
          'successful',
          'failed',
          'cancelled',
          'refunded',
        ].includes(status)
      ) {
        return false
      }

      return 10000
    },

    retry: 1,
  })

  const currentStatus =
    paymentStatusQuery.data?.status ||
    payment?.status

  // ======================================
  // AUTO REDIRECT WHEN PAYMENT SUCCESSFUL
  // ======================================

  useEffect(() => {
    if (currentStatus === 'successful') {
      goToTicketPage()
    }
  }, [
    currentStatus,
    bookingId,
    navigate,
  ])

  // ======================================
  // COPY PAYMENT DETAILS
  // ======================================

  async function copyValue(value) {
    try {
      await navigator.clipboard.writeText(
        String(value)
      )

      toast.success(text.copied)
    } catch {
      toast.error(
        isEN
          ? 'Unable to copy.'
          : 'Ntibyashobotse gukoporora.'
      )
    }
  }

  // ======================================
  // CREATE PAYMENT
  // ======================================

  async function handleCreatePayment() {
    if (
      !selectedMethodId ||
      isCreatingPayment
    ) {
      return
    }

    if (remainingSeconds <= 0) {
      toast.error(text.expired)
      return
    }

    setIsCreatingPayment(true)

    try {
      const response = await api.post(
        '/payments',
        {
          bookingId,
          paymentMethodId: selectedMethodId,
        }
      )

      const result = response.data

      if (!result.success) {
        throw new Error(
          result.message ||
          'Payment request ntiyakozwe.'
        )
      }

      setPayment(result.data)

      const alreadyProcessing =
        result.data.status === 'processing'

      setReferenceSubmitted(alreadyProcessing)

      toast.success(
        result.message ||
        'Payment request yakozwe.'
      )

      await queryClient.invalidateQueries({
        queryKey: ['payment-status'],
      })

      // If an existing payment already has a reference,
      // continue directly to the ticket waiting page.
      if (alreadyProcessing) {
        goToTicketPage()
      }

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        (
          isEN
            ? 'Unable to prepare payment.'
            : 'Ntibyashobotse gutegura payment.'
        )
      )
    } finally {
      setIsCreatingPayment(false)
    }
  }

  // ======================================
  // SUBMIT TRANSACTION REFERENCE
  // ======================================

  async function handleSubmitReference(event) {
    event.preventDefault()

    if (
      !payment?.paymentId ||
      isSubmittingReference
    ) {
      return
    }

    if (remainingSeconds <= 0) {
      toast.error(text.expired)
      return
    }

    const reference =
      transactionReference.trim()

    if (
      reference.length < 4 ||
      reference.length > 100
    ) {
      toast.error(
        isEN
          ? 'Enter a valid transaction reference.'
          : 'Andika transaction reference yemewe.'
      )
      return
    }

    setIsSubmittingReference(true)

    try {
      const response = await api.post(
        `/payments/${payment.paymentId}/reference`,
        {
          transactionReference: reference,
        }
      )

      const result = response.data

      if (!result.success) {
        throw new Error(
          result.message ||
          'Reference ntiyoherejwe.'
        )
      }

      setReferenceSubmitted(true)

      setPayment((current) => ({
        ...current,
        status: 'processing',
      }))

      toast.success(
        isEN
          ? 'Reference received. Opening your ticket page...'
          : 'Transaction reference yakiriwe. Turagujyana kuri ticket yawe...'
      )

      // ==================================
      // AUTOMATIC REDIRECT
      // ==================================

      goToTicketPage()

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        (
          isEN
            ? 'Unable to submit transaction reference.'
            : 'Ntibyashobotse kohereza transaction reference.'
        )
      )
    } finally {
      setIsSubmittingReference(false)
    }
  }

  // ======================================
  // PAYMENT METHOD LABEL
  // ======================================

  function getMethodLabel(methodType) {
    const labels = {
      mobile_money: text.mobileMoney,
      bank_transfer: text.bankTransfer,
      cash: text.cash,
      other: text.other,
    }

    return labels[methodType] || methodType
  }

  // ======================================
  // PAYMENT METHOD ICON
  // ======================================

  function getMethodIcon(methodType) {
    const icons = {
      mobile_money: Smartphone,
      bank_transfer: Landmark,
      cash: Banknote,
      other: Wallet,
    }

    return icons[methodType] || CreditCard
  }

  // ======================================
  // PAYMENT STATUS MESSAGE
  // ======================================

  function getStatusMessage(status) {
    const messages = {
      pending: text.pending,
      processing: text.processing,
      successful: text.successful,
      failed: text.failed,
      cancelled: text.cancelled,
      refunded: text.refunded,
    }

    return messages[status] || text.pending
  }

  // ======================================
  // RENDER
  // ======================================

  return (
    <section className="mt-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:p-8">

      {/* HEADER */}

      <div className="flex items-start gap-3">

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <CreditCard size={23} />
        </div>

        <div>
          <h2 className="text-xl font-extrabold">
            {text.title}
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            {text.description}
          </p>
        </div>

      </div>

      {/* EXPIRED BOOKING */}

      {remainingSeconds <= 0 ? (

        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/20">

          <p className="font-bold text-red-700 dark:text-red-300">
            {text.expired}
          </p>

        </div>

      ) : (

        <>

          {/* LOADING METHODS */}

          {methodsQuery.isLoading && (

            <div className="mt-7 flex items-center gap-3 rounded-xl bg-slate-50 p-5 dark:bg-slate-900">

              <LoaderCircle
                size={20}
                className="animate-spin text-blue-600"
              />

              <p className="text-sm text-slate-500">
                {text.loading}
              </p>

            </div>
          )}

          {/* METHOD ERROR */}

          {methodsQuery.isError && (

            <div className="mt-7 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/20">

              <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                {methodsQuery.error?.response?.data?.message ||
                  (
                    isEN
                      ? 'Unable to load payment methods.'
                      : 'Ntibyashobotse kubona payment methods.'
                  )}
              </p>

              <button
                type="button"
                onClick={() => methodsQuery.refetch()}
                className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
              >
                {text.refresh}
              </button>

            </div>
          )}

          {/* EMPTY METHODS */}

          {!methodsQuery.isLoading &&
            !methodsQuery.isError &&
            methods.length === 0 && (

              <div className="mt-7 rounded-2xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">

                <CreditCard
                  size={32}
                  className="mx-auto text-slate-400"
                />

                <p className="mt-4 text-sm font-semibold">
                  {text.noMethods}
                </p>

              </div>
            )}

          {/* AVAILABLE METHODS */}

          {!payment &&
            !methodsQuery.isLoading &&
            !methodsQuery.isError &&
            methods.length > 0 && (

              <div className="mt-7">

                <h3 className="text-sm font-bold">
                  {text.methods}
                </h3>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">

                  {methods.map((method) => {
                    const Icon = getMethodIcon(
                      method.methodType
                    )

                    const selected =
                      selectedMethodId === method.id

                    return (

                      <button
                        key={method.id}
                        type="button"
                        onClick={() =>
                          setSelectedMethodId(method.id)
                        }
                        className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                          selected
                            ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600 dark:bg-blue-500/10'
                            : 'border-slate-200 hover:border-blue-300 dark:border-slate-700'
                        }`}
                      >

                        <div
                          className={`rounded-xl p-3 ${
                            selected
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          <Icon size={22} />
                        </div>

                        <div className="min-w-0 flex-1">

                          <p className="font-bold">
                            {method.providerName}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {getMethodLabel(method.methodType)}
                          </p>

                        </div>

                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-blue-600 bg-blue-600'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {selected && (
                            <span className="h-2 w-2 rounded-full bg-white" />
                          )}
                        </span>

                      </button>
                    )
                  })}

                </div>

                {/* SELECTED METHOD */}

                {selectedMethod && (

                  <div className="mt-5 rounded-2xl bg-slate-50 p-5 dark:bg-slate-900">

                    <h3 className="font-bold">
                      {selectedMethod.providerName}
                    </h3>

                    <div className="mt-4 space-y-4">

                      {selectedMethod.accountName && (

                        <div>
                          <p className="text-xs text-slate-500">
                            {text.accountName}
                          </p>

                          <p className="mt-1 break-words text-sm font-bold">
                            {selectedMethod.accountName}
                          </p>
                        </div>
                      )}

                      {selectedMethod.accountNumber && (

                        <div className="flex items-center justify-between gap-3">

                          <div className="min-w-0">
                            <p className="text-xs text-slate-500">
                              {text.accountNumber}
                            </p>

                            <p className="mt-1 break-all text-lg font-extrabold tracking-wide">
                              {selectedMethod.accountNumber}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              copyValue(selectedMethod.accountNumber)
                            }
                            className="shrink-0 rounded-lg border border-slate-200 p-2.5 text-slate-600 hover:bg-white dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            aria-label={text.copy}
                          >
                            <Copy size={17} />
                          </button>

                        </div>
                      )}

                      {selectedMethod.merchantCode && (

                        <div>
                          <p className="text-xs text-slate-500">
                            {text.merchantCode}
                          </p>

                          <p className="mt-1 font-bold">
                            {selectedMethod.merchantCode}
                          </p>
                        </div>
                      )}

                      {selectedMethod.instructions && (

                        <div className="border-t border-slate-200 pt-4 dark:border-slate-700">

                          <p className="text-xs font-bold text-slate-500">
                            {text.instructions}
                          </p>

                          <p className="mt-2 whitespace-pre-wrap text-sm leading-7">
                            {selectedMethod.instructions}
                          </p>

                        </div>
                      )}

                    </div>

                  </div>
                )}

                {/* CONTINUE */}

                <button
                  type="button"
                  disabled={!selectedMethodId || isCreatingPayment}
                  onClick={handleCreatePayment}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {isCreatingPayment ? (

                    <>
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />

                      {text.creating}
                    </>

                  ) : (

                    <>
                      {text.continue}

                      <ArrowRight size={18} />
                    </>

                  )}

                </button>

              </div>
            )}

          {/* CREATED PAYMENT */}

          {payment && (

            <div className="mt-7 space-y-5">

              {/* PAYMENT DETAILS */}

              <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 dark:border-blue-900 dark:bg-blue-950/20">

                <div className="flex items-center gap-3">

                  <CheckCircle2
                    size={23}
                    className="text-blue-600"
                  />

                  <div>

                    <p className="font-bold">
                      {payment.paymentMethod?.providerName ||
                        selectedMethod?.providerName}
                    </p>

                    <p className="mt-1 break-all text-xs text-slate-500">
                      Payment ID: {payment.paymentId}
                    </p>

                  </div>

                </div>

                {payment.paymentMethod?.accountName && (

                  <div className="mt-5">

                    <p className="text-xs text-slate-500">
                      {text.accountName}
                    </p>

                    <p className="mt-1 font-bold">
                      {payment.paymentMethod.accountName}
                    </p>

                  </div>
                )}

                {payment.paymentMethod?.accountNumber && (

                  <div className="mt-4 flex items-center justify-between gap-3">

                    <div>

                      <p className="text-xs text-slate-500">
                        {text.accountNumber}
                      </p>

                      <p className="mt-1 text-lg font-extrabold">
                        {payment.paymentMethod.accountNumber}
                      </p>

                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        copyValue(payment.paymentMethod.accountNumber)
                      }
                      className="rounded-lg border border-blue-200 p-2.5 text-blue-700 dark:border-blue-800 dark:text-blue-300"
                    >
                      <Copy size={17} />
                    </button>

                  </div>
                )}

                {payment.paymentMethod?.instructions && (

                  <div className="mt-4 border-t border-blue-200 pt-4 dark:border-blue-800">

                    <p className="text-xs font-bold text-slate-500">
                      {text.instructions}
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7">
                      {payment.paymentMethod.instructions}
                    </p>

                  </div>
                )}

              </div>

              {/* TRANSACTION REFERENCE */}

              {payment.paymentMethod?.methodType !== 'cash' &&
                !referenceSubmitted && (

                  <form
                    onSubmit={handleSubmitReference}
                    className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700"
                  >

                    <label
                      htmlFor="transactionReference"
                      className="mb-2 block text-sm font-bold"
                    >
                      {text.transactionReference}
                    </label>

                    <input
                      id="transactionReference"
                      type="text"
                      value={transactionReference}
                      onChange={(event) =>
                        setTransactionReference(event.target.value)
                      }
                      minLength={4}
                      maxLength={100}
                      required
                      placeholder={text.referencePlaceholder}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900"
                    />

                    <button
                      type="submit"
                      disabled={
                        isSubmittingReference ||
                        remainingSeconds <= 0
                      }
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                      {isSubmittingReference ? (

                        <>
                          <LoaderCircle
                            size={18}
                            className="animate-spin"
                          />

                          {text.submitting}
                        </>

                      ) : (

                        <>
                          {text.submitReference}

                          <ArrowRight size={18} />
                        </>

                      )}

                    </button>

                  </form>
                )}

              {/* CASH PAYMENT */}

              {payment.paymentMethod?.methodType === 'cash' && (

                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950/20">

                  <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                    {text.cashInstructions}
                  </p>

                </div>
              )}

              {/* PAYMENT STATUS */}

              <div className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700">

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <div>

                    <p className="text-xs font-semibold text-slate-500">
                      {text.status}
                    </p>

                    <p
                      className={`mt-2 inline-flex rounded-full px-3 py-1.5 text-xs font-extrabold uppercase ${
                        currentStatus === 'successful'
                          ? 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400'
                          : currentStatus === 'failed' ||
                              currentStatus === 'cancelled'
                            ? 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                      }`}
                    >
                      {currentStatus || 'pending'}
                    </p>

                  </div>

                  {referenceSubmitted && (

                    <button
                      type="button"
                      onClick={() => paymentStatusQuery.refetch()}
                      disabled={paymentStatusQuery.isFetching}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700"
                    >

                      <RefreshCw
                        size={14}
                        className={
                          paymentStatusQuery.isFetching
                            ? 'animate-spin'
                            : ''
                        }
                      />

                      {text.refresh}

                    </button>
                  )}

                </div>

                <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
                  {getStatusMessage(currentStatus)}
                </p>

              </div>

            </div>
          )}

          {/* SECURITY NOTE */}

          <div className="mt-6 flex items-start gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-900">

            <ShieldCheck
              size={19}
              className="shrink-0 text-blue-600"
            />

            <p className="text-xs leading-6 text-slate-500">
              {text.security}
            </p>

          </div>

        </>
      )}

    </section>
  )
}

export default BookingPayment
