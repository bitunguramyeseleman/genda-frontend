import { useSearchParams } from 'react-router'
import { BusFront, MapPin, CalendarDays } from 'lucide-react'

function TripsPage() {
  const [searchParams] = useSearchParams()

  const origin = searchParams.get('ava') || ''
  const destination = searchParams.get('jya') || ''
  const date = searchParams.get('itariki') || ''

  return (
    <div className="mx-auto min-h-[65vh] max-w-7xl px-4 py-16 sm:px-6 lg:px-8">

      <p className="font-semibold text-blue-600">
        Shaka urugendo
      </p>

      <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
        Ingendo zihari
      </h1>

      <p className="mt-3 text-slate-500 dark:text-slate-400">
        Hano ni ho uzajya ubona ingendo zitangwa n’ibigo byemejwe.
      </p>

      {(origin || destination || date) && (
        <div className="mt-8 flex flex-wrap gap-3">

          {origin && (
            <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
              <MapPin size={17} />
              Aho uva: {origin}
            </div>
          )}

          {destination && (
            <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
              <MapPin size={17} />
              Aho ujya: {destination}
            </div>
          )}

          {date && (
            <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
              <CalendarDays size={17} />
              Itariki: {date}
            </div>
          )}

        </div>
      )}

      <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <BusFront size={30} />
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Ingendo zizagaragara hano
        </h2>

        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">
          Turacyategura guhuza uru rupapuro na seriveri ya GendaCom
          kugira ngo tubone ingendo, amasaha n’ibiciro byazo.
        </p>

      </div>

    </div>
  )
}

export default TripsPage