import { useLanguage } from '../context/LanguageContext'

function PageLoader({ fullScreen = false }) {
  const { language } = useLanguage()
  const isEnglish = language === 'EN'

  const title = isEnglish
    ? 'Preparing your journey'
    : 'Turimo gutegura urugendo rwawe'

  const description = isEnglish
    ? 'Please wait while this page loads.'
    : 'Tegereza gato, iyi paji iri gufunguka.'

  return (
    <section
      className={`grid w-full place-items-center px-6 py-16 ${
        fullScreen ? 'min-h-screen' : 'min-h-[44vh]'
      } bg-slate-50 text-slate-900 dark:bg-[#0B1220] dark:text-white`}
      role="status"
      aria-live="polite"
      aria-label={title}
    >
      <div className="flex max-w-sm flex-col items-center text-center">
        <div className="relative mb-6 grid h-16 w-16 place-items-center rounded-[1.35rem] bg-blue-600 shadow-lg shadow-blue-600/20">
          <span className="font-display text-2xl font-extrabold tracking-tight text-white">
            GC
          </span>
          <span className="absolute -inset-1 rounded-[1.55rem] border border-blue-400/40 motion-safe:animate-ping" />
        </div>

        <p className="font-display text-lg font-extrabold tracking-tight">
          GendaCom
        </p>

        <div
          className="my-5 h-9 w-9 rounded-full border-[3px] border-blue-100 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-400 motion-safe:animate-spin"
          aria-hidden="true"
        />

        <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
    </section>
  )
}

export default PageLoader
