
import { createContext, useContext, useEffect, useState } from 'react'
import { request, login as apiLogin } from './client'
import { getToken, removeToken } from './token'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getToken())
  const [currentUser, setCurrentUser] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadCurrentUser() {
      if (!token) {
        setCurrentUser(null)
        setChecking(false)
        return
      }

      setChecking(true)

      try {
        const user = await request('/users/me')

        if (!cancelled) {
          setCurrentUser(user)
        }
      } catch (error) {
        if (!cancelled) {
          setCurrentUser(null)

          if (error.status === 401) {
            removeToken()
            setToken(null)
          }
        }
      } finally {
        if (!cancelled) {
          setChecking(false)
        }
      }
    }

    loadCurrentUser()

    return () => {
      cancelled = true
    }
  }, [token])

  async function login(username, password) {
    await apiLogin(username, password)
    setToken(getToken())
  }

  function logout() {
    removeToken()
    setToken(null)
    setCurrentUser(null)
  }

  return (
    <AuthContext.Provider
      value={{ token, currentUser, checking, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }

  return context
}
