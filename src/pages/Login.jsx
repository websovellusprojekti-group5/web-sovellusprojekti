import React, { useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { Navigate, useNavigate, useLocation, Link } from 'react-router'
import './Login.css'

export default function Login() {
  const { login, user, loading } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const location = useLocation()
  const requestedPath = location.state?.from?.pathname

  const returnTo =
    typeof requestedPath === 'string' &&
    requestedPath.startsWith('/') &&
    !requestedPath.startsWith('//')
        ? requestedPath
        : '/'

  async function submit(event) {
    event.preventDefault()
    setError('')
    try {
      await login(event.target.email.value,
        event.target.password.value)
      navigate(returnTo, { replace: true })
    } catch (error) {
      if (error.code === 'SESSION_CHANGE_IN_PROGRESS') return
      setError(error.message)
    }
  }
  if (loading) {
    return <p>Tarkistetaan kirjautumista…</p>
  }

  if (user) {
    return <Navigate to={returnTo} replace />
  }
  return (
    <section className='login-page'>
      <h1>Kirjaudu</h1>
      <form onSubmit={submit}>
        <label>
          Sähköposti
          <input
            name='email'
            type='email'
            maxLength={100}
            required>
          </input>
        </label>
        <label>
          Salasana
          <input
            name='password'
            type='password'
            required>
          </input>
        </label>
        <button>Kirjaudu</button>
      </form>

      {error && <p role="alert">{error}</p>}

      <p>
        Ei vielä tiliä? {' '}
        <Link to="/register">Rekisteröidy</Link>
      </p>
    </section>
  )
}
