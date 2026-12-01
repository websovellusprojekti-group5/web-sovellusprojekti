import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './AuthProvider'

export default function ProtectedRoute() {
  const { user, loading, checkSession } = useAuth()
  const location = useLocation()

  const [check, setCheck] = useState({
    location: null,
    error: '',
  })

  useEffect(() => {
    if (loading) return

    let active = true

    checkSession()
      .then(() => {
        if (active) {
          setCheck({ location, error: '' })
        }
      })
      .catch(() => {
        if (active) {
          setCheck({
            location,
            error: 'Istunnon tarkistus epäonnistui. Päivitä sivu.',
          })
        }
      })

    return () => {
      active = false
    }
  }, [location, loading, checkSession])

  if (loading || check.location !== location) {
    return <p>Tarkistetaan kirjautumista…</p>
  }

  if (check.error) {
    return <p role="alert">{check.error}</p>
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    )
  }

  return <Outlet />
}