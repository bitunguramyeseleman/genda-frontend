import { Navigate, useLocation } from 'react-router'

import { useAuth } from '../context/AuthContext'
import PageLoader from './PageLoader'

function ProtectedRoute({
  children,
  allowedRoles = [],
}) {
  const {
    user,
    loading,
    isAuthenticated,
  } = useAuth()

  const location = useLocation()

  // 1. Tegereza ko session igenzurwa
  if (loading) {
    return <PageLoader />
  }

  // 2. Niba atinjiye, mumwohereze kuri Login
  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/injira"
        replace
        state={{
          from: location,
        }}
      />
    )
  }

  // 3. Reba roles afite
  const userRoles = Array.isArray(user.roles)
    ? user.roles
    : user.role
      ? [user.role]
      : []

  // 4. Reba niba afite permission isabwa
  const hasPermission =
    allowedRoles.length === 0 ||
    allowedRoles.some((role) =>
      userRoles.includes(role)
    )

  // 5. Niba atabyemerewe, musubize kuri Home
  if (!hasPermission) {
    return <Navigate to="/" replace />
  }

  // 6. Niba yemerewe, yereke page
  return children
}

export default ProtectedRoute