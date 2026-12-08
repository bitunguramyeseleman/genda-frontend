import { Link } from 'react-router'

import {
  BusFront,
  MapPin,
  LocateFixed,
  Phone,
  Mail,
  Navigation,
} from 'lucide-react'

import { toast } from 'sonner'

import AdaptiveMap from './maps/AdaptiveMap'
import { useLocation } from '../context/LocationContext'

function Footer() {
  const {
    userLocation,
    isLocating,
    locationError,
    requestLocation,
    clearLocation,
  } = useLocation()

  function handleLocation() {
    requestLocation()
  }

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1220]">

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">

        <div className="grid gap-12 lg:grid-cols-2">

          {/* Brand and links */}
          <div className="space-y-10">

            <div>
              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-blue-600 p-2.5 text-white">
                  <BusFront size={25} />
                </div>

                <h2 className="text-2xl font-extrabold">
                  Genda<span className="text-blue-600">Com</span>
                </h2>

              </div>

              <p className="mt-5 max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">
                GendaCom igufasha gushaka ibigo by'imodoka,
                kugereranya ingendo no kubona amatike
                mu buryo bworoshye.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8">

              <div>
                <h3 className="mb-5 font-bold">
                  Ahantu wahera
                </h3>

                <div className="flex flex-col gap-4 text-sm text-slate-500 dark:text-slate-400">
                  <Link to="/">Ahabanza</Link>
                  <Link to="/ibigo">Ibigo by'imodoka</Link>
                  <Link to="/ingendo">Ingendo</Link>
                  <Link to="/injira">Injira</Link>
                </div>
              </div>

              <div>
                <h3 className="mb-5 font-bold">
                  Serivisi zacu
                </h3>

                <div className="flex flex-col gap-4 text-sm text-slate-500 dark:text-slate-400">
                  <span>Gushaka ingendo</span>
                  <span>Kugura amatike</span>
                  <span>Gucunga amatike</span>
                  <span>Ubufasha ku bagenzi</span>
                </div>
              </div>

            </div>

            <div className="space-y-4">

              <h3 className="font-bold">
                Twandikire
              </h3>

              <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                <Phone size={18} className="text-blue-600" />
                Nimero y'ubufasha izashyirwamo
              </div>

              <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                <Mail size={18} className="text-blue-600" />
                Imeyili y'ubufasha izashyirwamo
              </div>

            </div>

          </div>

          {/* Map */}
          <div>

            <div className="mb-5 flex items-center justify-between gap-3">

              <div>
                <h3 className="text-xl font-bold">
                  Aho uherereye
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Reba aho uri kuri map.
                </p>
              </div>

              <MapPin className="text-blue-600" size={25} />

            </div>

            <AdaptiveMap userLocation={userLocation} />

            <div className="mt-4 space-y-3">

              {userLocation ? (
                <div className="rounded-xl bg-blue-50 p-4 text-sm dark:bg-blue-500/10">

                  <div className="flex items-center gap-2 font-semibold text-blue-700 dark:text-blue-400">
                    <Navigation size={17} />
                    Aho uherereye hamenyekanye
                  </div>

                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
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
                    Siba aho ndi kuri map
                  </button>

                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleLocation}
                  disabled={isLocating}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  <LocateFixed size={18} />

                  {isLocating
                    ? 'Turimo kumenya aho uri...'
                    : 'Garagaza aho ndi'}
                </button>
              )}

              {locationError && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
                  {locationError}
                </p>
              )}

              <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
                Location yawe ikoreshwa gusa igihe wemeye
                gusangiza GendaCom aho uherereye.
              </p>

            </div>

          </div>

        </div>

        <div className="mt-14 border-t border-slate-200 pt-7 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          © {new Date().getFullYear()} GendaCom. Uburenganzira bwose burubahirijwe.
        </div>

      </div>

    </footer>
  )
}

export default Footer