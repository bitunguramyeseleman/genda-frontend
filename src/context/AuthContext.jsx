import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'

import api from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // =====================================
  // CHECK CURRENT AUTHENTICATED USER
  // =====================================

  const refreshUser = useCallback(async () => {
    try {
      const response = await api.get('/auth/me')

      if (response.data?.success && response.data?.user) {
        setUser(response.data.user)
        return response.data.user
      }

      setUser(null)
      return null

    } catch {
      setUser(null)
      return null

    } finally {
      setLoading(false)
    }
  }, [])

  // =====================================
  // LOAD SESSION WHEN APP STARTS
  // =====================================

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  // =====================================
  // LOGIN
  // =====================================

  const login = useCallback(async (credentials) => {
    const response = await api.post(
      '/auth/login',
      credentials
    )

    const data = response.data

    if (!data?.success || !data?.user) {
      throw new Error(
        data?.message || 'Login ntiyagenze neza.'
      )
    }

    setUser(data.user)

    return data
  }, [])

  // =====================================
  // LOGOUT
  // =====================================

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      setUser(null)
    }
  }, [])

  // =====================================
  // AUTH CONTEXT VALUE
  // =====================================

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    logout,
    refreshUser,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// =====================================
// CUSTOM AUTH HOOK
// =====================================

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth igomba gukoreshwa imbere ya AuthProvider.'
    )
  }

  return context
}