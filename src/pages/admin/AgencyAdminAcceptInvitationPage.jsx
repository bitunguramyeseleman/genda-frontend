import { useState } from 'react'

import {
  useNavigate,
  useSearchParams,
} from 'react-router'

import {
  BusFront,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

import { toast } from 'sonner'

import api from '../../lib/api'
import { useLanguage } from '../../context/LanguageContext'

function AgencyAdminAcceptInvitationPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const { language } = useLanguage()
  const isEN = language === 'EN'

  const token = searchParams.get('token') || ''

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const text = {
    title: isEN ? 'Complete your invitation' : 'Soza kwakira ubutumire',
    description: isEN
      ? 'Create a secure password to activate your Agency Admin account.'
      : 'Shyiraho password ikomeye kugira ngo utangire gukoresha konti ya Agency Admin.',

    password: isEN ? 'New password' : 'Password nshya',
    confirmPassword: isEN
      ? 'Confirm password'
      : 'Ongera wandike password',

    passwordHint: isEN
      ? 'Use at least 12 characters.'
      : 'Koresha nibura inyuguti 12.',

    submit: isEN ? 'Activate account' : 'Fungura konti',
    submitting: isEN ? 'Activating account...' : 'Turimo gufungura konti...',

    invalidLink: isEN
      ? 'This invitation link is invalid or incomplete.'
      : 'Iyi invitation link ntabwo yemewe cyangwa ntuzuye.',

    passwordShort: isEN
      ? 'Password must contain at least 12 characters.'
      : 'Password igomba kuba nibura inyuguti 12.',

    passwordLong: isEN
      ? 'Password must not exceed 128 characters.'
      : 'Password ntigomba kurenza inyuguti 128.',

    mismatch: isEN
      ? 'Passwords do not match.'
      : 'Password ebyiri ntizihuye.',

    success: isEN
      ? 'Your Agency Admin account has been created successfully.'
      : 'Konti yawe ya Agency Admin yakozwe neza.',

    login: isEN ? 'Go to login' : 'Komeza ujye kuri login',

    security: isEN
      ? 'Secure invitation verification'
      : 'Kugenzura ubutumire mu buryo burinzwe',

    invalidTitle: isEN
      ? 'Invalid invitation'
      : 'Invitation ntiyemewe',
  }

  const validToken = /^[A-Za-z0-9_-]{43}$/.test(token)

  async function handleSubmit(event) {
    event.preventDefault()

    if (loading) return

    setError('')

    if (!validToken) {
      setError(text.invalidLink)
      return
    }

    if (password.length < 12) {
      setError(text.passwordShort)
      return
    }

    if (password.length > 128) {
      setError(text.passwordLong)
      return
    }

    if (password !== confirmPassword) {
      setError(text.mismatch)
      return
    }

    setLoading(true)

    try {
      const response = await api.post(
        '/auth/agency-invitations/accept',
        {
          token,
          password,
          confirm_password: confirmPassword,
        }
      )

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || text.invalidLink
        )
      }

      toast.success(text.success)

      navigate('/injira', {
        replace: true,
      })

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        text.invalidLink
      )

    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-[85vh] items-center justify-center bg-slate-50 px-4 py-14 dark:bg-[#090F1B]">

      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-[#0D1626] sm:p-10">

        {/* BRAND */}
        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-3 text-white">
            <BusFront size={27} />
          </div>

          <div>
            <h1 className="text-2xl font-extrabold">
              Genda<span className="text-blue-600">Com</span>
            </h1>

            <p className="text-xs text-slate-400">
              Agency Administration
            </p>
          </div>
        </div>

        {!validToken ? (
          <div className="py-8 text-center">

            <AlertCircle
              size={42}
              className="mx-auto text-red-500"
            />

            <h2 className="mt-5 text-xl font-extrabold">
              {text.invalidTitle}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
              {text.invalidLink}
            </p>

            <button
              type="button"
              onClick={() => navigate('/injira')}
              className="mt-7 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white"
            >
              {text.login}
            </button>

          </div>
        ) : (
          <>
            <div className="mb-8">

              <div className="mb-5 inline-flex rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <ShieldCheck size={25} />
              </div>

              <h2 className="text-2xl font-extrabold">
                {text.title}
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
                {text.description}
              </p>

            </div>

            {error && (
              <div
                role="alert"
                className="mb-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
              >
                <AlertCircle size={19} className="shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="space-y-6"
            >

              {/* PASSWORD */}
              <div>
                <label
                  htmlFor="agency-admin-password"
                  className="mb-2 block text-sm font-bold"
                >
                  {text.password}
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="agency-admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={128}
                    value={password}
                    disabled={loading}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setError('')
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-12 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101E32]"
                    placeholder="••••••••••••"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                <p className="mt-2 text-xs text-slate-400">
                  {text.passwordHint}
                </p>
              </div>

              {/* CONFIRM PASSWORD */}
              <div>
                <label
                  htmlFor="agency-admin-confirm-password"
                  className="mb-2 block text-sm font-bold"
                >
                  {text.confirmPassword}
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="agency-admin-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    maxLength={128}
                    value={confirmPassword}
                    disabled={loading}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value)
                      setError('')
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-12 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101E32]"
                    placeholder="••••••••••••"
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((value) => !value)}
                    aria-label="Toggle password visibility"
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={20} className="animate-spin" />
                    {text.submitting}
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={19} />
                    {text.submit}
                  </>
                )}
              </button>

            </form>

            <div className="mt-7 flex items-center justify-center gap-2 border-t border-slate-200 pt-6 text-xs text-slate-400 dark:border-slate-800">
              <ShieldCheck size={16} />
              {text.security}
            </div>
          </>
        )}

      </div>
    </main>
  )
}

export default AgencyAdminAcceptInvitationPage