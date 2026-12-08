import { Building2, Search } from 'lucide-react'

function AgenciesPage() {
  return (
    <div className="mx-auto min-h-[65vh] max-w-7xl px-4 py-16 sm:px-6 lg:px-8">

      <div className="max-w-2xl">
        <p className="font-semibold text-blue-600">
          Ibigo bikorana na GendaCom
        </p>

        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white md:text-4xl">
          Ibigo by’imodoka
        </h1>

        <p className="mt-4 leading-7 text-slate-500 dark:text-slate-400">
          Reba ibigo by’imodoka byemewe, umenye amakuru yabyo
          n’ingendo bitanga.
        </p>
      </div>

      <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <Building2 size={30} />
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Ibigo bizagaragara hano
        </h2>

        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">
          Ubu turacyategura uburyo bwo kwerekana ibigo by’imodoka
          byemejwe na GendaCom.
        </p>

        <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600/10 px-4 py-3 text-sm font-medium text-blue-700 dark:text-blue-400">
          <Search size={17} />
          Hazajya hagaragara ibigo byemejwe gusa.
        </div>

      </div>

    </div>
  )
}

export default AgenciesPage