import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { AuthContext } from './authContext'
import { createSessionManager } from './sessionManager'

const REFRESH_INTERVAL = 5 * 60 * 1000
const RETRY_INTERVAL = 30 * 1000
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchmove']

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const managerRef = useRef(null)
  if (!managerRef.current) {
    managerRef.current = createSessionManager(api, setUser)
  }
  const { checkSession, refreshSession, changeSession, clearSession } = managerRef.current

  useEffect(() => {
    checkSession()
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [checkSession])

  useEffect(() => {
    window.addEventListener('auth:unauthorized', clearSession)
    return () => window.removeEventListener('auth:unauthorized', clearSession)
  }, [clearSession])

  const userId = user?.id
  useEffect(() => {
    if (!userId) return

    let active = true
    let nextAttemptAt = 0
    let refreshing = false

    async function handleActivity(event) {
      if (!event.isTrusted || document.visibilityState !== 'visible') return
      if (!active || refreshing || Date.now() < nextAttemptAt) return

      refreshing = true
      try {
        const renewed = await refreshSession()
        if (active && renewed) nextAttemptAt = Date.now() + REFRESH_INTERVAL
      } catch {
        if (active) nextAttemptAt = Date.now() + RETRY_INTERVAL
      } finally {
        refreshing = false
      }
    }

    ACTIVITY_EVENTS.forEach(name => {
      window.addEventListener(name, handleActivity, { passive: true })
    })
    return () => {
      active = false
      ACTIVITY_EVENTS.forEach(name => {
        window.removeEventListener(name, handleActivity)
      })
    }
  }, [userId, refreshSession])

  function login(email, password) {
    return changeSession('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }, true)
  }

  function logout() {
    return changeSession('/auth/logout', { method: 'POST' })
  }

  function deleteAccount() {
    return changeSession('/users/me', { method: 'DELETE' })
  }

  function changeUsername(username) {
    return changeSession('/users/me/username', {
      method: 'PATCH',
      body: JSON.stringify({ username })
    }, true)
  }

  function changePassword(currentPassword, newPassword) {
    return changeSession('/users/me/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword })
    })
  }

  return (
    <AuthContext.Provider value={{
      user, loading, login, logout, checkSession,
      deleteAccount, changeUsername, changePassword
    }}>
      {children}
    </AuthContext.Provider>
  )
}
