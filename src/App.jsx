import { lazy } from 'react'
import { Routes, Route } from 'react-router'
import { Toaster } from 'sonner'

import PublicLayout from './layouts/PublicLayout'

// Lazy loading ya buri page
const HomePage = lazy(
  () => import('./pages/HomePage')
)

const AgenciesPage = lazy(
  () => import('./pages/AgenciesPage')
)

const TripsPage = lazy(
  () => import('./pages/TripsPage')
)

const LoginPage = lazy(
  () => import('./pages/LoginPage')
)

const RegisterPage = lazy(
  () => import('./pages/RegisterPage')
)

const NotFoundPage = lazy(
  () => import('./pages/NotFoundPage')
)

function App() {
  return (
    <>
      {/* Toast notifications */}
      <Toaster
        position="top-right"
        richColors
        closeButton
      />

      {/* Application routes */}
      <Routes>

        <Route element={<PublicLayout />}>

          <Route
            path="/"
            element={<HomePage />}
          />

          <Route
            path="/ibigo"
            element={<AgenciesPage />}
          />

          <Route
            path="/ingendo"
            element={<TripsPage />}
          />

          <Route
            path="/injira"
            element={<LoginPage />}
          />

          <Route
            path="/iyandikishe"
            element={<RegisterPage />}
          />

          <Route
            path="*"
            element={<NotFoundPage />}
          />

        </Route>

      </Routes>
    </>
  )
}

export default App