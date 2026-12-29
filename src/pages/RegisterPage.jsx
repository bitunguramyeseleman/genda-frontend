import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { UserRound, Phone, LockKeyhole, Eye, EyeOff, Check, BusFront, ArrowRight } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import {
  CONFETTI, SPARKS, STYLES, inputClass, ValidMark, DodgeButton,
} from '../components/authShared'

function RegisterPage() {
  const { t: translate, language } = useLanguage()
  const t = (en, rw) => (language === 'EN' ? en : rw)
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState('idle')
  const [redirectTo, setRedirectTo] = useState('/')
  const [seconds, setSeconds] = useState(3)

  const isSubmitting = status === 'submitting'
  const nameValid = fullName.trim().length >= 2
  const phoneValid = /^[+0-9][0-9\s()+-]{6,24}$/.test(phone.trim())
  const passwordValid = password.length >= 8
  const ready = nameValid && phoneValid && passwordValid

  useEffect(() => {
    if (status !== 'success') return
    if (seconds === 0) {
      navigate(redirectTo)
      return
    }
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [status, seconds, redirectTo, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    if (status !== 'idle') return
    setStatus('submitting')

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: fullName.trim(), phone: phone.trim(), password }),
      })
      const result = await response.json().catch(() => ({}))

      if (!response.ok || !result.success) {
        throw new Error(result.message || t('Registration failed.', 'Kwiyandikisha ntibyashobotse.'))
      }

      toast.success(result.message || t('Your account was created.', 'Konti yawe yakozwe neza.'))
      setRedirectTo(result.redirectTo || '/')
      setStatus('success')
    } catch (error) {
      toast.error(error.message || t('Something went wrong. Try again.', 'Habaye ikibazo. Ongera ugerageze.'))
      setStatus('idle')
    }
  }

  const fields = [
    { id: 'fullName', Icon: UserRound, type: 'text', value: fullName, set: setFullName, valid: nameValid,
      placeholder: translate('register.fullNamePlaceholder'), autoComplete: 'name', minLength: 2, maxLength: 150 },
    { id: 'phone', Icon: Phone, type: 'tel', value: phone, set: setPhone, valid: phoneValid,
      placeholder: '+2507...', autoComplete: 'tel', maxLength: 25 },
    { id: 'password', Icon: LockKeyhole, type: showPassword ? 'text' : 'password', value: password, set: setPassword, valid: passwordValid,
      placeholder: translate('register.passwordPlaceholder'), autoComplete: 'new-password', minLength: 8, maxLength: 128 },
  ]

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
                <h2 className="gc-rise mt-7 text-3xl font-extrabold">{t('Account created!', 'Konti yakozwe!')}</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{fullName.trim()} · {phone.trim()}</p>
                <button type="button" autoFocus onClick={() => setSeconds(0)} className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 py-4 text-sm font-bold text-white hover:bg-blue-700">
                  {t('Continue', 'Komeza')} <ArrowRight size={19} />
                </button>
                <p className="mt-4 text-xs text-slate-400">{t(`Redirecting in ${seconds}s`, `Turakohereza mu masegonda ${seconds}`)}</p>
              </div>
            ) : (
              <>
                <div className="mb-9">
                  <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{translate('register.title')}</h2>
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{translate('register.description')}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  {fields.map(({ id, Icon, set, valid, ...props }) => (
                    <div key={id}>
                      <label htmlFor={`register-${id}`} className="mb-2 block text-sm font-bold">{translate(`register.${id}`)}</label>
                      <div className="relative">
                        <Icon size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          {...props}
                          id={`register-${id}`}
                          required
                          disabled={isSubmitting}
                          onChange={(e) => set(e.target.value)}
                          className={`${inputClass} ${id === 'password' ? 'pr-20' : 'pr-12'}`}
                        />
                        <ValidMark show={valid} className={id === 'password' ? 'right-12' : 'right-4'} />
                        {id === 'password' && (
                          <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? t('Hide password', 'Hisha ijambo ry’ibanga') : t('Show password', 'Erekana ijambo ry’ibanga')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600">
                            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                          </button>
                        )}
                      </div>
                      {id === 'password' && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{translate('register.passwordHelp')}</p>}
                    </div>
                  ))}

                  <DodgeButton
                    ready={ready}
                    busy={isSubmitting}
                    t={t}
                    label={translate('register.submit')}
                    busyLabel={t('Creating account...', 'Birimo gukora konti...')}
                    hint={t('Fill all three fields to calm the button down.', 'Uzuza imyanya itatu kugira ngo buto ituze.')}
                  />
                </form>

                <p className="mt-7 text-center text-sm text-slate-500 dark:text-slate-400">
                  {translate('register.haveAccount')}
                  <Link to="/injira" className="ml-1 font-bold text-blue-600 hover:text-blue-700">{translate('register.loginLink')}</Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}

export default RegisterPage