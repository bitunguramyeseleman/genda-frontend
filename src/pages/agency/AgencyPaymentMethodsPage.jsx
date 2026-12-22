
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import {
  CreditCard,
  Smartphone,
  Landmark,
  Banknote,
  Plus,
  Pencil,
  Power,
  LoaderCircle,
  RefreshCw,
  Wallet,
  X,
  CheckCircle2,
} from 'lucide-react'

import { toast } from 'sonner'

import api from '../../lib/api'
import { useLanguage } from '../../context/LanguageContext'

const EMPTY_FORM = {
  methodType: 'mobile_money',
  providerName: '',
  accountName: '',
  accountNumber: '',
  merchantCode: '',
  instructions: '',
}

function AgencyPaymentMethodsPage() {
  const { language } = useLanguage()
  const isEN = language === 'EN'

  const queryClient = useQueryClient()

  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)

  const text = {
    title: isEN ? 'Payment Methods' : 'Uburyo bwo kwishyura',
    description: isEN
      ? 'Manage the payment methods passengers can use to pay your agency.'
      : 'Genzura uburyo abagenzi bashobora gukoresha bishyura ikigo cyawe.',
    add: isEN ? 'Add payment method' : 'Ongeraho uburyo bwo kwishyura',
    edit: isEN ? 'Edit' : 'Hindura',
    save: isEN ? 'Save method' : 'Bika uburyo bwo kwishyura',
    update: isEN ? 'Update method' : 'Hindura uburyo bwo kwishyura',
    cancel: isEN ? 'Cancel' : 'Hagarika',
    provider: isEN ? 'Provider / Bank name' : 'Izina rya service cyangwa banki',
    providerPlaceholder: isEN
      ? 'e.g. MTN Mobile Money'
      : 'Urugero: MTN Mobile Money',
    type: isEN ? 'Payment type' : 'Ubwoko bwo kwishyura',
    accountName: isEN ? 'Account name' : 'Amazina ya konti',
    accountNumber: isEN ? 'Account number' : 'Numero ya konti',
    merchantCode: isEN ? 'Merchant code (optional)' : 'Merchant Code (si ngombwa)',
    instructions: isEN ? 'Payment instructions' : 'Amabwiriza yo kwishyura',
    instructionsPlaceholder: isEN
      ? 'Explain how passengers should pay...'
      : 'Sobanura uko umugenzi agomba kwishyura...',
    requiredAccount: isEN
      ? 'Required for Mobile Money and Bank Transfer.'
      : 'Birakenewe kuri Mobile Money na Bank Transfer.',
    active: isEN ? 'Active' : 'Birakora',
    inactive: isEN ? 'Inactive' : 'Ntibikora',
    activate: isEN ? 'Activate' : 'Emera gukora',
    deactivate: isEN ? 'Deactivate' : 'Hagarika',
    empty: isEN
      ? 'No payment methods added yet.'
      : 'Nta buryo bwo kwishyura burashyirwamo.',
    emptyDescription: isEN
      ? 'Add at least one payment method so passengers can pay for their bookings.'
      : 'Ongeramo nibura uburyo bumwe kugira ngo abagenzi babashe kwishyura booking zabo.',
    loading: isEN ? 'Loading payment methods...' : 'Turimo kuzana uburyo bwo kwishyura...',
    error: isEN
      ? 'Unable to load payment methods.'
      : 'Ntibyashobotse kubona uburyo bwo kwishyura.',
    retry: isEN ? 'Try again' : 'Ongera ugerageze',
    mobileMoney: isEN ? 'Mobile Money' : 'Mobile Money',
    bankTransfer: isEN ? 'Bank Transfer' : 'Kohereza kuri Banki',
    cash: isEN ? 'Cash' : 'Amafaranga mu ntoki',
    other: isEN ? 'Other' : 'Ubundi buryo',
    saving: isEN ? 'Saving...' : 'Turimo kubika...',
    updated: isEN ? 'Payment method updated.' : 'Uburyo bwo kwishyura bwahinduwe neza.',
    created: isEN ? 'Payment method added.' : 'Uburyo bwo kwishyura bwongeweho neza.',
    statusUpdated: isEN
      ? 'Payment method status updated.'
      : 'Imiterere y’uburyo bwo kwishyura yahinduwe neza.',
    accountRequired: isEN
      ? 'Enter an account name and account number.'
      : 'Andika amazina ya konti na numero ya konti.',
    methodLabel: isEN ? 'Method details' : 'Amakuru y’uburyo bwo kwishyura',
    activeOnly: isEN
      ? 'Only active methods are shown to passengers.'
      : 'Abagenzi babona gusa uburyo buri kuri active.',
    noAccount: isEN ? 'No account details' : 'Nta makuru ya konti',
  }

  const methodTypes = [
    {
      value: 'mobile_money',
      label: text.mobileMoney,
      icon: Smartphone,
    },
    {
      value: 'bank_transfer',
      label: text.bankTransfer,
      icon: Landmark,
    },
    {
      value: 'cash',
      label: text.cash,
      icon: Banknote,
    },
    {
      value: 'other',
      label: text.other,
      icon: Wallet,
    },
  ]

  const methodsQuery = useQuery({
    queryKey: ['agency-payment-methods'],

    queryFn: async () => {
      const response = await api.get('/agency/payment-methods')

      return response.data.data || []
    },

    staleTime: 30 * 1000,
    retry: 1,
  })

  const methods = methodsQuery.data || []

  const requiresAccount = [
    'mobile_money',
    'bank_transfer',
  ].includes(form.methodType)

  function updateField(event) {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingId(null)
  }

  function startEditing(method) {
    setEditingId(method.id)

    setForm({
      methodType: method.methodType,
      providerName: method.providerName || '',
      accountName: method.accountName || '',
      accountNumber: method.accountNumber || '',
      merchantCode: method.merchantCode || '',
      instructions: method.instructions || '',
    })

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSaving) return

    if (
      requiresAccount &&
      (!form.accountName.trim() || !form.accountNumber.trim())
    ) {
      toast.error(text.accountRequired)
      return
    }

    setIsSaving(true)

    try {
      const payload = {
        methodType: form.methodType,
        providerName: form.providerName.trim(),
        accountName: form.accountName.trim(),
        accountNumber: form.accountNumber.trim(),
        merchantCode: form.merchantCode.trim(),
        instructions: form.instructions.trim(),
      }

      if (editingId) {
        await api.patch(
          `/agency/payment-methods/${editingId}`,
          payload
        )

        toast.success(text.updated)
      } else {
        await api.post('/agency/payment-methods', payload)

        toast.success(text.created)
      }

      resetForm()

      await queryClient.invalidateQueries({
        queryKey: ['agency-payment-methods'],
      })

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        (isEN
          ? 'Unable to save payment method.'
          : 'Ntibyashobotse kubika uburyo bwo kwishyura.')
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function toggleMethod(method) {
    if (updatingId) return

    setUpdatingId(method.id)

    try {
      await api.patch(
        `/agency/payment-methods/${method.id}`,
        {
          isActive: !method.isActive,
        }
      )

      toast.success(text.statusUpdated)

      await queryClient.invalidateQueries({
        queryKey: ['agency-payment-methods'],
      })

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        (isEN
          ? 'Unable to update payment method.'
          : 'Ntibyashobotse guhindura uburyo bwo kwishyura.')
      )
    } finally {
      setUpdatingId(null)
    }
  }

  function getMethodTypeLabel(type) {
    return (
      methodTypes.find((item) => item.value === type)?.label ||
      type
    )
  }

  function getMethodIcon(type) {
    const Icon =
      methodTypes.find((item) => item.value === type)?.icon ||
      CreditCard

    return Icon
  }

  return (
    <div className="mx-auto max-w-6xl">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>
          <p className="text-sm font-bold text-blue-600">
            {isEN ? 'AGENCY MANAGEMENT' : 'IMICUNGIRE Y’IKIGO'}
          </p>

          <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            {text.title}
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500 dark:text-slate-400">
            {text.description}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400">
          <CheckCircle2 size={17} />
          {text.activeOnly}
        </div>

      </div>

      {/* FORM */}

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] md:p-8">

        <div className="mb-6 flex items-center gap-3">

          <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            {editingId ? <Pencil size={22} /> : <Plus size={22} />}
          </div>

          <div>
            <h2 className="text-lg font-bold">
              {editingId
                ? text.edit
                : text.add}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {text.methodLabel}
            </p>
          </div>

        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >

          {/* PAYMENT TYPE */}

          <div>
            <label
              htmlFor="methodType"
              className="mb-2 block text-sm font-semibold"
            >
              {text.type}
            </label>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

              {methodTypes.map((item) => {
                const Icon = item.icon
                const selected = form.methodType === item.value

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        methodType: item.value,
                      }))
                    }
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600 dark:bg-blue-500/10 dark:text-blue-400'
                        : 'border-slate-200 hover:border-blue-300 dark:border-slate-700'
                    }`}
                  >
                    <Icon size={21} />

                    <span className="text-sm font-bold">
                      {item.label}
                    </span>
                  </button>
                )
              })}

            </div>
          </div>

          {/* PROVIDER */}

          <div>
            <label
              htmlFor="providerName"
              className="mb-2 block text-sm font-semibold"
            >
              {text.provider}
            </label>

            <input
              id="providerName"
              name="providerName"
              value={form.providerName}
              onChange={updateField}
              required
              maxLength={120}
              placeholder={text.providerPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          {/* ACCOUNT DETAILS */}

          <div className="grid gap-5 md:grid-cols-2">

            <div>
              <label
                htmlFor="accountName"
                className="mb-2 block text-sm font-semibold"
              >
                {text.accountName}
                {requiresAccount && (
                  <span className="ml-1 text-red-500">*</span>
                )}
              </label>

              <input
                id="accountName"
                name="accountName"
                value={form.accountName}
                onChange={updateField}
                required={requiresAccount}
                maxLength={150}
                placeholder={
                  isEN
                    ? 'Name registered on the account'
                    : 'Amazina yanditse kuri konti'
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="accountNumber"
                className="mb-2 block text-sm font-semibold"
              >
                {text.accountNumber}
                {requiresAccount && (
                  <span className="ml-1 text-red-500">*</span>
                )}
              </label>

              <input
                id="accountNumber"
                name="accountNumber"
                value={form.accountNumber}
                onChange={updateField}
                required={requiresAccount}
                maxLength={100}
                placeholder={
                  isEN
                    ? 'Phone or bank account number'
                    : 'Numero ya telefone cyangwa konti'
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

          </div>

          <p className="text-xs text-slate-500">
            {text.requiredAccount}
          </p>

          {/* MERCHANT CODE */}

          <div>
            <label
              htmlFor="merchantCode"
              className="mb-2 block text-sm font-semibold"
            >
              {text.merchantCode}
            </label>

            <input
              id="merchantCode"
              name="merchantCode"
              value={form.merchantCode}
              onChange={updateField}
              maxLength={100}
              placeholder="Merchant code"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          {/* PAYMENT INSTRUCTIONS */}

          <div>
            <label
              htmlFor="instructions"
              className="mb-2 block text-sm font-semibold"
            >
              {text.instructions}
            </label>

            <textarea
              id="instructions"
              name="instructions"
              value={form.instructions}
              onChange={updateField}
              rows={4}
              maxLength={2000}
              placeholder={text.instructionsPlaceholder}
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          {/* ACTIONS */}

          <div className="flex flex-wrap gap-3">

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Plus size={18} />
              )}

              {isSaving
                ? text.saving
                : editingId
                  ? text.update
                  : text.save}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-6 py-3.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X size={17} />
                {text.cancel}
              </button>
            )}

          </div>

        </form>

      </section>

      {/* EXISTING METHODS */}

      <section className="mt-10">

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="text-xl font-extrabold">
              {isEN ? 'Your payment methods' : 'Uburyo ikigo cyawe gikoresha'}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {isEN
                ? `${methods.length} payment method(s) registered`
                : `Uburyo bwo kwishyura bwashyizweho: ${methods.length}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => methodsQuery.refetch()}
            disabled={methodsQuery.isFetching}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={16}
              className={methodsQuery.isFetching ? 'animate-spin' : ''}
            />
            {isEN ? 'Refresh' : 'Vugurura'}
          </button>

        </div>

        {/* LOADING */}

        {methodsQuery.isLoading && (
          <div className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-[#111827]">

            <LoaderCircle
              size={35}
              className="animate-spin text-blue-600"
            />

            <p className="mt-4 text-sm font-semibold text-slate-500">
              {text.loading}
            </p>

          </div>
        )}

        {/* ERROR */}

        {methodsQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/20">

            <p className="font-semibold text-red-700 dark:text-red-300">
              {text.error}
            </p>

            <button
              type="button"
              onClick={() => methodsQuery.refetch()}
              className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              {text.retry}
            </button>

          </div>
        )}

        {/* EMPTY */}

        {!methodsQuery.isLoading &&
          !methodsQuery.isError &&
          methods.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#111827]">

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <CreditCard size={30} />
              </div>

              <h3 className="mt-5 text-lg font-bold">
                {text.empty}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-500">
                {text.emptyDescription}
              </p>

            </div>
          )}

        {/* METHOD CARDS */}

        {!methodsQuery.isLoading &&
          !methodsQuery.isError &&
          methods.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2">

              {methods.map((method) => {
                const Icon = getMethodIcon(method.methodType)

                return (
                  <article
                    key={method.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]"
                  >

                    <div className="flex items-start justify-between gap-3">

                      <div className="flex min-w-0 items-center gap-3">

                        <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                          <Icon size={22} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-bold">
                            {method.providerName}
                          </h3>

                          <p className="mt-1 text-xs text-slate-500">
                            {getMethodTypeLabel(method.methodType)}
                          </p>
                        </div>

                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                          method.isActive
                            ? 'bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                        }`}
                      >
                        {method.isActive ? text.active : text.inactive}
                      </span>

                    </div>

                    <div className="mt-6 space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-900">

                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-slate-500">
                          {text.accountName}
                        </span>

                        <span className="text-right font-semibold">
                          {method.accountName || '—'}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-slate-500">
                          {text.accountNumber}
                        </span>

                        <span className="break-all text-right font-semibold">
                          {method.accountNumber || text.noAccount}
                        </span>
                      </div>

                      {method.merchantCode && (
                        <div className="flex justify-between gap-3 text-sm">
                          <span className="text-slate-500">
                            Merchant Code
                          </span>

                          <span className="break-all text-right font-semibold">
                            {method.merchantCode}
                          </span>
                        </div>
                      )}

                      {method.instructions && (
                        <div className="border-t border-slate-200 pt-3 text-sm dark:border-slate-700">
                          <p className="mb-1 text-xs font-semibold text-slate-500">
                            {text.instructions}
                          </p>

                          <p className="whitespace-pre-wrap leading-6">
                            {method.instructions}
                          </p>
                        </div>
                      )}

                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">

                      <button
                        type="button"
                        onClick={() => startEditing(method)}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <Pencil size={15} />
                        {text.edit}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleMethod(method)}
                        disabled={updatingId === method.id}
                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:opacity-50 ${
                          method.isActive
                            ? 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20'
                            : 'bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-500/10 dark:text-green-400 dark:hover:bg-green-500/20'
                        }`}
                      >
                        {updatingId === method.id ? (
                          <LoaderCircle
                            size={15}
                            className="animate-spin"
                          />
                        ) : (
                          <Power size={15} />
                        )}

                        {method.isActive
                          ? text.deactivate
                          : text.activate}
                      </button>

                    </div>

                  </article>
                )
              })}

            </div>
          )}

      </section>

    </div>
  )
}

export default AgencyPaymentMethodsPage
