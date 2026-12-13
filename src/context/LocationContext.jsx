import {
  createContext,
  useContext,
  useState,
} from 'react'

const LocationContext = createContext(null)

export function LocationProvider({ children }) {
  const [userLocation, setUserLocation] = useState(null)
  const [isLocating, setIsLocating] = useState(false)
  const [locationError, setLocationError] = useState('')

  function requestLocation() {
    setLocationError('')

    if (!navigator.geolocation) {
      setLocationError(
        'location.browserUnsupported'
      )
      return
    }

    setIsLocating(true)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        })

        setIsLocating(false)
      },
      (error) => {
        const messages = {
          1: 'location.permissionDenied',
          2: 'location.unavailable',
          3: 'location.timeout',
        }

        setLocationError(
          messages[error.code] ||
          'location.error'
        )

        setIsLocating(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    )
  }

  function clearLocation() {
    setUserLocation(null)
    setLocationError('')
  }

  return (
    <LocationContext.Provider
      value={{
        userLocation,
        isLocating,
        locationError,
        requestLocation,
        clearLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  )
}

export function useLocation() {
  const context = useContext(LocationContext)

  if (!context) {
    throw new Error(
      'useLocation igomba gukoreshwa muri LocationProvider.'
    )
  }

  return context
}