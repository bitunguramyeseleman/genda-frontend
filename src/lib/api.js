import axios from 'axios'

const api = axios.create({
  // Keep API calls on the Vite frontend origin.
  // Vite proxies /api to http://localhost:5000 in development.
  // This avoids cross-origin cookie handling problems.
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',

  timeout: 15000,

  // GendaCom uses the HttpOnly genda_session cookie.
  withCredentials: true,

  headers: {
    'Content-Type': 'application/json',
  },
})

export default api
