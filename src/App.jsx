import { Routes, Route } from 'react-router'
import { Toaster } from 'sonner'

import PublicLayout from './layouts/PublicLayout'

import HomePage from './pages/HomePage'
import AgenciesPage from './pages/AgenciesPage'
import TripsPage from './pages/TripsPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import NotFoundPage from './pages/NotFoundPage'

function App() {
  return (
    <>
      <Toaster
        position="top-right"
        richColors
        closeButton
      />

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