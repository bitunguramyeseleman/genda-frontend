import { useState } from 'react'
import { useNavigate } from 'react-router'

import {
  Search,
  MapPin,
  CalendarDays,
  BusFront,
  ShieldCheck,
  Ticket,
  Clock3,
  ArrowRight,
} from 'lucide-react'

function HomePage() {
  const navigate = useNavigate()

  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [travelDate, setTravelDate] = useState('')

  function handleSearch(event) {
    event.preventDefault()

    const params = new URLSearchParams()

    if (origin.trim()) params.set('ava', origin.trim())
    if (destination.trim()) params.set('jya', destination.trim())
    if (travelDate) params.set('itariki', travelDate)

    navigate(`/ingendo?${params.toString()}`)
  }

  return (
    <div>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0B1220]">

        <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />

        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 md:grid-cols-2 md:py-28 lg:px-8">

          <div>

            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-300">
              <BusFront size={16} />
              Urugendo rwawe rutangirira hano
            </span>

            <h1 className="mt-7 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Tembera u Rwanda
              <span className="text-blue-500"> bitakugoye.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              Shaka ibigo by’imodoka, gereranya ingendo,
              hitamo aho uva n’aho ujya, ubone urugendo
              rukubereye.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">

              <a
                href="#shaka-urugendo"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white transition hover:bg-blue-700"
              >
                Shaka urugendo
                <ArrowRight size={18} />
              </a>

              <button
                type="button"
                onClick={() => navigate('/ibigo')}
                className="rounded-xl border border-slate-600 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10"
              >
                Reba ibigo
              </button>

            </div>

          </div>

          {/* Illustration Card */}
          <div className="hidden md:block">

            <div className="relative mx-auto max-w-md rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">

              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm text-slate-400">
                    Urugendo rwawe
                  </p>

                  <h2 className="mt-1 text-2xl font-bold text-white">
                    Rukubereye
                  </h2>
                </div>

                <div className="rounded-2xl bg-blue-600 p-3 text-white">
                  <BusFront size={30} />
                </div>

              </div>

              <div className="mt-8 space-y-6">

                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-blue-500/15 p-3 text-blue-400">
                    <MapPin size={22} />
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Aho uva</p>
                    <p className="font-semibold text-white">Kigali</p>
                  </div>
                </div>

                <div className="ml-5 h-8 border-l-2 border-dashed border-blue-500/50" />

                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-blue-500/15 p-3 text-blue-400">
                    <MapPin size={22} />
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Aho ujya</p>
                    <p className="font-semibold text-white">Huye</p>
                  </div>
                </div>

              </div>

              <div className="mt-8 rounded-2xl bg-blue-600 p-4 text-center text-sm font-semibold text-white">
                Urugendo rwiza rutangirira kuri GendaCom
              </div>

            </div>

          </div>

        </div>

      </section>

      {/* Search */}
      <section
        id="shaka-urugendo"
        className="relative mx-auto -mt-1 max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
      >

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-[#111827] dark:shadow-black/20 md:p-8">

          <div className="mb-7">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Shaka urugendo rwawe
            </h2>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Hitamo aho uva, aho ujya n’itariki wifuza kugenderaho.
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
          >

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Aho uva
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 dark:border-slate-700">
                <MapPin size={19} className="shrink-0 text-blue-600" />

                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="Urugero: Kigali"
                  className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Aho ujya
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 dark:border-slate-700">
                <MapPin size={19} className="shrink-0 text-blue-600" />

                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Urugero: Huye"
                  className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Itariki y’urugendo
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 dark:border-slate-700">
                <CalendarDays size={19} className="shrink-0 text-blue-600" />

                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full bg-transparent py-3.5 text-sm outline-none"
                />
              </div>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white transition hover:bg-blue-700"
              >
                <Search size={19} />
                Shaka ingendo
              </button>
            </div>

          </form>

        </div>

      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">

        <div className="mb-10 text-center">

          <p className="font-semibold text-blue-600">
            Impamvu wahitamo GendaCom
          </p>

          <h2 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            Gutegura urugendo biroroshye
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-slate-500 dark:text-slate-400">
            Ibintu ukeneye kugira ngo utegure urugendo rwawe
            mu buryo bworoshye kandi bwizewe.
          </p>

        </div>

        <div className="grid gap-6 md:grid-cols-3">

          {[
            {
              icon: Search,
              title: 'Shakisha byoroshye',
              description: 'Shaka ingendo n’ibigo bikora inzira ushaka.',
            },
            {
              icon: ShieldCheck,
              title: 'Umutekano',
              description: 'Amakuru y’ubwishyu n’amakuru ya konti byawe arindwa.',
            },
            {
              icon: Ticket,
              title: 'Itike yawe',
              description: 'Ushobora kubona amakuru y’itike yawe nyuma yo kwemeza ubwishyu.',
            },
          ].map((feature) => {
            const Icon = feature.icon

            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-500/5 dark:border-slate-800 dark:bg-[#111827]"
              >

                <div className="mb-5 inline-flex rounded-2xl bg-blue-50 p-4 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  <Icon size={27} />
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {feature.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">
                  {feature.description}
                </p>

              </div>
            )
          })}

        </div>

      </section>

    </div>
  )
}

export default HomePage