import { Link } from 'react-router'
import { BusFront, MapPin, LocateFixed, Phone, Mail, Navigation } from 'lucide-react'

import AdaptiveMap from './maps/AdaptiveMap'
import { useLocation } from '../context/LocationContext'
import { useLanguage } from '../context/LanguageContext'

function Footer() {
  const { userLocation, isLocating, locationError, requestLocation, clearLocation } = useLocation()
  const { t } = useLanguage()

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1220]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="space-y-10">
            <div>
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-600 p-2.5 text-white"><BusFront size={25} /></div>
                <h2 className="text-2xl font-extrabold">Genda<span className="text-blue-600">Com</span></h2>
              </div>
              <p className="mt-5 max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">
                {t('footer.description')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div>
                <h3 className="mb-5 font-bold">{t('footer.quickLinks')}</h3>
                <div className="flex flex-col gap-4 text-sm text-slate-500 dark:text-slate-400">
                  <Link to="/">{t('nav.home')}</Link>
                  <Link to="/ibigo">{t('nav.agencies')}</Link>
                  <Link to="/ingendo">{t('nav.trips')}</Link>
                  <Link to="/injira">{t('nav.login')}</Link>
                </div>
              </div>
              <div>
                <h3 className="mb-5 font-bold">{t('footer.services')}</h3>
                <div className="flex flex-col gap-4 text-sm text-slate-500 dark:text-slate-400">
                  <span>{t('footer.searchTrips')}</span>
                  <span>{t('footer.buyTickets')}</span>
                  <span>{t('footer.manageTickets')}</span>
                  <span>{t('footer.passengerSupport')}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-bold">{t('footer.contact')}</h3>
              <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                <Phone size={18} className="text-blue-600" />
                {t('footer.phonePlaceholder')}
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                <Mail size={18} className="text-blue-600" />
                {t('footer.emailPlaceholder')}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold">{t('footer.location')}</h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('footer.viewMap')}</p>
              </div>
              <MapPin className="text-blue-600" size={25} />
            </div>

            <AdaptiveMap userLocation={userLocation} />

            <div className="mt-4 space-y-3">
              {userLocation ? (
                <div className="rounded-xl bg-blue-50 p-4 text-sm dark:bg-blue-500/10">
                  <div className="flex items-center gap-2 font-semibold text-blue-700 dark:text-blue-400">
                    <Navigation size={17} />
                    {t('footer.locationKnown')}
                  </div>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">Latitude: {userLocation.latitude.toFixed(5)}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">Longitude: {userLocation.longitude.toFixed(5)}</p>
                  <button type="button" onClick={clearLocation} className="mt-3 text-xs font-semibold text-red-600 hover:underline dark:text-red-400">
                    {t('footer.clearMapLocation')}
                  </button>
                </div>
              ) : (
                <button type="button" onClick={requestLocation} disabled={isLocating} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60">
                  <LocateFixed size={18} />
                  {isLocating ? t('footer.locating') : t('footer.showLocation')}
                </button>
              )}

              {locationError && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
                  {t(locationError)}
                </p>
              )}

              <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{t('footer.locationPrivacy')}</p>
            </div>
          </div>
        </div>

        <div className="mt-14 border-t border-slate-200 pt-7 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          © {new Date().getFullYear()} GendaCom. {t('footer.copyright')}
        </div>
      </div>
    </footer>
  )
}

export default Footer
