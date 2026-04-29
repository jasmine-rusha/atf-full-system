import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authAPI } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('atf_user')
    const token  = localStorage.getItem('atf_token')
    if (stored && token) {
      setUser(JSON.parse(stored))
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (username, password) => {
    const res = await authAPI.login(username, password)
    const { access_token, user: u } = res.data
    localStorage.setItem('atf_token', access_token)
    localStorage.setItem('atf_user',  JSON.stringify(u))
    setUser(u)
    return u
  }, [])

  const demoLogin = useCallback(async () => {
    const res = await authAPI.demoLogin()
    const { access_token, user: u } = res.data
    localStorage.setItem('atf_token', access_token)
    localStorage.setItem('atf_user',  JSON.stringify(u))
    setUser(u)
    return u
  }, [])

  const register = useCallback(async (data) => {
    return authAPI.register(data)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('atf_token')
    localStorage.removeItem('atf_user')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, demoLogin, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
