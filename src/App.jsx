import { useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './lib/supabase.js'
import Header from './components/Header.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Saved from './pages/Saved.jsx'

// Guards a protected route. Safe to check `session` alone: App holds rendering
// back until `loading` clears, so by the time this runs, null means signed out.
function RequireAuth({ session, children }) {
  return session ? children : <Navigate to="/login" replace />
}

export default function App() {
  const [session, setSession] = useState(null)
  // Until getSession() resolves, a null session means "not known yet", not
  // "signed out". Rendering the route guard before then bounces signed-in users.
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setLoading(false))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      setLoading(false)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  if (loading) return null

  return (
    <>
      <Header session={session} />
      <main>
        <Routes>
          <Route
            path="/login"
            element={session ? <Navigate to="/" replace /> : <Login />}
          />
          <Route
            path="/"
            element={
              <RequireAuth session={session}>
                <Dashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/saved"
            element={
              <RequireAuth session={session}>
                <Saved />
              </RequireAuth>
            }
          />
        </Routes>
      </main>
    </>
  )
}
