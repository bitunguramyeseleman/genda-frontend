import { useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react'
import { toast } from 'sonner'

import api from '../lib/api'
import { useLanguage } from '../context/LanguageContext'

const initialForm = {
  name: '',
  registrationNumber: '',
  phone: '',
  email: '',
  address: '',
  authorized: false,
}

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101E32] dark:text-white'

function Field({ label, icon: Icon, required, children }) {
  return (
    <div>
      <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
        <Icon size={16} className="text-blue-600" />
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  )
}

export default function AgencyRegistrationPage() {
  const { language } = useLanguage()
  const isEN = language === 'EN'

  const [form, setForm] = useState(initialForm)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittedAgency, setSubmittedAgency] = useState(null)

  const text = {
    back: isEN ? 'Back to agencies' : 'Subira ku bigo',
    eyebrow: isEN ? 'JOIN GENDACOM' : 'IYANDIKISHE KURI GENDACOM',
    title: isEN ? 'Register your bus agency' : 'Andikisha ikigo cy’imodoka',
    description: isEN
      ? 'Submit your agency details for review. Your agency will only become active after Super Admin approval.'
      : 'Tanga amakuru y’ikigo cyawe kugira ngo asuzumwe. Ikigo kizemererwa gukoresha GendaCom nyuma yo kwemezwa na Super Admin.',
    agencyName: isEN ? 'Agency legal or trading name' : 'Izina ryemewe cyangwa rikoresha ikigo',
    agencyNamePlaceholder: isEN ? 'e.g. RITCO Ltd' : 'Urugero: RITCO Ltd',
    registration: isEN ? 'Business registration number' : 'Numero y’iyandikwa ry’ikigo',
    registrationPlaceholder: isEN ? 'Enter the official registration number' : 'Andika numero y’iyandikwa ryemewe',
    phone: isEN ? 'Agency contact phone' : 'Telefone y’akazi y’ikigo',
    phonePlaceholder: '+250 7XX XXX XXX',
    email: isEN ? 'Official contact email' : 'Imeyili y’akazi y’ikigo',
    emailPlaceholder: 'info@example.rw',
    address: isEN ? 'Office or registered address' : 'Aho ibiro cyangwa ikigo giherereye',
    addressPlaceholder: isEN ? 'District, city, street or office address' : 'Akarere, umujyi, umuhanda cyangwa aderesi y’ibiro',
    authorized: isEN
      ? 'I confirm that I am authorized to submit this information on behalf of the agency.'
      : 'Ndemeza ko nemerewe gutanga aya makuru mu izina ry’iki kigo.',
    submit: isEN ? 'Submit agency for review' : 'Ohereza ikigo gisuzumwe',
    submitting: isEN ? 'Submitting application...' : 'Turimo kohereza application...',
    required: isEN ? 'Required field' : 'Iki gice kirakenewe',
    successTitle: isEN ? 'Application received' : 'Application yakiriwe',
    successDescription: isEN
      ? 'Your agency application is now pending review. It is not active yet, and no Agency Admin account has been created.'
      : 'Application y’ikigo cyawe iri mu itegereje gusuzumwa. Ntikirakora, kandi nta konti ya Agency Admin irakorwa.',
    status: isEN ? 'Application status' : 'Imiterere ya application',
    pending: isEN ? 'Pending review' : 'Itegereje gusuzumwa',
    reference: isEN ? 'Application reference' : 'Numero iranga application',
    home: isEN ? 'Return to home' : 'Subira ahabanza',
    another: isEN ? 'Submit another agency' : 'Andi makuru y’ikigo',
    noteTitle: isEN ? 'What happens next?' : 'Ibikurikira',
    note: isEN
      ? 'Super Admin will review the submitted details. If approved, Super Admin can invite the person responsible for managing the agency. Submitting this form does not create an admin account.'
      : 'Super Admin azasuzuma amakuru watanze. Iyo yemeye ikigo, ashobora gutumira umuntu uzajya acyobora. Kohereza iyi form ntibihita bikora konti ya Admin.',
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    if (!form.authorized) {
      toast.error(isEN
        ? 'Please confirm that you are authorized to submit this application.'
        : 'Banza wemeze ko wemerewe gutanga application y’iki kigo.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await api.post('/public/agencies/register', {
        name: form.name.trim(),
        registrationNumber: form.registrationNumber.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        authorized: form.authorized,
      })

      const application = response.data?.data

      setSubmittedAgency(application)
      toast.success(response.data?.message || (isEN
        ? 'Agency application submitted.'
        : 'Application y’ikigo yoherejwe.'))
    } catch (error) {
      toast.error(
        error.response?.data?.message || (isEN
          ? 'Could not submit the agency application. Please try again.'
          : 'Ntibyashobotse kohereza application. Ongera ugerageze.')
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  function resetForm() {
    setForm(initialForm)
    setSubmittedAgency(null)
  }

  return (
    <div className="mx-auto min-h-[70vh] max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/ibigo"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
      >
        <ArrowLeft size={17} />
        {text.back}
      </Link>

      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:p-8">
          {submittedAgency ? (
            <div className="py-5">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <CheckCircle2 size={34} />
              </div>
              <h1 className="mt-5 text-center text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                {text.successTitle}
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-7 text-slate-500 dark:text-slate-400">
                {text.successDescription}
              </p>

              <div className="mx-auto mt-7 max-w-lg rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-900/60">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {text.status}
                </p>
                <p className="mt-2 font-bold text-amber-700 dark:text-amber-400">
                  {text.pending}
                </p>
                <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {text.reference}
                </p>
                <p className="mt-2 break-all font-mono text-sm text-slate-800 dark:text-slate-200">
                  {submittedAgency.id}
                </p>
                <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  {submittedAgency.name}
                </p>
              </div>

              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  to="/"
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                >
                  {text.home}
                </Link>
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {text.another}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <p className="text-xs font-extrabold tracking-[0.18em] text-blue-600">
                  {text.eyebrow}
                </p>
                <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                  {text.title}
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500 dark:text-slate-400">
                  {text.description}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <Field label={text.agencyName} icon={Building2} required>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={180}
                    autoComplete="organization"
                    value={form.name}
                    onChange={(event) => updateField('name', event.target.value)}
                    placeholder={text.agencyNamePlaceholder}
                    className={inputClass}
                  />
                </Field>

                <Field label={text.registration} icon={FileText}>
                  <input
                    type="text"
                    maxLength={100}
                    value={form.registrationNumber}
                    onChange={(event) => updateField('registrationNumber', event.target.value)}
                    placeholder={text.registrationPlaceholder}
                    className={inputClass}
                  />
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={text.phone} icon={Phone} required>
                    <input
                      type="tel"
                      required
                      maxLength={25}
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(event) => updateField('phone', event.target.value)}
                      placeholder={text.phonePlaceholder}
                      className={inputClass}
                    />
                  </Field>

                  <Field label={text.email} icon={Mail}>
                    <input
                      type="email"
                      maxLength={190}
                      autoComplete="email"
                      value={form.email}
                      onChange={(event) => updateField('email', event.target.value)}
                      placeholder={text.emailPlaceholder}
                      className={inputClass}
                    />
                  </Field>
                </div>

                <Field label={text.address} icon={MapPin}>
                  <input
                    type="text"
                    maxLength={255}
                    autoComplete="street-address"
                    value={form.address}
                    onChange={(event) => updateField('address', event.target.value)}
                    placeholder={text.addressPlaceholder}
                    className={inputClass}
                  />
                </Field>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.authorized}
                    onChange={(event) => updateField('authorized', event.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{text.authorized}</span>
                </label>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting && <LoaderCircle size={18} className="animate-spin" />}
                  {isSubmitting ? text.submitting : text.submit}
                </button>
              </form>
            </>
          )}
        </section>

        <aside className="h-fit rounded-3xl border border-blue-100 bg-blue-50/70 p-6 dark:border-blue-500/20 dark:bg-blue-500/5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Building2 size={24} />
          </div>
          <h2 className="mt-5 text-lg font-extrabold text-slate-900 dark:text-white">
            {text.noteTitle}
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
            {text.note}
          </p>
        </aside>
      </div>
    </div>
  )
}
