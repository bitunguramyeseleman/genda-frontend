import React from 'react'
import ReactDOM from 'react-dom/client'

import { BrowserRouter } from 'react-router'

import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'

import App from './App'

import './index.css'
import 'leaflet/dist/leaflet.css'

import { ThemeProvider } from './context/ThemeContext'
import { LocationProvider } from './context/LocationContext'
import { LanguageProvider } from './context/LanguageContext'
import { AuthProvider } from './context/AuthContext'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

ReactDOM.createRoot(
  document.getElementById('root')
).render(
  <React.StrictMode>

    <QueryClientProvider client={queryClient}>

      <BrowserRouter>

        <LanguageProvider>

          <ThemeProvider>

            <LocationProvider>

              <AuthProvider>
                <App />
              </AuthProvider>

            </LocationProvider>

          </ThemeProvider>

        </LanguageProvider>

      </BrowserRouter>

    </QueryClientProvider>

  </React.StrictMode>
)