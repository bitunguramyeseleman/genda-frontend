import { Building2, Search } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

function AgenciesPage() {
  const { t } = useLanguage()

  return (
    <div className="mx-auto min-h-[65vh] max-w-7xl px-4 py-16 sm:px-6 lg:px-8">

      <div className="max-w-2xl">
        <p className="font-semibold text-blue-600">
          {t('agencies.eyebrow')}
        </p>

        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white md:text-4xl">
          {t('agencies.title')}
        </h1>

        <p className="mt-4 leading-7 text-slate-500 dark:text-slate-400">
          {t('agencies.description')}
        </p>
      </div>

      <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <Building2 size={30} />
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {t('agencies.emptyTitle')}
        </h2>

        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">
          {t('agencies.emptyDescription')}
        </p>

        <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600/10 px-4 py-3 text-sm font-medium text-blue-700 dark:text-blue-400">
          <Search size={17} />
          {t('agencies.verifiedOnly')}
        </div>

      </div>

    </div>
  )
}

export default AgenciesPage