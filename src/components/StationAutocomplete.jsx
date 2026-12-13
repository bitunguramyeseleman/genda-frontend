
import { useEffect, useState } from 'react'

import { useQuery } from '@tanstack/react-query'

import {
  MapPin,
  Search,
  LoaderCircle,
  X,
} from 'lucide-react'

import api from '../lib/api'
import { useLanguage } from '../context/LanguageContext'

function StationAutocomplete({
  id,
  label,
  placeholder,
  selectedStation,
  onSelect,
}) {
  const { t } = useLanguage()

  const [search, setSearch] = useState(
    selectedStation?.name || ''
  )

  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [isOpen, setIsOpen] = useState(false)

  // Kuvugurura input igihe gare yahindutse
  useEffect(() => {
    if (selectedStation?.name) {
      setSearch(selectedStation.name)
    }
  }, [
    selectedStation?.id,
    selectedStation?.name,
  ])

  // Gutegereza gato mbere yo guhamagara API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)

    return () => window.clearTimeout(timer)
  }, [search])

  // Gusoma gare muri database
  const {
    data: stations = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['stations', 'search', debouncedSearch],

    queryFn: async () => {
      const response = await api.get('/stations', {
        params: {
          search: debouncedSearch,
        },
      })

      return response.data.data || []
    },

    enabled:
      isOpen &&
      debouncedSearch.length >= 2,

    staleTime: 60 * 1000,
    retry: 1,
  })

  // Iyo umuntu yanditse andi magambo
  function handleChange(event) {
    const value = event.target.value

    setSearch(value)
    setIsOpen(true)

    if (selectedStation) {
      onSelect(null)
    }
  }

  // Guhitamo gare
  function selectStation(station) {
    setSearch(station.name)
    onSelect(station)
    setIsOpen(false)
  }

  // Gusiba ibyo umuntu yashakaga
  function clearSearch() {
    setSearch('')
    setDebouncedSearch('')
    onSelect(null)
    setIsOpen(false)
  }

  return (
    <div className="relative w-full">

      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200"
      >
        {label}
      </label>

      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 transition-all duration-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 dark:border-slate-700 dark:bg-[#111827]">

        <MapPin
          size={19}
          className="shrink-0 text-blue-600"
        />

        <input
          id={id}
          type="text"
          autoComplete="off"
          value={search}
          onChange={handleChange}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            window.setTimeout(() => {
              setIsOpen(false)
            }, 150)
          }}
          placeholder={placeholder}
          className="w-full bg-transparent py-4 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={`${id}-results`}
        />

        {isLoading && isOpen && (
          <LoaderCircle
            size={18}
            className="animate-spin text-blue-600"
          />
        )}

        {search && (
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={clearSearch}
            aria-label={t('station.clearSearch')}
            className="text-slate-400 transition hover:text-red-500"
          >
            <X size={17} />
          </button>
        )}

      </div>

      {/* Ibisubizo byo muri database */}
      {isOpen && search.trim().length >= 2 && (
        <div
          id={`${id}-results`}
          role="listbox"
          className="absolute left-0 right-0 top-full z-[1000] mt-2 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-700 dark:bg-[#111827]"
        >

          {isLoading && (
            <div className="flex items-center gap-3 px-4 py-5 text-sm text-slate-500">
              <LoaderCircle
                size={18}
                className="animate-spin text-blue-600"
              />
              {t('station.searching')}
            </div>
          )}

          {isError && !isLoading && (
            <p className="px-4 py-5 text-sm text-red-500">
              {t('station.loadError')}
            </p>
          )}

          {!isLoading &&
            !isError &&
            stations.length === 0 && (
              <div className="px-4 py-5 text-center">

                <Search
                  size={22}
                  className="mx-auto mb-2 text-slate-400"
                />

                <p className="text-sm font-semibold">
                  {t('station.empty')}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {t('station.tryAnother')}
                </p>

              </div>
            )}

          {!isLoading &&
            !isError &&
            stations.map((station) => (
              <button
                type="button"
                role="option"
                aria-selected={
                  selectedStation?.id === station.id
                }
                key={station.id}
                onMouseDown={(event) =>
                  event.preventDefault()
                }
                onClick={() =>
                  selectStation(station)
                }
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition hover:bg-blue-50 dark:hover:bg-blue-500/10"
              >

                <div className="rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  <MapPin size={18} />
                </div>

                <div className="min-w-0 flex-1">

                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {station.name}
                  </p>

                  <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                    {[station.city, station.district]
                      .filter(Boolean)
                      .join(', ')}
                  </p>

                </div>

              </button>
            ))}

        </div>
      )}

      {isOpen &&
        search.trim().length === 1 && (
          <div className="absolute left-0 right-0 top-full z-[1000] mt-2 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500 shadow-xl dark:border-slate-700 dark:bg-[#111827]">
            {t('station.minCharacters')}
          </div>
        )}

    </div>
  )
}

export default StationAutocomplete
