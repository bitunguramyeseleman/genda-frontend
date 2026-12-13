
import { useEffect } from 'react'

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Tooltip,
  useMap,
} from 'react-leaflet'

import { useTheme } from '../../context/ThemeContext'
import { useLanguage } from '../../context/LanguageContext'

const DEFAULT_CENTER = [-1.9441, 30.0619]

// Guhindura aho map yerekana igihe location ihindutse
function RecenterMap({ position }) {
  const map = useMap()

  useEffect(() => {
    if (position) {
      map.flyTo(
        [position.latitude, position.longitude],
        14,
        { duration: 1.2 }
      )
    }
  }, [position, map])

  return null
}

// Map ya GendaCom
function AdaptiveMap({
  userLocation,
  stations = [],
}) {
  const { theme } = useTheme()
  const { t } = useLanguage()

  const apiKey = import.meta.env.VITE_CARTO_API_KEY?.trim()

  // Guhitamo amabara ya map
  const mapStyle =
    theme === 'dark' ? 'dark_all' : 'light_all'

  // CARTO raster tile URL
  const tileUrl = apiKey
    ? `https://basemaps.cartocdn.com/rastertiles/${mapStyle}/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(apiKey)}`
    : null

  // Aho map izatangirira
  const center = userLocation
    ? [
        userLocation.latitude,
        userLocation.longitude,
      ]
    : DEFAULT_CENTER

  // Kugenzura station coordinates
  const validStations = stations.filter((station) => {
    if (
      station.latitude == null ||
      station.longitude == null ||
      station.latitude === '' ||
      station.longitude === ''
    ) {
      return false
    }

    return (
      Number.isFinite(Number(station.latitude)) &&
      Number.isFinite(Number(station.longitude))
    )
  })

  // Kureba niba API key ihari
  if (!apiKey) {
    return (
      <div className="flex h-[320px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-100 p-6 text-center dark:border-slate-700 dark:bg-slate-800">
        <div>
          <p className="font-semibold">
            {t('map.notConfigured')}
          </p>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {t('map.addApiKey')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative h-[320px] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">

      <MapContainer
        key={mapStyle}
        center={center}
        zoom={userLocation ? 14 : 8}
        scrollWheelZoom={false}
        className="h-full w-full"
      >

        {/* CARTO Map Tiles */}
        <TileLayer
          url={tileUrl}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, &copy; <a href="https://carto.com/attributions/">CARTO</a>'
          maxZoom={20}
          minZoom={0}
        />

        {/* Gushyira map ku location y'umukoresha */}
        <RecenterMap position={userLocation} />

        {/* Gare ziri muri database */}
        {validStations.map((station) => (
          <CircleMarker
            key={station.id}
            center={[
              Number(station.latitude),
              Number(station.longitude),
            ]}
            radius={8}
            pathOptions={{
              color: '#FFFFFF',
              weight: 2,
              fillColor: '#F59E0B',
              fillOpacity: 1,
            }}
          >
            <Tooltip>
              {station.name}
            </Tooltip>

            <Popup>
              <strong>{station.name}</strong>
              <br />
              {station.city}, {station.country}
            </Popup>
          </CircleMarker>
        ))}

        {/* Aho umugenzi aherereye */}
        {userLocation && (
          <CircleMarker
            center={[
              userLocation.latitude,
              userLocation.longitude,
            ]}
            radius={10}
            pathOptions={{
              color: '#FFFFFF',
              weight: 3,
              fillColor: '#2563EB',
              fillOpacity: 1,
            }}
          >
            <Popup>
              {t('map.currentLocation')}
            </Popup>
          </CircleMarker>
        )}

      </MapContainer>

    </div>
  )
}

export default AdaptiveMap
