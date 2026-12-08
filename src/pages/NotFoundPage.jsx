import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'

function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">

      <h1 className="text-8xl font-black text-blue-600">
        404
      </h1>

      <h2 className="mt-5 text-2xl font-bold">
        Uru rupapuro ntirwabonetse
      </h2>

      <p className="mt-3 max-w-md text-slate-500 dark:text-slate-400">
        Ibyo washakaga ntabwo biboneka kuri iyi aderesi.
      </p>

      <Link
        to="/"
        className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
      >
        <ArrowLeft size={18} />
        Subira ahabanza
      </Link>

    </div>
  )
}

export default NotFoundPage