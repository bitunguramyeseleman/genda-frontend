
import { useState } from 'react'

import { Link, useNavigate } from 'react-router'

import { useQuery } from '@tanstack/react-query'

import {
  motion,
  useReducedMotion,
} from 'motion/react'

import {
  ArrowRight,
  BusFront,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  Ticket,
} from 'lucide-react'

import api from '../lib/api'

import AdaptiveMap from '../components/maps/AdaptiveMap'

import StationAutocomplete from '../components/StationAutocomplete'

import {
  useLocation as useGeoLocation,
} from '../context/LocationContext'

import {
  findNearestStations,
} from '../utils/geo'
import { useLanguage } from '../context/LanguageContext'

// Amafoto yo kugerageza design
const travelPhotos = [
  {
    id: 'bus-kigali',
    titleKey: 'home.photo.busTitle',
    subtitleKey: 'home.photo.busSubtitle',
    image:
      'https://images.squarespace-cdn.com/content/v1/65a17d6335ed8079ddfc87f9/e860e70d-b4a3-4df6-85e3-e7c1b1c9b8b1/basigo-rwanda-hero..jpg?format=2500w',
    altKey: 'home.photo.busAlt',
  },
  {
    id: 'ritco',
    titleKey: 'home.photo.terminalTitle',
    subtitleKey: 'home.photo.terminalSubtitle',
    image:
      'https://wideangledreams.com/wp-content/uploads/2021/12/Ritco-Bus-to-Gisenyi-750x500.jpg',
    altKey: 'home.photo.terminalAlt',
  },
  {
    id: 'lake-kivu',
    titleKey: 'home.photo.kivuTitle',
    subtitleKey: 'home.photo.westSubtitle',
    image:
      'https://images.squarespace-cdn.com/content/v1/5db38116924a603ce084046c/1586537075694-T5ELIVRNCXLRJYZWCPHK/20200314-843A0157.jpg?format=1500w',
    altKey: 'home.photo.kivuAlt',
  },
  {
    id: 'rwanda-hills',
    titleKey: 'home.photo.hillsTitle',
    subtitleKey: 'home.photo.journeySubtitle',
    image:
      'https://assets.hotelplan.com/myassets/webimages/110/1102459.jpg',
    altKey: 'home.photo.hillsAlt',
  },
  {
    id: 'kivu-road',
    titleKey: 'home.photo.roadTitle',
    subtitleKey: 'home.photo.roadSubtitle',
    image:
      'https://static.wixstatic.com/media/d62009_2e2d26c0d00e471a99403026064ac997~mv2.jpg/v1/fill/w_980%2Ch_654%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_avif%2Cquality_auto/umuhanda_wa_kivu_belt_wakemuye_ibibazo_by_ingendo_kuva_i_rubavu_kugera_i_rusizi.jpg',
    altKey: 'home.photo.roadAlt',
  },
]

// Ifoto igenda hejuru no hasi
function FloatingPhoto({
  image,
  title,
  subtitle,
  className,
  duration = 7,
  delay = 0,
}) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={
        shouldReduceMotion
          ? false
          : { opacity: 0, scale: 0.94 }
      }
      animate={
        shouldReduceMotion
          ? { opacity: 1, scale: 1 }
          : {
              opacity: 1,
              scale: 1,
              y: [0, -13, 0],
            }
      }
      transition={{
        duration: shouldReduceMotion ? 0 : duration,
        delay: shouldReduceMotion ? 0 : delay,
        repeat: shouldReduceMotion ? 0 : Infinity,
        ease: 'easeInOut',
      }}
      whileHover={
        shouldReduceMotion
          ? undefined
          : { scale: 1.035 }
      }
      className={`absolute overflow-hidden rounded-3xl border border-white/20 bg-slate-900 shadow-2xl ${className}`}
    >

      <img
        src={image}
        alt={title}
        loading="eager"
        decoding="async"
        className="h-full w-full object-cover"
      />

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#061323]/95 via-[#061323]/45 to-transparent p-4 pt-12">

        <p className="font-display text-sm font-bold text-white">
          {title}
        </p>

        <p className="mt-1 text-xs text-slate-300">
          {subtitle}
        </p>

      </div>

    </motion.div>
  )
}

// Umurongo w'amafoto agenda
function MovingPhotos() {
  const { t } = useLanguage()

  return (
    <section className="py-10">

      <div className="mx-auto mb-6 max-w-7xl px-4 sm:px-6 lg:px-8">

        <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
          {t('home.photoSectionEyebrow')}
        </p>

        <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
          {t('home.photoSectionTitle')}
        </h2>

      </div>

      <div
        className="genda-photo-marquee"
        aria-label={t('home.photoSectionAria')}
      >

        <div className="genda-photo-track">

          {[0, 1].map((group) => (
            <div
              key={group}
              className="genda-photo-group"
              aria-hidden={group === 1}
            >

              {travelPhotos.map((photo) => (
                <article
                  key={`${group}-${photo.id}`}
                  className="group relative h-40 w-64 shrink-0 overflow-hidden rounded-2xl sm:h-48 sm:w-80"
                >

                  <img
                    src={photo.image}
                    alt={group === 1 ? '' : t(photo.altKey)}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                  <div className="absolute bottom-0 left-0 p-4">

                    <p className="font-display font-bold text-white">
                      {t(photo.titleKey)}
                    </p>

                    <p className="mt-1 text-xs text-slate-300">
                      {t(photo.subtitleKey)}
                    </p>

                  </div>

                </article>
              ))}

            </div>
          ))}

        </div>

      </div>

      <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
        {t('home.photoSectionDescription')}
      </p>

    </section>
  )
}

function HomePage() {
  const navigate = useNavigate()
  const { t } = useLanguage()

  const shouldReduceMotion = useReducedMotion()

  const {
    userLocation,
    isLocating,
    locationError,
    requestLocation,
    clearLocation,
  } = useGeoLocation()

  const [originStation, setOriginStation] = useState(null)

  const [destinationStation, setDestinationStation] = useState(null)

  const [travelDate, setTravelDate] = useState('')

  const [searchError, setSearchError] = useState('')

  // Gusoma stations zose muri database
  const stationsQuery = useQuery({
    queryKey: ['stations', 'all'],

    queryFn: async () => {
      const response = await api.get('/stations')

      return response.data.data || []
    },

    staleTime: 60 * 1000,
    retry: 1,
  })

  const stations = stationsQuery.data || []

  // Gare ziri hafi y'umugenzi
  const nearestStations = userLocation
    ? findNearestStations(userLocation, stations, 5)
    : []

  // Itariki y'uyu munsi mu gihe cy'umuntu
  const today = new Date()

  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  // Gushaka urugendo ukoresheje IDs za stations
  function handleSearch(event) {
    event.preventDefault()

    setSearchError('')

    if (!originStation || !destinationStation) {
      setSearchError(
        'home.search.chooseStations'
      )
      return
    }

    if (originStation.id === destinationStation.id) {
      setSearchError(
        'home.search.sameStation'
      )
      return
    }

    const params = new URLSearchParams()

    params.set('originStationId', originStation.id)
    params.set('destinationStationId', destinationStation.id)

    params.set('originName', originStation.name)
    params.set('destinationName', destinationStation.name)

    if (travelDate) {
      params.set('itariki', travelDate)
    }

    navigate(`/ingendo?${params.toString()}`)
  }

  return (
    <div className="overflow-hidden">

      {/* HERO SECTION */}

      <section className="relative isolate overflow-hidden bg-[#071729] text-white">

        <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-blue-600/20 blur-[100px]" />

        <div className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-[110px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24 lg:px-8">

          {/* HERO TEXT */}

          <motion.div
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, x: -30 }
            }
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.7,
              ease: 'easeOut',
            }}
          >

            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-sm font-semibold text-blue-300">

              <BusFront size={17} />

              {t('home.hero.badge')}

            </div>

            <h1 className="mt-7 max-w-2xl font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">

              {t('home.hero.title')}

              <span className="block bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                {t('home.hero.highlight')}
              </span>

            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              {t('home.hero.description')}
            </p>

            <div className="mt-9 flex flex-wrap gap-4">

              <a
                href="#shaka-urugendo"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-300 hover:-translate-y-1 hover:bg-blue-700"
              >
                {t('home.hero.search')}
                <ArrowRight size={18} />
              </a>

              <Link
                to="/ibigo"
                className="rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 font-semibold text-white backdrop-blur transition-all duration-300 hover:border-blue-400 hover:bg-white/10"
              >
                {t('home.hero.agencies')}
              </Link>

            </div>

            <div className="mt-10 flex flex-wrap gap-6 text-sm text-slate-300">

              <div className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-blue-400" />
                {t('home.hero.verified')}
              </div>

              <div className="flex items-center gap-2">
                <ShieldCheck size={17} className="text-blue-400" />
                {t('home.hero.trust')}
              </div>

            </div>

          </motion.div>

          {/* FLOATING HERO PHOTOS */}

          <div className="relative mx-auto mt-4 h-[370px] w-full max-w-[520px] sm:h-[440px] md:mt-0">

            <FloatingPhoto
              image={travelPhotos[0].image}
              title={t('home.photo.busTitle')}
              subtitle="GendaCom"
              duration={7}
              delay={0.1}
              className="left-[7%] top-[12%] z-10 h-[270px] w-[75%] sm:h-[330px] sm:w-[70%]"
            />

            <FloatingPhoto
              image={travelPhotos[2].image}
              title={t('home.photo.kivuTitle')}
              subtitle={t('home.photo.westSubtitle')}
              duration={8}
              delay={0.8}
              className="right-0 top-0 z-20 h-[145px] w-[47%] sm:h-[175px]"
            />

            <FloatingPhoto
              image={travelPhotos[4].image}
              title={t('home.photo.roadTitle')}
              subtitle={t('home.photo.journeySubtitle')}
              duration={9}
              delay={0.5}
              className="bottom-0 right-[3%] z-30 h-[145px] w-[53%] sm:h-[175px] sm:w-[49%]"
            />

            <motion.div
              animate={
                shouldReduceMotion
                  ? {}
                  : {
                      rotate: [0, 8, 0],
                      y: [0, -8, 0],
                    }
              }
              transition={{
                duration: 5,
                repeat: shouldReduceMotion ? 0 : Infinity,
                ease: 'easeInOut',
              }}
              className="absolute bottom-[35%] left-0 z-40 rounded-2xl border border-white/20 bg-blue-600 p-4 text-white shadow-xl"
            >
              <BusFront size={25} />
            </motion.div>

          </div>

        </div>

      </section>

      {/* MOVING PHOTOS */}

      <MovingPhotos />

      {/* SEARCH SECTION */}

      <section
        id="shaka-urugendo"
        className="relative z-10 mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8"
      >

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-[#111827] dark:shadow-black/20 md:p-9">

          <div className="mb-8">

            <p className="text-sm font-bold text-blue-600">
              {t('home.search.eyebrow')}
            </p>

            <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
              {t('home.search.title')}
            </h2>

            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              {t('home.search.description')}
            </p>

          </div>

          <form
            onSubmit={handleSearch}
            className="grid gap-5 md:grid-cols-2 lg:grid-cols-4"
          >

            <StationAutocomplete
              id="trip-origin"
              label={t('station.origin')}
              placeholder={t('station.originPlaceholder')}
              selectedStation={originStation}
              onSelect={setOriginStation}
            />

            <StationAutocomplete
              id="trip-destination"
              label={t('station.destination')}
              placeholder={t('station.destinationPlaceholder')}
              selectedStation={destinationStation}
              onSelect={setDestinationStation}
            />

            <div>

              <label
                htmlFor="trip-date"
                className="mb-2 block text-sm font-semibold"
              >
                {t('home.search.date')}
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 dark:border-slate-700">

                <CalendarDays
                  size={19}
                  className="shrink-0 text-blue-600"
                />

                <input
                  id="trip-date"
                  type="date"
                  min={minDate}
                  value={travelDate}
                  onChange={(event) =>
                    setTravelDate(event.target.value)
                  }
                  className="w-full bg-transparent py-4 text-sm outline-none"
                />

              </div>

            </div>

            <div className="flex items-end">

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-300 hover:-translate-y-1 hover:bg-blue-700"
              >
                <Search size={19} />
                {t('home.search.submit')}
              </button>

            </div>

          </form>

          {searchError && (
            <p
              role="alert"
              className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400"
            >
              {t(searchError)}
            </p>
          )}

          {stationsQuery.isError && (
            <p
              role="alert"
              className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400"
            >
              {t('home.search.stationError')}
            </p>
          )}

          {stationsQuery.isLoading && (
            <p className="mt-4 text-sm text-slate-500">
              {t('home.search.loadingStations')}
            </p>
          )}

        </div>

      </section>

      {/* LOCATION AND MAP */}

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

        <div className="grid items-center gap-10 lg:grid-cols-2">

          <div>

            <p className="text-sm font-bold text-blue-600">
              {t('home.location.eyebrow')}
            </p>

            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
              {t('home.location.title')}
            </h2>

            <p className="mt-5 max-w-lg leading-8 text-slate-500 dark:text-slate-400">
              {t('home.location.description')}
            </p>

            <button
              type="button"
              onClick={requestLocation}
              disabled={isLocating}
              className="mt-7 inline-flex items-center justify-center gap-3 rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-300 hover:-translate-y-1 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >

              <LocateFixed size={19} />

              {isLocating
                ? t('home.location.locating')
                : userLocation
                  ? t('home.location.refresh')
                  : t('home.location.show')}

            </button>

            {userLocation && (
              <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-500/10">

                <div className="flex items-center gap-2 font-semibold text-blue-700 dark:text-blue-400">
                  <CheckCircle2 size={18} />
                  {t('home.location.known')}
                </div>

                <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                  Latitude: {userLocation.latitude.toFixed(5)}
                </p>

                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Longitude: {userLocation.longitude.toFixed(5)}
                </p>

                <button
                  type="button"
                  onClick={clearLocation}
                  className="mt-3 text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                >
                  {t('home.location.clear')}
                </button>

              </div>
            )}

            {locationError && (
              <p
                role="alert"
                className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400"
              >
                {t(locationError)}
              </p>
            )}

            {userLocation && (
              <div className="mt-8">

                <h3 className="font-display text-lg font-bold">
                  {t('home.location.nearbyStations')}
                </h3>

                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {t('home.location.selectOrigin')}
                </p>

                {nearestStations.map((station) => (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => {
                      setOriginStation(station)

                      document
                        .getElementById('shaka-urugendo')
                        ?.scrollIntoView({
                          behavior: shouldReduceMotion
                            ? 'auto'
                            : 'smooth',
                          block: 'center',
                        })
                    }}
                    className="mt-3 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-500 hover:bg-blue-50 dark:border-slate-700 dark:bg-[#111827] dark:hover:bg-blue-500/10"
                  >

                    <div>
                      <p className="font-semibold">
                        {station.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {station.city}
                      </p>
                    </div>

                    <span className="text-xs font-semibold text-blue-600">
                      {station.distance.toFixed(1)} km
                    </span>

                  </button>
                ))}

                {!stationsQuery.isLoading &&
                  nearestStations.length === 0 && (
                    <p className="mt-4 text-sm text-slate-500">
                      {t('home.location.noStations')}
                    </p>
                  )}

              </div>
            )}

          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-[#111827]">

            <div className="mb-4 flex items-center justify-between px-2 pt-2">

              <div>
                <h3 className="font-display text-lg font-bold">
                  {t('home.location.mapTitle')}
                </h3>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t('home.location.mapDescription')}
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <MapPin size={21} />
              </div>

            </div>

            <AdaptiveMap
              userLocation={userLocation}
              stations={stations}
            />

          </div>

        </div>

      </section>

      {/* FEATURES */}

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">

        <div className="mx-auto mb-12 max-w-2xl text-center">

          <p className="text-sm font-bold text-blue-600">
            {t('home.features.eyebrow')}
          </p>

          <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
            {t('home.features.title')}
          </h2>

          <p className="mt-4 leading-7 text-slate-500 dark:text-slate-400">
            {t('home.features.description')}
          </p>

        </div>

        <div className="grid gap-6 md:grid-cols-3">

          {[
            {
              icon: Search,
              titleKey: 'home.feature.searchTitle',
              description:
                'home.feature.searchDescription',
            },
            {
              icon: ShieldCheck,
              titleKey: 'home.feature.agencyTitle',
              description:
                'home.feature.agencyDescription',
            },
            {
              icon: Ticket,
              titleKey: 'home.feature.ticketTitle',
              description:
                'home.feature.ticketDescription',
            },
          ].map((feature, index) => {
            const Icon = feature.icon

            return (
              <motion.article
                key={t(feature.titleKey)}
                initial={
                  shouldReduceMotion
                    ? false
                    : { opacity: 0, y: 25 }
                }
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{
                  once: true,
                  amount: 0.2,
                }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.5,
                  delay: shouldReduceMotion ? 0 : index * 0.1,
                }}
                whileHover={
                  shouldReduceMotion
                    ? undefined
                    : { y: -7 }
                }
                className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition-colors dark:border-slate-800 dark:bg-[#111827]"
              >

                <div className="inline-flex rounded-2xl bg-blue-50 p-4 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  <Icon size={27} />
                </div>

                <h3 className="mt-6 font-display text-xl font-bold">
                  {t(feature.titleKey)}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">
                  {t(feature.description)}
                </p>

              </motion.article>
            )
          })}

        </div>

      </section>

      {/* FINAL CTA */}

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">

        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 px-7 py-12 text-center text-white sm:px-12 sm:py-16">

          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border-[35px] border-white/10" />

          <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full border-[35px] border-white/10" />

          <div className="relative">

            <Clock3 className="mx-auto mb-5" size={32} />

            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
              {t('home.cta.title')}
            </h2>

            <p className="mx-auto mt-4 max-w-xl leading-7 text-blue-100">
              {t('home.cta.description')}
            </p>

            <a
              href="#shaka-urugendo"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 font-bold text-blue-700 transition-all duration-300 hover:-translate-y-1 hover:bg-blue-50"
            >
              {t('home.cta.button')}
              <ArrowRight size={18} />
            </a>

          </div>

        </div>

      </section>

    </div>
  )
}

export default HomePage
