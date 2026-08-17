import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('pms_token')
    const stored = localStorage.getItem('pms_user')
    if (token && stored) {
      try {
        setUser(JSON.parse(stored))
      } catch {
        localStorage.removeItem('pms_token')
        localStorage.removeItem('pms_user')
      }
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (username, password) => {
    const res = await api.publicPost('/api/auth/login', { username, password })
    localStorage.setItem('pms_token', res.token)
    localStorage.setItem('pms_user', JSON.stringify(res.user))
    setUser(res.user)
    return res.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('pms_token')
    localStorage.removeItem('pms_user')
    setUser(null)
  }, [])

  const isAdmin = user?.role === 'admin'
  const isDoctor = user?.role === 'doctor'
  const isReceptionist = user?.role === 'receptionist'

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAdmin, isDoctor, isReceptionist }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
