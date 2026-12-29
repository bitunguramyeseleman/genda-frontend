import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  BusFront, Phone, LockKeyhole, Eye, EyeOff, ArrowRight,
  LoaderCircle, AlertCircle, Check,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'
import {
  CONFETTI, SPARKS, STYLES, inputClass, ValidMark, DodgeButton, deviceName,
} from '../components/authShared'

const PHONE_PATTERN = /^[+0-9][0-9\s()+-]{6,24}$/
const REDIRECT_SECONDS = 3
const HOME = { super_admin: '/developer/center/big', agency_admin: '/agency/center' }
const homeFor = (role) => HOME[role] || '/'

function LoginPage() {
  const navigate = useNavigate()
  const { login, user, loading: authLoading } = useAuth()
  const { language } = useLanguage()
  const isEN = language === 'EN'
  const t = (en, rw) => (isEN ? en : rw)

  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState('idle') // idle | submitting | success
  const [errorMessage, setErrorMessage] = useState('')
  const [signedIn, setSignedIn] = useState(null)
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS)

  const isSubmitting = status === 'submitting'
  const phoneValid = PHONE_PATTERN.test(phone.trim())
  const ready = phoneValid && password.length > 0

  // Redirect users who were already signed in (not during our success animation)
  useEffect(() => {
    if (authLoading || !user || status !== 'idle') return
    navigate(homeFor(user.role), { replace: true })
  }, [user, authLoading, status, navigate])

  // Countdown, then redirect after a fresh login
  useEffect(() => {
    if (status !== 'success') return
    if (seconds === 0) {
      navigate(homeFor(signedIn.role), { replace: true })
      return
    }
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [status, seconds, signedIn, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    if (status !== 'idle') return
    setErrorMessage('')

    const cleanPhone = phone.trim()

    if (!cleanPhone || !password) {
      setErrorMessage(t('Please enter your phone number and password.', 'Andika numero ya telefone n’ijambo ry’ibanga.'))
      return
    }
    if (!PHONE_PATTERN.test(cleanPhone)) {
      setErrorMessage(t('Enter a valid phone number.', 'Andika numero ya telefone yemewe.'))
      return
    }

    setStatus('submitting')

    try {
      const response = await login({ phone: cleanPhone, password })
      setSignedIn({
        role: response.user.role,
        phone: cleanPhone,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        device: deviceName(),
      })
      setStatus('success')
      toast.success(t('Login successful!', 'Winjiye muri GendaCom neza!'))
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
        error.message ||
        t('Login failed. Please try again.', 'Kwinjira byanze. Ongera ugerageze.')
      )
      setStatus('idle')
    }
  }

  if (authLoading && status === 'idle') {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <LoaderCircle size={35} className="animate-spin text-blue-600" />
      </div>
    )
  }

  if (user && status === 'idle') return null

  return (
    <main className="relative flex min-h-[85vh] items-center justify-center overflow-hidden bg-slate-50 px-4 py-14 dark:bg-[#090F1B]">
      <style>{STYLES}</style>

      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_11px,rgba(37,99,235,0.06)_11px_12px)]" />
      <div className="gc-breathe pointer-events-none absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/15 blur-3xl" />

      <div className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className={`gc-rise relative z-10 grid w-full max-w-6xl overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-2xl shadow-slate-900/5 dark:border-slate-800 dark:bg-[#0D1626] lg:grid-cols-2 ${status === 'success' ? 'gc-glow' : ''}`}>

        {status === 'success' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
            <span className="gc-beam-x absolute left-0 top-0 h-1 w-full origin-left bg-blue-500" />
            <span className="gc-beam-y absolute right-0 top-0 h-full w-1 origin-top bg-indigo-500" />
            <span className="gc-beam-x absolute bottom-0 left-0 h-1 w-full origin-right bg-blue-500" />
            <span className="gc-beam-y absolute left-0 top-0 h-full w-1 origin-bottom bg-indigo-500" />
            {SPARKS.map((style, i) => (
              <span key={i} style={style} className="gc-spark absolute h-1.5 w-1.5 rounded-full bg-blue-400" />
            ))}
          </div>
        )}

        {/* LEFT PANEL */}
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-blue-800 via-blue-700 to-indigo-800 p-10 text-white lg:block xl:p-14">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute -bottom-36 -left-24 h-96 w-96 rounded-full border border-white/10" />

          <div className="relative z-10">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
                <BusFront size={30} />
              </div>
              <span className="text-2xl font-extrabold tracking-tight">GendaCom</span>
            </Link>

            <h2 className="mt-28 max-w-md text-4xl font-extrabold leading-tight xl:text-5xl">
              {t('Travel made simple.', 'Tugendane byoroshye.')}
            </h2>
            <p className="mt-6 text-base leading-8 text-blue-100">
              {t('Find a trip and book a seat.', 'Shaka urugendo kandi ubike intebe.')}
            </p>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="flex items-center justify-center p-6 sm:p-10 xl:p-14">
          <div className="w-full max-w-md">
            <Link to="/" className="mb-10 inline-flex items-center gap-3 lg:hidden">
              <div className="rounded-xl bg-blue-600 p-3 text-white">
                <BusFront size={25} />
              </div>
              <span className="text-xl font-extrabold">
                Genda<span className="text-blue-600">Com</span>
              </span>
            </Link>

            {status === 'success' ? (
              <div role="status" className="py-8 text-center">
                <div className="relative mx-auto h-24 w-24">
                  {CONFETTI.map((style, i) => (
                    <span key={i} style={style} className="gc-confetti absolute left-1/2 top-1/2 h-1.5 w-3 rounded-full" />
                  ))}
                  <div className="gc-pop flex h-24 w-24 items-center justify-center rounded-full bg-blue-600 text-white shadow-xl shadow-blue-600/40">
                    <Check size={44} strokeWidth={3} />
                  </div>
                </div>

                <h2 className="gc-rise mt-7 text-3xl font-extrabold">{t('You’re in!', 'Winjiye!')}</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {t('Signed in as', 'Winjiye nka')}{' '}
                  <strong className="text-blue-600">{signedIn.phone}</strong>
                </p>

                <dl style={{ animationDelay: '.25s' }} className="gc-rise mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 px-4 text-xs dark:divide-slate-700 dark:border-slate-700">
                  {[
                    [t('Signed in at', 'Winjiye saa'), signedIn.time],
                    [t('Device', 'Igikoresho'), signedIn.device],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between py-3">
                      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
                      <dd className="font-bold">{value}</dd>
                    </div>
                  ))}
                </dl>

                <button
                  type="button"
                  autoFocus
                  onClick={() => setSeconds(0)}
                  className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
                >
                  {t('Continue', 'Komeza')} <ArrowRight size={19} />
                </button>
                <p className="mt-4 text-xs text-slate-400">
                  {t(`Redirecting in ${seconds}s`, `Turakohereza mu masegonda ${seconds}`)}
                </p>
              </div>
            ) : (
              <>
                <div className="mb-9">
                  <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {t('Welcome back!', 'Murakaza neza!')}
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
                    {t('Sign in to GendaCom.', 'Injira muri GendaCom.')}
                  </p>
                </div>

                {errorMessage && (
                  <div role="alert" className="gc-shake mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />
                    <p>{errorMessage}</p>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                  <div>
                    <label htmlFor="login-phone" className="mb-2 block text-sm font-bold">
                      {t('Phone number', 'Numero ya telefone')}
                    </label>
                    <div className="relative">
                      <Phone size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        id="login-phone"
                        type="tel"
                        name="phone"
                        autoComplete="tel"
                        required
                        maxLength={25}
                        value={phone}
                        disabled={isSubmitting}
                        onChange={(e) => { setPhone(e.target.value); setErrorMessage('') }}
                        placeholder={t('Enter your phone number', 'Andika numero ya telefone')}
                        className={`${inputClass} pr-12`}
                      />
                      <ValidMark show={phoneValid} className="right-4" />
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label htmlFor="login-password" className="text-sm font-bold">
                        {t('Password', 'Ijambo ry’ibanga')}
                      </label>
                      <Link to="/forgot-password" className="text-xs font-semibold text-blue-600 hover:text-blue-700">
                        {t('Forgot password?', 'Wibagiwe ijambo ry’ibanga?')}
                      </Link>
                    </div>
                    <div className="relative">
                      <LockKeyhole size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        autoComplete="current-password"
                        required
                        maxLength={256}
                        value={password}
                        disabled={isSubmitting}
                        onChange={(e) => { setPassword(e.target.value); setErrorMessage('') }}
                        placeholder={t('Enter your password', 'Andika ijambo ry’ibanga')}
                        className={`${inputClass} pr-20`}
                      />
                      <ValidMark show={password.length > 0} className="right-12" />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        disabled={isSubmitting}
                        aria-label={showPassword
                          ? t('Hide password', 'Hisha ijambo ry’ibanga')
                          : t('Show password', 'Erekana ijambo ry’ibanga')}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-600"
                      >
                        {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                      </button>
                    </div>
                  </div>

                  <DodgeButton
                    ready={ready}
                    busy={isSubmitting}
                    t={t}
                    label={t('Sign in', 'Injira')}
                    busyLabel={t('Signing in...', 'Turimo kukwinjiza...')}
                    hint={t('Fill both fields to calm the button down.', 'Uzuza imyanya yombi kugira ngo buto ituze.')}
                  />
                </form>

                <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  {t("Don't have an account?", 'Nta konti ufite?')}{' '}
                  <Link to="/iyandikishe" className="font-bold text-blue-600 hover:text-blue-700">
                    {t('Create account', 'Fungura konti')}
                  </Link>
                </p>
              </>
            )}

            <p className="mt-10 border-t border-slate-200 pt-6 text-center text-xs text-slate-400 dark:border-slate-800">
              © {new Date().getFullYear()} GendaCom. {t('All rights reserved.', 'Uburenganzira bwose burubahirijwe.')}
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}

export default LoginPage