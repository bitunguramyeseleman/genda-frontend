
import { lazy, Suspense } from 'react'

import {
  Routes,
  Route,
} from 'react-router'

import { Toaster } from 'sonner'

import PublicLayout from './layouts/PublicLayout'
import AdminLayout from './layouts/AdminLayout'
import AgencyAdminLayout from './layouts/AgencyAdminLayout'

import ProtectedRoute from './components/ProtectedRoute'
import PageLoader from './components/PageLoader'

// ========================================
// PUBLIC PAGES
// ========================================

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

// ========================================
// SUPER ADMIN PAGES
// ========================================

const SuperAdminPage = lazy(
  () => import('./pages/admin/SuperAdminPage')
)

const AgenciesManagementPage = lazy(
  () => import('./pages/admin/AgenciesManagementPage')
)

// ========================================
// AGENCY ADMIN PAGES
// ========================================

const AgencyAdminPage = lazy(
  () => import('./pages/agency/AgencyAdminPage')
)

const AgencyBusesPage = lazy(
  () => import('./pages/agency/AgencyBusesPage')
)

const AgencyBusSeatsPage = lazy(
  () => import('./pages/agency/AgencyBusSeatsPage')
)

const AgencyAdminAcceptInvitationPage = lazy(
  () => import('./pages/admin/AgencyAdminAcceptInvitationPage')
)

// ========================================
// APP
// ========================================

function App() {
  return (
    <>
      <Toaster
        position="top-right"
        richColors
        closeButton
      />

      <Routes>

        {/* =================================
            PUBLIC WEBSITE
        ================================= */}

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

        </Route>

        {/* =================================
            AGENCY ADMIN INVITATION
        ================================= */}

        <Route
          path="/agency-admin/accept-invitation"
          element={
            <Suspense fallback={<PageLoader />}>
              <AgencyAdminAcceptInvitationPage />
            </Suspense>
          }
        />

        {/* =================================
            SUPER ADMIN CENTER
        ================================= */}

        <Route
          path="/developer/center"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin']}
            >
              <AdminLayout />
            </ProtectedRoute>
          }
        >

          <Route
            path="big"
            element={
              <Suspense fallback={<PageLoader />}>
                <SuperAdminPage />
              </Suspense>
            }
          />

          <Route
            path="agencies"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgenciesManagementPage />
              </Suspense>
            }
          />

        </Route>

        {/* =================================
            AGENCY ADMIN CENTER
        ================================= */}

        <Route
          path="/agency/center"
          element={
            <ProtectedRoute
              allowedRoles={['agency_admin']}
            >
              <AgencyAdminLayout />
            </ProtectedRoute>
          }
        >

          {/* AGENCY DASHBOARD */}

          <Route
            index
            element={
              <Suspense fallback={<PageLoader />}>
                <AgencyAdminPage />
              </Suspense>
            }
          />

          {/* BUS MANAGEMENT */}

          <Route
            path="buses"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgencyBusesPage />
              </Suspense>
            }
          />

          {/* BUS SEAT MANAGEMENT */}

          <Route
            path="buses/:busId/seats"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgencyBusSeatsPage />
              </Suspense>
            }
          />

        </Route>

        {/* =================================
            NOT FOUND
        ================================= */}

        <Route
          path="*"
          element={
            <Suspense fallback={<PageLoader />}>
              <NotFoundPage />
            </Suspense>
          }
        />

      </Routes>
    </>
  )
}

export default App
