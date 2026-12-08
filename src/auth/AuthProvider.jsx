import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../api";

const authContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const data = await api('/auth/me')
      setUser(data.user)
      return data.user
    } catch (error) {
      if (error.status === 401) {
        setUser(null)
        return null
      }
      throw error
    }
  }, [])

  useEffect(() => {
    checkSession()
    .catch(console.error)
    .finally(() => setLoading(false))
  }, [checkSession])

  async function login(email, password) {
    const data = await api('/auth/login',
       { 
        method: 'POST',
        body: JSON.stringify({ email, password }) 
    });

    setUser(data.user);
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
  }
async function deleteAccount() {
    await api('/users/me', { method: 'DELETE' })
    setUser(null)
}
async function changeUsername(username) {
    const data = await api('/users/me/username', {
        method: 'PATCH',
        body: JSON.stringify({ username })
    })

    setUser(data.user)
}

async function changePassword(currentPassword, newPassword) {
    await api('/users/me/password', {
        method: 'PATCH',
        body: JSON.stringify({
            currentPassword,
            newPassword
        })
    })
    setUser(null)
}
  return (
    <authContext.Provider value={{ user, loading, login, logout, checkSession, deleteAccount,changeUsername,changePassword }}>
      {children}
    </authContext.Provider>
  );
}

export function useAuth() { 
  return useContext(authContext); 
}
