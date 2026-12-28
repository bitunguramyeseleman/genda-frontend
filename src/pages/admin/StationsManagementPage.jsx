import { useMemo, useState } from 'react'

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  AlertCircle,
  CheckCircle2,
  CircleOff,
  LoaderCircle,
  MapPin,
  MapPinned,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'

import { toast } from 'sonner'

import api from '../../lib/api'
import { useLanguage } from '../../context/LanguageContext'

const EMPTY_FORM = {
  name: '',
  city: '',
  district: '',
  country: 'Rwanda',
  address: '',
  latitude: '',
  longitude: '',
}

function formatDate(value, language) {
  if (!value) return '--'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--'

  return new Intl.DateTimeFormat(language === 'EN' ? 'en-GB' : 'rw-RW', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function StatCard({ label, value, icon: Icon, tone = 'blue' }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1626]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <span className={`rounded-xl p-2.5 ${tones[tone] || tones.blue}`}>
          <Icon size={19} />
        </span>
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight">{value}</p>
    </div>
  )
}

function StationFormModal({
  isEN,
  editingStation,
  form,
  setForm,
  onClose,
  onSubmit,
  isSaving,
}) {
  const text = {
    edit: isEN ? 'Edit station' : 'Hindura station',
    add: isEN ? 'Add new station' : 'Ongeramo station nshya',
    description: isEN
      ? 'Stations are part of the shared GendaCom catalogue. Agencies select the stations they use.'
      : 'Stations ziba muri catalogue imwe ya GendaCom. Agencies zihitamo izo zikoresha.',
    name: isEN ? 'Station name' : 'Izina rya station',
    city: isEN ? 'City / Town' : 'Umujyi / Akarere',
    district: isEN ? 'District (optional)' : 'Akarere (si ngombwa)',
    country: isEN ? 'Country' : 'Igihugu',
    address: isEN ? 'Address / Location details' : 'Aderesi / Aho iherereye',
    latitude: isEN ? 'Latitude (optional)' : 'Latitude (si ngombwa)',
    longitude: isEN ? 'Longitude (optional)' : 'Longitude (si ngombwa)',
    required: isEN ? 'Required' : 'Birakenewe',
    optional: isEN ? 'Optional' : 'Si ngombwa',
    cancel: isEN ? 'Cancel' : 'Hagarika',
    save: isEN ? 'Save station' : 'Bika station',
    saving: isEN ? 'Saving...' : 'Turimo kubika...',
  }

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white'
  const labelClass = 'text-xs font-bold text-slate-600 dark:text-slate-300'

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0D1626]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-800 sm:px-7">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <MapPinned size={22} />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">{editingStation ? text.edit : text.add}</h2>
              <p className="mt-1 max-w-lg text-xs leading-5 text-slate-500 dark:text-slate-400">{text.description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label={isEN ? 'Close form' : 'Funga form'}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 px-6 py-6 sm:px-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className={labelClass}>{text.name} <span className="text-red-500">*</span></span>
              <input
                name="name"
                value={form.name}
                onChange={updateField}
                maxLength={150}
                required
                autoFocus
                placeholder={isEN ? 'e.g. Nyabugogo Bus Terminal' : 'Urugero: Gare ya Nyabugogo'}
                className={inputClass}
              />
            </label>

            <label>
              <span className={labelClass}>{text.city} <span className="text-red-500">*</span></span>
              <input
                name="city"
                value={form.city}
                onChange={updateField}
                maxLength={100}
                required
                placeholder={isEN ? 'e.g. Kigali' : 'Urugero: Kigali'}
                className={inputClass}
              />
            </label>

            <label>
              <span className={labelClass}>{text.district}</span>
              <input
                name="district"
                value={form.district}
                onChange={updateField}
                maxLength={100}
                placeholder={isEN ? 'e.g. Nyarugenge' : 'Urugero: Nyarugenge'}
                className={inputClass}
              />
            </label>

            <label>
              <span className={labelClass}>{text.country} <span className="text-red-500">*</span></span>
              <input
                name="country"
                value={form.country}
                onChange={updateField}
                maxLength={100}
                required
                className={inputClass}
              />
            </label>

            <label>
              <span className={labelClass}>{text.address}</span>
              <input
                name="address"
                value={form.address}
                onChange={updateField}
                maxLength={255}
                placeholder={isEN ? 'Street, landmark or terminal details' : 'Umuhanda cyangwa ibimenyetso by’aho'}
                className={inputClass}
              />
            </label>

            <label>
              <span className={labelClass}>{text.latitude}</span>
              <input
                name="latitude"
                type="number"
                step="any"
                min="-90"
                max="90"
                value={form.latitude}
                onChange={updateField}
                placeholder="-1.9441000"
                className={inputClass}
              />
            </label>

            <label>
              <span className={labelClass}>{text.longitude}</span>
              <input
                name="longitude"
                type="number"
                step="any"
                min="-180"
                max="180"
                value={form.longitude}
                onChange={updateField}
                placeholder="30.0619000"
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {text.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving && <LoaderCircle size={17} className="animate-spin" />}
              {isSaving ? text.saving : text.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function StationsManagementPage() {
  const { language } = useLanguage()
  const isEN = language === 'EN'
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingStation, setEditingStation] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const text = {
    title: isEN ? 'Stations Management' : 'Imicungire ya Stations',
    subtitle: isEN
      ? 'Manage the central station catalogue used by all transport agencies.'
      : 'Cunga stations zo muri catalogue imwe ikoreshwa n’ama-agency yose.',
    add: isEN ? 'Add station' : 'Ongeramo station',
    total: isEN ? 'Total stations' : 'Stations zose',
    active: isEN ? 'Active stations' : 'Izikora',
    inactive: isEN ? 'Inactive stations' : 'Izahagaritswe',
    search: isEN ? 'Search station, city or district...' : 'Shakisha station, umujyi cyangwa akarere...',
    all: isEN ? 'All' : 'Zose',
    activeFilter: isEN ? 'Active' : 'Zikora',
    inactiveFilter: isEN ? 'Inactive' : 'Zahagaritswe',
    station: isEN ? 'Station' : 'Station',
    city: isEN ? 'City / District' : 'Umujyi / Akarere',
    location: isEN ? 'Location' : 'Aho iherereye',
    status: isEN ? 'Status' : 'Imiterere',
    created: isEN ? 'Created' : 'Itariki yashyiriweho',
    actions: isEN ? 'Actions' : 'Ibikorwa',
    loading: isEN ? 'Loading stations...' : 'Turimo kuzana stations...',
    loadError: isEN ? 'Unable to load stations.' : 'Ntibyashobotse kuzana stations.',
    retry: isEN ? 'Try again' : 'Ongera ugerageze',
    refresh: isEN ? 'Refresh' : 'Vugurura',
    empty: isEN ? 'No stations found.' : 'Nta stations zabonetse.',
    emptyHint: isEN ? 'Add the first station to build the shared catalogue.' : 'Ongeramo station ya mbere kugira ngo utangire kubaka catalogue ihuriweho.',
    edit: isEN ? 'Edit station' : 'Hindura station',
    activate: isEN ? 'Activate station' : 'Ongera ukore station',
    deactivate: isEN ? 'Deactivate station' : 'Hagarika station',
    enabled: isEN ? 'Active' : 'Irakora',
    disabled: isEN ? 'Inactive' : 'Yarahagaritswe',
    createdToast: isEN ? 'Station added successfully.' : 'Station yongewemo neza.',
    updatedToast: isEN ? 'Station updated successfully.' : 'Station yahinduwe neza.',
    statusToast: isEN ? 'Station status updated.' : 'Imiterere ya station yahinduwe.',
    saveError: isEN ? 'Unable to save station.' : 'Ntibyashobotse kubika station.',
    statusError: isEN ? 'Unable to update station status.' : 'Ntibyashobotse guhindura imiterere ya station.',
    deactivateConfirm: isEN
      ? 'Deactivate this station? It will no longer appear in agency route forms, but existing route records will remain.'
      : 'Urahagarika iyi station? Ntizongera kugaragara mu gukora routes nshya, ariko routes zisanzweho zizagumana amateka yazo.',
    activateConfirm: isEN ? 'Activate this station again?' : 'Ushaka kongera gukora iyi station?',
    sharedNotice: isEN
      ? 'Only Super Admin can add, edit or deactivate central stations. Agencies can select active stations when creating their routes.'
      : 'Super Admin ni we wonyine wongeramo, uhindura cyangwa uhagarika stations. Agencies zo zihitamo stations zikora igihe zikora routes.',
    noCoordinates: isEN ? 'No coordinates' : 'Nta coordinates',
  }

  const {
    data: stations = [],
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin-stations'],
    queryFn: async () => {
      const response = await api.get('/stations/manage')
      return response.data.data || []
    },
    staleTime: 20 * 1000,
    retry: 1,
  })

  const filteredStations = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase()

    return stations.filter((station) => {
      const matchesStatus = statusFilter === 'all'
        || (statusFilter === 'active' && Number(station.is_active) === 1)
        || (statusFilter === 'inactive' && Number(station.is_active) === 0)

      const haystack = [
        station.name,
        station.city,
        station.district,
        station.country,
        station.address,
      ].filter(Boolean).join(' ').toLocaleLowerCase()

      return matchesStatus && (!normalizedSearch || haystack.includes(normalizedSearch))
    })
  }, [stations, search, statusFilter])

  const activeCount = stations.filter((station) => Number(station.is_active) === 1).length
  const inactiveCount = stations.length - activeCount

  function invalidateStations() {
    queryClient.invalidateQueries({ queryKey: ['admin-stations'] })
    // Refresh all public/agency station pickers after a central catalogue change.
    queryClient.invalidateQueries({ queryKey: ['stations'] })
    queryClient.invalidateQueries({ queryKey: ['trip-search-stations'] })
  }

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingStation?.id) {
        const response = await api.patch(`/stations/manage/${editingStation.id}`, payload)
        return response.data.data
      }

      const response = await api.post('/stations/manage', payload)
      return response.data.data
    },
    onSuccess: () => {
      invalidateStations()
      setModalOpen(false)
      setEditingStation(null)
      setForm(EMPTY_FORM)
      toast.success(editingStation ? text.updatedToast : text.createdToast)
    },
    onError: (mutationError) => {
      toast.error(mutationError.response?.data?.message || text.saveError)
    },
  })

  const statusMutation = useMutation({
    mutationFn: async ({ stationId, is_active }) => {
      const response = await api.patch(
        `/stations/manage/${stationId}/status`,
        { is_active }
      )
      return response.data.data
    },
    onSuccess: () => {
      invalidateStations()
      toast.success(text.statusToast)
    },
    onError: (mutationError) => {
      toast.error(mutationError.response?.data?.message || text.statusError)
    },
  })

  function openCreateModal() {
    setEditingStation(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  function openEditModal(station) {
    setEditingStation(station)
    setForm({
      name: station.name || '',
      city: station.city || '',
      district: station.district || '',
      country: station.country || 'Rwanda',
      address: station.address || '',
      latitude: station.latitude === null ? '' : String(station.latitude ?? ''),
      longitude: station.longitude === null ? '' : String(station.longitude ?? ''),
    })
    setModalOpen(true)
  }

  function closeModal() {
    if (saveMutation.isPending) return
    setModalOpen(false)
    setEditingStation(null)
    setForm(EMPTY_FORM)
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!form.name.trim() || !form.city.trim()) {
      toast.error(isEN ? 'Station name and city are required.' : 'Izina rya station n’umujyi birakenewe.')
      return
    }

    const hasLatitude = form.latitude.trim() !== ''
    const hasLongitude = form.longitude.trim() !== ''

    if (hasLatitude !== hasLongitude) {
      toast.error(isEN
        ? 'Enter both latitude and longitude, or leave both empty.'
        : 'Shyiramo Latitude na Longitude byombi cyangwa ubireke byombi.')
      return
    }

    saveMutation.mutate({
      name: form.name.trim(),
      city: form.city.trim(),
      district: form.district.trim() || null,
      country: form.country.trim() || 'Rwanda',
      address: form.address.trim() || null,
      latitude: hasLatitude ? Number(form.latitude) : null,
      longitude: hasLongitude ? Number(form.longitude) : null,
    })
  }

  function toggleStationStatus(station) {
    const currentlyActive = Number(station.is_active) === 1
    const confirmed = window.confirm(
      currentlyActive ? text.deactivateConfirm : text.activateConfirm
    )

    if (!confirmed) return

    statusMutation.mutate({
      stationId: station.id,
      is_active: !currentlyActive,
    })
  }

  if (isPending) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400">
        <LoaderCircle size={20} className="animate-spin" />
        {text.loading}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-7 text-center dark:border-red-500/20 dark:bg-[#0D1626]">
          <AlertCircle size={30} className="mx-auto text-red-500" />
          <h2 className="mt-4 text-lg font-extrabold">{text.loadError}</h2>
          <p className="mt-2 break-words text-sm text-slate-500 dark:text-slate-400">
            {error?.response?.data?.message || error?.message || text.loadError}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            <RefreshCw size={16} /> {text.retry}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-400">
            <MapPin size={14} />
            {isEN ? 'Platform management' : 'Imicungire ya platform'}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{text.title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">{text.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-[#0D1626] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
            {text.refresh}
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
          >
            <Plus size={17} /> {text.add}
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label={text.total} value={stations.length} icon={MapPinned} />
        <StatCard label={text.active} value={activeCount} icon={CheckCircle2} tone="green" />
        <StatCard label={text.inactive} value={inactiveCount} icon={CircleOff} tone="amber" />
      </div>

      <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-500/10 dark:bg-blue-500/5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-blue-100 p-2 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
            <AlertCircle size={18} />
          </div>
          <p className="text-xs leading-6 text-blue-900 dark:text-blue-200">{text.sharedNotice}</p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-4 dark:border-slate-800 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={text.search}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:focus:bg-slate-950"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { value: 'all', label: text.all },
              { value: 'active', label: text.activeFilter },
              { value: 'inactive', label: text.inactiveFilter },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setStatusFilter(filter.value)}
                className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  statusFilter === filter.value
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {filteredStations.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              <MapPin size={27} />
            </div>
            <h3 className="mt-4 text-base font-extrabold">{text.empty}</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
              {search || statusFilter !== 'all' ? text.empty : text.emptyHint}
            </p>
            {!search && statusFilter === 'all' && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                <Plus size={16} /> {text.add}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead className="bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:bg-slate-900/70 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-4">{text.station}</th>
                  <th className="px-5 py-4">{text.city}</th>
                  <th className="px-5 py-4">{text.location}</th>
                  <th className="px-5 py-4">{text.status}</th>
                  <th className="px-5 py-4">{text.created}</th>
                  <th className="px-5 py-4 text-right">{text.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredStations.map((station) => {
                  const active = Number(station.is_active) === 1
                  const hasCoordinates = station.latitude !== null && station.longitude !== null

                  return (
                    <tr key={station.id} className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/30">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                            <MapPin size={18} />
                          </span>
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{station.name}</p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{station.country || 'Rwanda'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold">{station.city}</p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{station.district || '--'}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="max-w-[220px] truncate text-xs text-slate-600 dark:text-slate-300" title={station.address || ''}>{station.address || '--'}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {hasCoordinates
                            ? `${station.latitude}, ${station.longitude}`
                            : text.noCoordinates}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold ${
                          active
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                          {active ? text.enabled : text.disabled}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(station.created_at, language)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(station)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-500/30 dark:hover:bg-blue-500/10 dark:hover:text-blue-300"
                          >
                            <Pencil size={14} /> {text.edit}
                          </button>
                          <button
                            type="button"
                            disabled={statusMutation.isPending}
                            onClick={() => toggleStationStatus(station)}
                            title={active ? text.deactivate : text.activate}
                            aria-label={`${active ? text.deactivate : text.activate}: ${station.name}`}
                            className={`rounded-lg border p-2 transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              active
                                ? 'border-amber-200 text-amber-600 hover:bg-amber-50 dark:border-amber-500/20 dark:text-amber-400 dark:hover:bg-amber-500/10'
                                : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-500/20 dark:text-emerald-400 dark:hover:bg-emerald-500/10'
                            }`}
                          >
                            {statusMutation.isPending
                              ? <LoaderCircle size={15} className="animate-spin" />
                              : active ? <CircleOff size={15} /> : <CheckCircle2 size={15} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {filteredStations.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {isEN
              ? `Showing ${filteredStations.length} of ${stations.length} stations`
              : "Hagaragajwe stations " + filteredStations.length + " muri " + stations.length}
          </div>
        )}
      </section>

      {modalOpen && (
        <StationFormModal
          isEN={isEN}
          editingStation={editingStation}
          form={form}
          setForm={setForm}
          onClose={closeModal}
          onSubmit={handleSubmit}
          isSaving={saveMutation.isPending}
        />
      )}
    </div>
  )
}

export default StationsManagementPage
