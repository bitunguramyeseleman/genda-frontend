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
        'Browser yawe ntishobora kumenya aho uherereye.'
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
          1: 'Ntabwo wemeye gusangiza GendaCom aho uherereye.',
          2: 'Ntibyashobotse kumenya aho uherereye.',
          3: 'Igihe cyo kumenya aho uherereye cyarangiye.',
        }

        setLocationError(
          messages[error.code] ||
          'Habaye ikibazo mu kumenya aho uherereye.'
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