import { ArrowLeftRight, CalendarDays, Clock3, Search } from 'lucide-react'
import StationAutocomplete from './StationAutocomplete'
import { useLanguage } from '../context/LanguageContext'

// Change this to your own photo, e.g. '/images/hero.jpg' (file in public/images)
const PHOTO =
  'https://images.squarespace-cdn.com/content/v1/65a17d6335ed8079ddfc87f9/e860e70d-b4a3-4df6-85e3-e7c1b1c9b8b1/basigo-rwanda-hero..jpg?format=2500w'

function SearchTrip({
  originStation, setOriginStation,
  destinationStation, setDestinationStation,
  travelDate, setTravelDate, travelTime, setTravelTime, minDate,
  onSubmit, searchError, stationsQuery,
}) {
  const { t, language } = useLanguage()
  const say = (en, rw) => (language === 'EN' ? en : rw)

  function swapStations() {
    setOriginStation(destinationStation)
    setDestinationStation(originStation)
  }

  return (
    <section id="shaka-urugendo" className="relative scroll-mt-24 pb-14">
      {/* BANNER PHOTO, fading into the page */}
      <div className="relative h-52 sm:h-72 lg:h-80">
        <img src={PHOTO} alt="" fetchPriority="high" className="h-full w-full object-cover" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-slate-50 to-transparent dark:from-[#0B1220]" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl px-4">
        <h1 className="mb-6 text-center font-display text-4xl font-medium sm:text-5xl">
          {say('Trips', 'Ingendo')}
        </h1>

        <form onSubmit={onSubmit} className="relative rounded-xl border border-slate-200 bg-white px-4 pb-12 pt-5 shadow-lg dark:border-slate-800 dark:bg-[#111827]">
          <div className="grid items-end gap-3 md:grid-cols-[1fr_auto_1fr] lg:grid-cols-[1fr_auto_1fr]">
            <StationAutocomplete
              id="trip-origin"
              label={say('From', 'Uvuye')}
              placeholder={t('station.originPlaceholder')}
              selectedStation={originStation}
              onSelect={setOriginStation}
            />

            <button
              type="button"
              onClick={swapStations}
              aria-label={say('Swap From and To', 'Hindura aho uvuye n’aho ujya')}
              className="mb-1.5 flex h-10 w-10 items-center justify-center justify-self-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-[#111827]"
            >
              <ArrowLeftRight size={18} />
            </button>

            <StationAutocomplete
              id="trip-destination"
              label={say('To', 'Ujya')}
              placeholder={t('station.destinationPlaceholder')}
              selectedStation={destinationStation}
              onSelect={setDestinationStation}
            />

            <div className="grid grid-cols-2 gap-3 md:col-span-3 lg:col-span-3">
              {[
                {
                  id: 'trip-date', type: 'date', Icon: CalendarDays,
                  label: say('Departure date', 'Itariki yo kugenda'),
                  value: travelDate, min: minDate, change: setTravelDate,
                },
                {
                  id: 'trip-time', type: 'time', Icon: Clock3,
                  label: say('Departure time', 'Isaha yo kugenda'),
                  value: travelTime, change: setTravelTime,
                },
              ].map((field) => (
                <div key={field.id}>
                  <label htmlFor={field.id} className="mb-2 block text-sm font-semibold">
                    {field.label}
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 dark:border-slate-700">
                    <field.Icon size={19} className="shrink-0 text-slate-500" />
                    <input
                      id={field.id}
                      type={field.type}
                      min={field.min}
                      value={field.value}
                      onChange={(e) => field.change(e.target.value)}
                      className="w-full min-w-0 bg-transparent py-4 text-sm outline-none dark:[color-scheme:dark]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SEARCH BUTTON sits on the bottom edge of the card */}
          <button
            type="submit"
            className="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-blue-600 px-7 py-3 font-semibold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/40"
          >
            <Search size={19} />
            {t('home.search.submit')}
          </button>
        </form>

        <div className="mt-10">
          {searchError && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-center text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
              {t(searchError)}
            </p>
          )}
          {stationsQuery.isError && (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-center text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
              {t('home.search.stationError')}
            </p>
          )}
          {stationsQuery.isLoading && (
            <p className="text-center text-sm text-slate-500">{t('home.search.loadingStations')}</p>
          )}
        </div>
      </div>
    </section>
  )
}

export default SearchTrip