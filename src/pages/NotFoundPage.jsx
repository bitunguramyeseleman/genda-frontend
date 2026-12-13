import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

function NotFoundPage() {
  const { t } = useLanguage()

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">

      <h1 className="text-8xl font-black text-blue-600">
        404
      </h1>

      <h2 className="mt-5 text-2xl font-bold">
        {t('notFound.title')}
      </h2>

      <p className="mt-3 max-w-md text-slate-500 dark:text-slate-400">
        {t('notFound.description')}
      </p>

      <Link
        to="/"
        className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
      >
        <ArrowLeft size={18} />
        {t('notFound.back')}
      </Link>

    </div>
  )
}

export default NotFoundPage