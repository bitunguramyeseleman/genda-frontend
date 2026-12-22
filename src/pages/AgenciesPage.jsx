
import { useMemo, useState } from 'react'

import { useQuery } from '@tanstack/react-query'

import { Link } from 'react-router'

import {
  Building2,
  Search,
  MapPin,
  BusFront,
  ArrowRight,
  BadgeCheck,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'

import api from '../lib/api'
import { useLanguage } from '../context/LanguageContext'

// ========================================
// HELPERS
// ========================================

function getAgencies(responseData) {
  if (Array.isArray(responseData?.data?.agencies)) {
    return responseData.data.agencies
  }

  if (Array.isArray(responseData?.data)) {
    return responseData.data
  }

  if (Array.isArray(responseData?.agencies)) {
    return responseData.agencies
  }

  if (Array.isArray(responseData)) {
    return responseData
  }

  return []
}

function getAgencyName(agency) {
  return (
    agency.name ||
    agency.agency_name ||
    agency.company_name ||
    'Agency'
  )
}

function getAgencyLocation(agency) {
  return (
    agency.city ||
    agency.district ||
    agency.address ||
    agency.location ||
    'Rwanda'
  )
}

// ========================================
// AGENCY CARD
// ========================================

function AgencyCard({ agency, isEN }) {
  const name = getAgencyName(agency)
  const location = getAgencyLocation(agency)

  const description =
    agency.description ||
    agency.about ||
    (isEN
      ? 'Explore trips and services offered by this agency.'
      : 'Reba ingendo na serivisi zitangwa n’iki kigo.')

  const image =
    agency.logo_url ||
    agency.logo ||
    agency.image_url ||
    agency.profile_image ||
    null

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg dark:border-slate-800 dark:bg-[#111827] dark:hover:border-blue-500/40">

      {/* AGENCY IMAGE / LOGO */}

      <div className="flex h-44 items-center justify-center overflow-hidden bg-slate-50 dark:bg-slate-800/60">

        {image ? (
          <img
            src={image}
            alt={`${name} logo`}
            className="h-full w-full object-contain p-5"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <Building2 size={38} />
          </div>
        )}

      </div>

      {/* AGENCY INFORMATION */}

      <div className="p-5">

        <div className="flex items-start justify-between gap-3">

          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {name}
          </h2>

          <div
            className="shrink-0 rounded-full bg-green-50 p-1.5 text-green-600 dark:bg-green-500/10 dark:text-green-400"
            title={isEN ? 'Approved agency' : 'Ikigo cyemejwe'}
          >
            <BadgeCheck size={19} />
          </div>

        </div>

        <div className="mt-3 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">

          <MapPin size={16} />

          <span>{location}</span>

        </div>

        <p className="mt-4 min-h-12 text-sm leading-6 text-slate-500 dark:text-slate-400">
          {description}
        </p>

        {/* EXPLORE THIS AGENCY'S ROUTES */}

        <Link
          to={`/ibigo/${agency.id}/ingendo`}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
        >
          <BusFront size={17} />

          {isEN
            ? 'Explore trips'
            : 'Reba ingendo'}

          <ArrowRight size={17} />
        </Link>

      </div>

    </article>
  )
}

// ========================================
// MAIN PAGE
// ========================================

function AgenciesPage() {
  const { t, language } = useLanguage()

  const isEN = language === 'EN'

  const [search, setSearch] = useState('')

  // ======================================
  // GET APPROVED AGENCIES
  // ======================================

  const {
    data: agencies = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['public-agencies'],

    queryFn: async () => {
      const response = await api.get('/public/agencies')

      const results = getAgencies(response.data)

      return results.filter((agency) => {
        const status = String(
          agency.status || ''
        ).toLowerCase()

        return status === 'approved'
      })
    },

    staleTime: 30000,

    retry: 1,
  })

  // ======================================
  // SEARCH AGENCIES
  // ======================================

  const filteredAgencies = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    if (!keyword) {
      return agencies
    }

    return agencies.filter((agency) => {
      const searchableValues = [
        agency.name,
        agency.agency_name,
        agency.company_name,
        agency.city,
        agency.district,
        agency.address,
        agency.location,
        agency.description,
      ]

      return searchableValues.some((value) =>
        String(value || '')
          .toLowerCase()
          .includes(keyword)
      )
    })
  }, [agencies, search])

  // ======================================
  // RENDER
  // ======================================

  return (
    <div className="mx-auto min-h-[65vh] max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

      {/* PAGE HEADING */}

      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">

        <div className="max-w-2xl">

          <p className="font-semibold text-blue-600">
            {t('agencies.eyebrow')}
          </p>

          <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white md:text-4xl">
            {t('agencies.title')}
          </h1>

          <p className="mt-4 leading-7 text-slate-500 dark:text-slate-400">
            {t('agencies.description')}
          </p>

        </div>

        {/* AGENCY REGISTRATION AND REFRESH */}

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Link
            to="/iyandikishe/ikigo"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
          >
            <Building2 size={17} />
            {isEN ? 'Register an agency' : 'Andikisha ikigo'}
          </Link>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={17}
              className={isFetching ? 'animate-spin' : ''}
            />
            {isEN ? 'Refresh' : 'Kuvugurura'}
          </button>
        </div>

      </div>

      {/* SEARCH */}

      {!isLoading && !isError && agencies.length > 0 && (

        <div className="relative mt-9">

          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder={
              isEN
                ? 'Search agency by name or location...'
                : 'Shakisha ikigo ukoresheje izina cyangwa aho giherereye...'
            }
            className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#111827] dark:text-white"
          />

        </div>

      )}

      {/* AGENCY COUNT */}

      {!isLoading && !isError && agencies.length > 0 && (

        <div className="mt-7 flex items-center justify-between">

          <h2 className="font-bold text-slate-900 dark:text-white">
            {isEN
              ? 'Verified agencies'
              : 'Ibigo byemejwe'}
          </h2>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
            {filteredAgencies.length}{' '}
            {isEN ? 'Agencies' : 'Ibigo'}
          </span>

        </div>

      )}

      {/* LOADING */}

      {isLoading && (

        <div className="mt-12 rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-[#111827]">

          <RefreshCw
            size={30}
            className="mx-auto animate-spin text-blue-600"
          />

          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            {isEN
              ? 'Loading verified agencies...'
              : 'Turimo kuzana ibigo byemejwe...'}
          </p>

        </div>

      )}

      {/* API ERROR */}

      {isError && (

        <div className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/20">

          <AlertCircle
            size={30}
            className="text-red-600"
          />

          <h2 className="mt-3 font-bold text-red-700 dark:text-red-300">
            {isEN
              ? 'Unable to load agencies'
              : 'Ntibyashobotse kubona ibigo'}
          </h2>

          <p className="mt-2 text-sm text-red-600 dark:text-red-300">
            {error?.response?.data?.message ||
              (isEN
                ? 'Please check your connection and try again.'
                : 'Reba connection wongere ugerageze.')}
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            {isEN ? 'Try again' : 'Ongera ugerageze'}
          </button>

        </div>

      )}

      {/* EMPTY STATE */}

      {!isLoading &&
        !isError &&
        filteredAgencies.length === 0 && (

          <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111827]">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Building2 size={30} />
            </div>

            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {search
                ? (isEN
                    ? 'No matching agencies'
                    : 'Nta bigo bihuye n’icyo washakishije')
                : t('agencies.emptyTitle')}
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">
              {search
                ? (isEN
                    ? 'Try searching with another agency name or location.'
                    : 'Gerageza gushakisha ukoresheje irindi zina cyangwa ahandi.')
                : t('agencies.emptyDescription')}
            </p>

          </div>

        )}

      {/* AGENCIES GRID */}

      {!isLoading &&
        !isError &&
        filteredAgencies.length > 0 && (

          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

            {filteredAgencies.map((agency) => (

              <AgencyCard
                key={agency.id}
                agency={agency}
                isEN={isEN}
              />

            ))}

          </div>

        )}

      {/* VERIFIED ONLY NOTICE */}

      <div className="mt-10 flex items-center justify-center gap-2 text-center text-sm text-slate-500 dark:text-slate-400">

        <BadgeCheck
          size={17}
          className="text-green-600"
        />

        {t('agencies.verifiedOnly')}

      </div>

    </div>
  )
}

export default AgenciesPage
