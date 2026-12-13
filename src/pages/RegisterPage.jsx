import { Link } from 'react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { UserRound, Phone, LockKeyhole } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

function RegisterPage() {
  const { t } = useLanguage()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')

  function handleSubmit(event) {
    event.preventDefault()

    toast.info(
      t('register.notConnected')
    )
  }

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-16">

      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/40 dark:border-slate-800 dark:bg-[#111827] dark:shadow-black/20 sm:p-9">

        <div className="mb-8 text-center">

          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            {t('register.title')}
          </h1>

          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            {t('register.description')}
          </p>

        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t('register.fullName')}
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 dark:border-slate-700">
              <UserRound size={18} className="text-blue-600" />

              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('register.fullNamePlaceholder')}
                required
                maxLength={150}
                className="w-full bg-transparent py-3.5 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t('register.phone')}
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 dark:border-slate-700">
              <Phone size={18} className="text-blue-600" />

              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+2507..."
                required
                className="w-full bg-transparent py-3.5 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t('register.password')}
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 dark:border-slate-700">
              <LockKeyhole size={18} className="text-blue-600" />

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('register.passwordPlaceholder')}
                minLength={8}
                required
                className="w-full bg-transparent py-3.5 text-sm outline-none"
              />
            </div>

            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {t('register.passwordHelp')}
            </p>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white transition hover:bg-blue-700"
          >
            {t('register.submit')}
          </button>

        </form>

        <p className="mt-7 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('register.haveAccount')}

          <Link
            to="/injira"
            className="ml-1 font-bold text-blue-600 hover:text-blue-700"
          >
            {t('register.loginLink')}
          </Link>
        </p>

      </div>

    </div>
  )
}

export default RegisterPage