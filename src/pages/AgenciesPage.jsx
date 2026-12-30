import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Building2, Search, MapPin, BusFront, ArrowRight, BadgeCheck, RefreshCw, AlertCircle } from 'lucide-react'
import api from '../lib/api'
import { useLanguage } from '../context/LanguageContext'
import { STYLES } from '../components/authShared'

const card = 'rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]'
const muted = 'text-sm leading-6 text-slate-500 dark:text-slate-400'
const primary = 'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700'

const getAgencies = (d) => [d?.data?.agencies, d?.data, d?.agencies, d].find(Array.isArray) || []

function AgencyCard({ agency, index, isEN }) {
  const name = agency.name || agency.agency_name || agency.company_name || 'Agency'
  const location = agency.city || agency.district || agency.address || agency.location || 'Rwanda'
  const image = agency.logo_url || agency.logo || agency.image_url || agency.profile_image
  const description = agency.description || agency.about || (isEN
    ? 'Explore trips and services offered by this agency.'
    : 'Reba ingendo na serivisi zitangwa n’iki kigo.')

  return (
    <div className="gc-rise" style={{ animationDelay: `${Math.min(index, 8) * 80}ms` }}>
      <article className={`${card} group flex h-full flex-col overflow-hidden sm:flex-row transition duration-300 hover:-translate-y-1 hover:border-blue-500 hover:shadow-xl hover:shadow-blue-600/15`}>
        <div className="flex h-44 shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-blue-800 via-blue-700 to-indigo-800 text-white sm:h-auto sm:w-2/5">
          {image
            ? <img src={image} alt={`${name} logo`} loading="lazy" className="m-4 max-h-36 w-4/5 rounded-xl bg-white object-contain p-3 transition-transform duration-500 group-hover:scale-105" />
            : <BusFront size={72} className="transition-transform duration-500 group-hover:scale-110" />}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-bold">{name}</h3>
            <BadgeCheck size={20} className="shrink-0 text-green-600" aria-label={isEN ? 'Approved agency' : 'Ikigo cyemejwe'} />
          </div>
          <p className={`mt-2 flex items-center gap-2 ${muted}`}><MapPin size={16} />{location}</p>
          <p className={`mt-3 flex-1 ${muted}`}>{description}</p>
          <Link to={`/ibigo/${agency.id}/ingendo`} className={`${primary} mt-5 w-full`}>
            <BusFront size={17} />
            {isEN ? 'Explore trips' : 'Reba ingendo'}
            <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </article>
    </div>
  )
}

function AgenciesPage() {
  const { t, language } = useLanguage()
  const isEN = language === 'EN'
  const say = (en, rw) => (isEN ? en : rw)
  const [search, setSearch] = useState('')

  const { data: agencies = [], isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['public-agencies'],
    queryFn: async () => getAgencies((await api.get('/public/agencies')).data)
      .filter((a) => String(a.status || '').toLowerCase() === 'approved'),
    staleTime: 30000,
    retry: 1,
  })

  const keyword = search.trim().toLowerCase()
  const filtered = agencies.filter((a) =>
    [a.name, a.agency_name, a.company_name, a.city, a.district, a.address, a.location, a.description]
      .some((value) => String(value || '').toLowerCase().includes(keyword))
  )
  const loaded = !isLoading && !isError

  return (
    <div className="mx-auto min-h-[65vh] max-w-7xl px-4 py-10 text-slate-900 dark:text-white sm:px-6 lg:px-8">
      <style>{STYLES}</style>

      <div className="gc-rise flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="font-semibold text-blue-600">{t('agencies.eyebrow')}</p>
          <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">{t('agencies.title')}</h1>
          <p className={`mt-3 ${muted}`}>{t('agencies.description')}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/iyandikishe/ikigo" className={primary}>
            <Building2 size={17} />{say('Register an agency', 'Andikisha ikigo')}
          </Link>
          <button type="button" onClick={() => refetch()} disabled={isFetching} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold transition hover:border-blue-500 disabled:opacity-50 dark:border-slate-700">
            <RefreshCw size={17} className={isFetching ? 'animate-spin' : ''} />{say('Refresh', 'Kuvugurura')}
          </button>
        </div>
      </div>

      {loaded && agencies.length > 0 && (
        <>
          <div className={`${card} mt-8 flex items-center gap-3 px-4 shadow-lg focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10`}>
            <Search size={19} className="shrink-0 text-blue-600" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={say('Search agencies', 'Shakisha ibigo')}
              placeholder={say('Search agency by name or location...', 'Shakisha ikigo ukoresheje izina cyangwa aho giherereye...')}
              className="w-full bg-transparent py-4 text-sm outline-none"
            />
          </div>
          <div className="mt-7 flex items-center justify-between">
            <h2 className="font-bold">{say('Verified agencies', 'Ibigo byemejwe')}</h2>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
              {filtered.length} {say('Agencies', 'Ibigo')}
            </span>
          </div>
        </>
      )}

      {isLoading && (
        <div className={`${card} mt-10 py-16 text-center`}>
          <RefreshCw size={30} className="mx-auto animate-spin text-blue-600" />
          <p className={`mt-4 ${muted}`}>{say('Loading verified agencies...', 'Turimo kuzana ibigo byemejwe...')}</p>
        </div>
      )}

      {isError && (
        <div role="alert" className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/20">
          <AlertCircle size={30} className="text-red-600" />
          <h2 className="mt-3 font-bold text-red-700 dark:text-red-300">{say('Unable to load agencies', 'Ntibyashobotse kubona ibigo')}</h2>
          <p className="mt-2 text-sm text-red-600 dark:text-red-300">
            {error?.response?.data?.message || say('Please check your connection and try again.', 'Reba connection wongere ugerageze.')}
          </p>
          <button type="button" onClick={() => refetch()} className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white">
            {say('Try again', 'Ongera ugerageze')}
          </button>
        </div>
      )}

      {loaded && !filtered.length && (
        <div className={`${card} mt-8 border-dashed px-6 py-16 text-center`}>
          <Building2 size={34} className="mx-auto text-blue-600" />
          <h2 className="mt-4 text-xl font-bold">
            {search ? say('No matching agencies', 'Nta bigo bihuye n’icyo washakishije') : t('agencies.emptyTitle')}
          </h2>
          <p className={`mx-auto mt-3 max-w-md ${muted}`}>
            {search
              ? say('Try searching with another agency name or location.', 'Gerageza gushakisha ukoresheje irindi zina cyangwa ahandi.')
              : t('agencies.emptyDescription')}
          </p>
        </div>
      )}

      {loaded && filtered.length > 0 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {filtered.map((agency, i) => <AgencyCard key={agency.id} agency={agency} index={i} isEN={isEN} />)}
        </div>
      )}

      <p className={`mt-10 flex items-center justify-center gap-2 text-center ${muted}`}>
        <BadgeCheck size={17} className="shrink-0 text-green-600" />{t('agencies.verifiedOnly')}
      </p>
    </div>
  )
}

export default AgenciesPage