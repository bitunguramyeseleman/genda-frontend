import { useEffect, useState } from 'react'

import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router'

import {
  BusFront,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  Globe,
} from 'lucide-react'

import { toast } from 'sonner'

import { useAuth } from '../context/AuthContext'
import { useLanguage } from '../context/LanguageContext'

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const { login, user, loading: authLoading } = useAuth()
  const { language } = useLanguage()

  const isEN = language === 'EN'

  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const text = {
    brand: 'GendaCom',
    tagline: isEN
      ? 'Your journey starts here.'
      : 'Urugendo rwawe rutangirira hano.',

    welcome: isEN ? 'Welcome back!' : 'Murakaza neza!',
    description: isEN
      ? 'Sign in to continue with GendaCom.'
      : 'Injira muri konti yawe ukomeze gukoresha GendaCom.',

    phone: isEN ? 'Phone number' : 'Numero ya telefone',
    phonePlaceholder: isEN
      ? 'Enter your phone number'
      : 'Andika numero ya telefone',

    password: isEN ? 'Password' : 'Ijambo ry’ibanga',
    passwordPlaceholder: isEN
      ? 'Enter your password'
      : 'Andika ijambo ry’ibanga',

    forgot: isEN
      ? 'Forgot password?'
      : 'Wibagiwe ijambo ry’ibanga?',

    login: isEN ? 'Sign in' : 'Injira',
    loggingIn: isEN ? 'Signing in...' : 'Turimo kukwinjiza...',

    noAccount: isEN
      ? "Don't have an account?"
      : 'Nta konti ufite?',

    register: isEN ? 'Create account' : 'Fungura konti',

    secure: isEN
      ? 'Secure account access'
      : 'Kwinjira mu buryo burinzwe',

    secureDescription: isEN
      ? 'Your account information is protected.'
      : 'Amakuru ya konti yawe arinzwe.',

    invalidPhone: isEN
      ? 'Enter a valid phone number.'
      : 'Andika numero ya telefone yemewe.',

    missingFields: isEN
      ? 'Please enter your phone number and password.'
      : 'Andika numero ya telefone n’ijambo ry’ibanga.',

    loginError: isEN
      ? 'Login failed. Please try again.'
      : 'Kwinjira byanze. Ongera ugerageze.',

    showPassword: isEN
      ? 'Show password'
      : 'Erekana ijambo ry’ibanga',

    hidePassword: isEN
      ? 'Hide password'
      : 'Hisha ijambo ry’ibanga',

    footer: isEN
      ? 'All rights reserved.'
      : 'Uburenganzira bwose burubahirijwe.',
  }

  // =====================================
  // REDIRECT LOGGED-IN USERS
  // =====================================

  useEffect(() => {
    if (authLoading || !user) return

    if (user.role === 'super_admin') {
      navigate('/developer/center/big', {
        replace: true,
      })

      return
    }

    if (user.role === 'agency_admin') {
      navigate('/agency/center', {
        replace: true,
      })

      return
    }

    navigate('/', {
      replace: true,
    })
  }, [user, authLoading, navigate])

  // =====================================
  // LOGIN SUBMISSION
  // =====================================

  async function handleSubmit(event) {
    event.preventDefault()

    if (isSubmitting) return

    setErrorMessage('')

    const cleanPhone = phone.trim()

    if (!cleanPhone || !password) {
      setErrorMessage(text.missingFields)
      return
    }

    if (!/^[+0-9][0-9\s()+-]{6,24}$/.test(cleanPhone)) {
      setErrorMessage(text.invalidPhone)
      return
    }

    setIsSubmitting(true)

    try {
      const response = await login({
        phone: cleanPhone,
        password,
      })

      const authenticatedUser = response.user

      toast.success(
        isEN
          ? 'Login successful!'
          : 'Winjiye muri GendaCom neza!'
      )

      // Redirect based on verified backend role
      if (authenticatedUser.role === 'super_admin') {
        navigate('/developer/center/big', {
          replace: true,
        })

        return
      }

      if (authenticatedUser.role === 'agency_admin') {
        navigate('/agency/center', {
          replace: true,
        })

        return
      }

      // Passenger
      navigate('/', {
        replace: true,
      })

    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        text.loginError

      setErrorMessage(message)

    } finally {
      setIsSubmitting(false)
    }
  }

  // Wait for current authentication check
  if (authLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <LoaderCircle
          size={35}
          className="animate-spin text-blue-600"
        />
      </div>
    )
  }

  if (user) {
    return null
  }

  return (
    <main className="relative flex min-h-[85vh] items-center justify-center overflow-hidden bg-slate-50 px-4 py-14 dark:bg-[#090F1B]">

      {/* BACKGROUND DECORATION */}
      <div className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />

      <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative z-10 grid w-full max-w-6xl overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-2xl shadow-slate-900/5 dark:border-slate-800 dark:bg-[#0D1626] lg:grid-cols-2">

        {/* LEFT INFORMATION PANEL */}
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-blue-800 via-blue-700 to-indigo-800 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">

          {/* Decorative circles */}
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />

          <div className="absolute -bottom-36 -left-24 h-96 w-96 rounded-full border border-white/10" />

          <div className="relative z-10">

            {/* BRAND */}
            <Link
              to="/"
              className="inline-flex items-center gap-3"
            >
              <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
                <BusFront size={30} />
              </div>

              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  GendaCom
                </h1>

                <p className="text-xs text-blue-100">
                  Travel made easy
                </p>
              </div>

            </Link>

            <div className="mt-20 max-w-md">

              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wider">
                {text.secure}
              </span>

              <h2 className="mt-8 text-4xl font-extrabold leading-tight xl:text-5xl">
                {text.tagline}
              </h2>

              <p className="mt-6 text-base leading-8 text-blue-100">
                {isEN
                  ? 'Find your bus, choose your departure time and travel with confidence.'
                  : 'Shaka imodoka, hitamo isaha yo guhaguruka kandi ugende wizeye.'}
              </p>

            </div>

          </div>

          {/* BOTTOM SECURITY */}
          <div className="relative z-10 flex items-center gap-3 border-t border-white/20 pt-6">

            <div className="rounded-xl bg-white/10 p-3">
              <ShieldCheck size={24} />
            </div>

            <div>
              <p className="text-sm font-bold">
                {text.secure}
              </p>

              <p className="mt-1 text-xs text-blue-100">
                {text.secureDescription}
              </p>
            </div>

          </div>

        </div>

        {/* RIGHT LOGIN PANEL */}
        <div className="flex items-center justify-center p-6 sm:p-10 xl:p-14">

          <div className="w-full max-w-md">

            {/* MOBILE BRAND */}
            <Link
              to="/"
              className="mb-10 inline-flex items-center gap-3 lg:hidden"
            >
              <div className="rounded-xl bg-blue-600 p-3 text-white">
                <BusFront size={25} />
              </div>

              <h1 className="text-xl font-extrabold">
                Genda<span className="text-blue-600">Com</span>
              </h1>
            </Link>

            {/* HEADING */}
            <div className="mb-9">

              <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
                <Globe size={14} />
                GendaCom Account
              </span>

              <h2 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
                {text.welcome}
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
                {text.description}
              </p>

            </div>

            {/* ERROR MESSAGE */}
            {errorMessage && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
              >
                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0"
                />

                <p>{errorMessage}</p>
              </div>
            )}

            {/* LOGIN FORM */}
            <form
              onSubmit={handleSubmit}
              className="space-y-6"
            >

              {/* PHONE */}
              <div>

                <label
                  htmlFor="login-phone"
                  className="mb-2 block text-sm font-bold"
                >
                  {text.phone}
                </label>

                <div className="relative">

                  <Phone
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="login-phone"
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    required
                    maxLength={25}
                    value={phone}
                    disabled={isSubmitting}
                    onChange={(event) => {
                      setPhone(event.target.value)
                      setErrorMessage('')
                    }}
                    placeholder={text.phonePlaceholder}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-[#101E32] dark:focus:bg-[#101E32]"
                  />

                </div>

              </div>

              {/* PASSWORD */}
              <div>

                <div className="mb-2 flex items-center justify-between">

                  <label
                    htmlFor="login-password"
                    className="text-sm font-bold"
                  >
                    {text.password}
                  </label>

                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    {text.forgot}
                  </Link>

                </div>

                <div className="relative">

                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    required
                    maxLength={256}
                    value={password}
                    disabled={isSubmitting}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setErrorMessage('')
                    }}
                    placeholder={text.passwordPlaceholder}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-12 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-[#101E32] dark:focus:bg-[#101E32]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    disabled={isSubmitting}
                    aria-label={
                      showPassword
                        ? text.hidePassword
                        : text.showPassword
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-600"
                  >
                    {showPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />}
                  </button>

                </div>

              </div>

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >

                {isSubmitting ? (
                  <>
                    <LoaderCircle
                      size={20}
                      className="animate-spin"
                    />

                    {text.loggingIn}
                  </>
                ) : (
                  <>
                    {text.login}
                    <ArrowRight size={19} />
                  </>
                )}

              </button>

            </form>

            {/* REGISTER */}
            <div className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">

              {text.noAccount}

              {' '}

              <Link
                to="/iyandikishe"
                className="font-bold text-blue-600 transition hover:text-blue-700"
              >
                {text.register}
              </Link>

            </div>

            {/* FOOTER */}
            <div className="mt-10 border-t border-slate-200 pt-6 text-center dark:border-slate-800">

              <p className="text-xs text-slate-400">
                © {new Date().getFullYear()} GendaCom. {text.footer}
              </p>

            </div>

          </div>

        </div>

      </div>

    </main>
  )
}

export default LoginPage