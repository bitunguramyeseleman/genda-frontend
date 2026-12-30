import { ArrowLeftRight, CalendarDays, Clock3, MapPin, Search } from 'lucide-react'
import { STYLES } from './authShared'

const box =
  'flex items-center gap-2 rounded-xl border border-slate-200 px-3 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 dark:border-slate-700'
const control =
  'w-full min-w-0 bg-transparent py-4 text-sm outline-none dark:bg-[#111827] dark:[color-scheme:dark]'

function TripsHeader({
  isEN, stations, disabled, onSubmit,
  originStationId, setOrigin, destinationStationId, setDestination,
  travelDate, setDate, minDate, travelTime, setTime,
}) {
  const say = (en, rw) => (isEN ? en : rw)

  function swap() {
    setOrigin(destinationStationId)
    setDestination(originStationId)
  }

  const stationField = (id, label, value, set) => (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">{label}</label>
      <div className={box}>
        <MapPin size={19} className="shrink-0 text-slate-500" />
        <select id={id} required disabled={disabled} value={value} onChange={(e) => set(e.target.value)} className={control}>
          <option value="">{say('Choose a station', 'Hitamo gare')}</option>
          {stations.map((s) => (
            <option key={s.id} value={s.id}>{s.name}{s.city ? ` — ${s.city}` : ''}</option>
          ))}
        </select>
      </div>
    </div>
  )

  const whenField = (id, type, Icon, label, value, set, min) => (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">{label}</label>
      <div className={box}>
        <Icon size={19} className="shrink-0 text-slate-500" />
        <input id={id} type={type} min={min} value={value} onChange={(e) => set(e.target.value)} className={control} />
      </div>
    </div>
  )

  return (
    <header>
      <style>{STYLES}</style>
      <div className="gc-rise mx-auto max-w-5xl pt-2">
        <form onSubmit={onSubmit} className="relative rounded-xl border border-slate-200 bg-white px-4 pb-12 pt-5 shadow-lg dark:border-slate-800 dark:bg-[#111827]">
          <div className="grid items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
            {stationField('search-from', say('From', 'Uvuye'), originStationId, setOrigin)}
            <button type="button" onClick={swap} aria-label={say('Swap From and To', 'Hindura aho uvuye n’aho ujya')} className="mb-1.5 flex h-10 w-10 items-center justify-center justify-self-center rounded-full border border-slate-200 text-slate-500 hover:border-blue-500 hover:text-blue-600 dark:border-slate-700">
              <ArrowLeftRight size={18} />
            </button>
            {stationField('search-to', say('To', 'Ujya'), destinationStationId, setDestination)}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {whenField('search-date', 'date', CalendarDays, say('Date', 'Itariki'), travelDate, setDate, minDate)}
            {whenField('search-time', 'time', Clock3, say('From time', 'Guhera saa'), travelTime, setTime)}
          </div>
          <button type="submit" disabled={disabled} className="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-blue-600 px-7 py-3 font-semibold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-50">
            <Search size={19} />
            {say('Find trips', 'Shaka ingendo')}
          </button>
        </form>
      </div>
    </header>
  )
}

export default TripsHeader