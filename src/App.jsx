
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

const AgencyRegistrationPage = lazy(
  () => import('./pages/AgencyRegistrationPage')
)

const AgencyRoutesPage = lazy(
  () => import('./pages/AgencyRoutesPage')
)

const TripsPage = lazy(
  () => import('./pages/TripsPage')
)

const TripSeatsPage = lazy(
  () => import('./pages/TripSeatsPage')
)

const PassengerTicketPage = lazy(
  () => import('./pages/PassengerTicketPage')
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

const StationsManagementPage = lazy(
  () => import('./pages/admin/StationsManagementPage')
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

const AgencyRoutesPageAdmin = lazy(
  () => import('./pages/agency/AgencyRoutesPage')
)

const AgencyTripsPage = lazy(
  () => import('./pages/agency/AgencyTripsPage')
)

const AgencyPaymentMethodsPage = lazy(
  () => import('./pages/agency/AgencyPaymentMethodsPage')
)

const AgencyPaymentsPage = lazy(
  () => import('./pages/agency/AgencyPaymentsPage')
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

        {/* ================================= */}
        {/* PUBLIC WEBSITE */}
        {/* ================================= */}

        <Route element={<PublicLayout />}>

          <Route
            path="/"
            element={
              <Suspense fallback={<PageLoader />}>
                <HomePage />
              </Suspense>
            }
          />

          {/* VERIFIED AGENCIES */}

          <Route
            path="/ibigo"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgenciesPage />
              </Suspense>
            }
          />

          {/* AGENCY REGISTRATION */}

          <Route
            path="/iyandikishe/ikigo"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgencyRegistrationPage />
              </Suspense>
            }
          />

          {/* SELECTED AGENCY ROUTES */}

          <Route
            path="/ibigo/:agencyId/ingendo"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgencyRoutesPage />
              </Suspense>
            }
          />

          {/* ALL TRIPS SEARCH */}

          <Route
            path="/ingendo"
            element={
              <Suspense fallback={<PageLoader />}>
                <TripsPage />
              </Suspense>
            }
          />

          {/* PASSENGER SEAT SELECTION */}

          <Route
            path="/ingendo/:tripId/intebe"
            element={
              <ProtectedRoute allowedRoles={['passenger']}>
                <Suspense fallback={<PageLoader />}>
                  <TripSeatsPage />
                </Suspense>
              </ProtectedRoute>
            }
          />

          {/* PASSENGER TICKET */}

          <Route
            path="/amatike/:bookingId"
            element={
              <ProtectedRoute allowedRoles={['passenger']}>
                <Suspense fallback={<PageLoader />}>
                  <PassengerTicketPage />
                </Suspense>
              </ProtectedRoute>
            }
          />

          {/* LOGIN */}

          <Route
            path="/injira"
            element={
              <Suspense fallback={<PageLoader />}>
                <LoginPage />
              </Suspense>
            }
          />

          {/* REGISTER */}

          <Route
            path="/iyandikishe"
            element={
              <Suspense fallback={<PageLoader />}>
                <RegisterPage />
              </Suspense>
            }
          />

        </Route>

        {/* ================================= */}
        {/* AGENCY ADMIN INVITATION */}
        {/* ================================= */}

        <Route
          path="/agency-admin/accept-invitation"
          element={
            <Suspense fallback={<PageLoader />}>
              <AgencyAdminAcceptInvitationPage />
            </Suspense>
          }
        />

        {/* ================================= */}
        {/* SUPER ADMIN CENTER */}
        {/* ================================= */}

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

          <Route
            path="stations"
            element={
              <Suspense fallback={<PageLoader />}>
                <StationsManagementPage />
              </Suspense>
            }
          />

        </Route>

        {/* ================================= */}
        {/* AGENCY ADMIN CENTER */}
        {/* ================================= */}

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

          {/* ROUTE MANAGEMENT */}

          <Route
            path="routes"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgencyRoutesPageAdmin />
              </Suspense>
            }
          />

          {/* TRIPS & SCHEDULES MANAGEMENT */}

          <Route
            path="trips"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgencyTripsPage />
              </Suspense>
            }
          />

          {/* PAYMENT METHODS */}

          <Route
            path="payment-methods"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgencyPaymentMethodsPage />
              </Suspense>
            }
          />

          {/* PAYMENT VERIFICATION */}

          <Route
            path="payments"
            element={
              <Suspense fallback={<PageLoader />}>
                <AgencyPaymentsPage />
              </Suspense>
            }
          />

        </Route>

        {/* ================================= */}
        {/* NOT FOUND */}
        {/* ================================= */}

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
