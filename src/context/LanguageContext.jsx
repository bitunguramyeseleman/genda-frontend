import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { translations } from '../i18n/translations'

const LanguageContext = createContext(null)

function getInitialLanguage() {
  try {
    return localStorage.getItem('gendacom-language') === 'EN' ? 'EN' : 'KN'
  } catch {
    return 'KN'
  }
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage)

  useEffect(() => {
    document.documentElement.lang = language === 'EN' ? 'en' : 'rw'

    try {
      localStorage.setItem('gendacom-language', language)
    } catch {
      // Language selection still works for the current session.
    }
  }, [language])

  const t = (key) => translations[language]?.[key] ?? translations.KN[key] ?? key

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage: () => setLanguage((current) => current === 'KN' ? 'EN' : 'KN'),
      t,
    }),
    [language]
  )

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)

  if (!context) {
    throw new Error('useLanguage must be used inside LanguageProvider.')
  }

  return context
}
