// src/context/AuthContext.tsx - Cleaned and improved
import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { api, User, Company, RegisterData } from '@/lib/api'
import { toast } from 'sonner'

interface AuthContextType {
  user: User | null
  company: Company | null
  loading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  register: (data: RegisterData) => Promise<void>
  checkAuth: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [company, setCompany] = useState<Company | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasInitialized, setHasInitialized] = useState(false)

  const clearAuthData = () => {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_data')
    localStorage.removeItem('company_data')
    setUser(null)
    setCompany(null)
  }

  const setAuthData = (token: string, userData: User, companyData: Company) => {
    localStorage.setItem('auth_token', token)
    localStorage.setItem('user_data', JSON.stringify(userData))
    localStorage.setItem('company_data', JSON.stringify(companyData))
    setUser(userData)
    setCompany(companyData)
  }

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const userData = localStorage.getItem('user_data')
      const companyData = localStorage.getItem('company_data')
      
      if (!token || !userData || !companyData) {
        clearAuthData()
        setLoading(false)
        setHasInitialized(true)
        return
      }

      // Parse stored data
      let parsedUser: User, parsedCompany: Company
      try {
        parsedUser = JSON.parse(userData)
        parsedCompany = JSON.parse(companyData)
      } catch (parseError) {
        clearAuthData()
        setLoading(false)
        setHasInitialized(true)
        return
      }
      
      // Set user immediately from localStorage - no API verification
      setUser(parsedUser)
      setCompany(parsedCompany)
      
    } catch (error) {
      clearAuthData()
    } finally {
      setLoading(false)
      setHasInitialized(true)
    }
  }

  const login = async (email: string, password: string) => {
    try {
      // Get CSRF cookie
      await api.auth.getCsrfCookie()
      
      // Login request
      const response = await api.auth.login({ email, password })
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Login failed')
      }
      
      const { token, user: userData, company: companyData } = response.data.data
      
      // Store auth data
      setAuthData(token, userData, companyData)
      
    } catch (error: any) {
      clearAuthData()
      throw error
    }
  }

  const register = async (data: RegisterData) => {
    try {
      // Get CSRF cookie
      await api.auth.getCsrfCookie()
      
      // Registration request
      const response = await api.auth.register(data)
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Registration failed')
      }
      
      const { token, user: userData, company: companyData } = response.data.data
      
      // Store auth data
      setAuthData(token, userData, companyData)
      
    } catch (error: any) {
      clearAuthData()
      throw error
    }
  }

  const logout = async () => {
    try {
      if (user) {
        await api.auth.logout()
      }
    } catch (error) {
      // Ignore logout API errors
    } finally {
      clearAuthData()
      toast.success('Logged out successfully', {
        description: 'You have been signed out of your account.',
        duration: 3000,
      })
    }
  }

  // Initialize auth check only once
  useEffect(() => {
    if (!hasInitialized) {
      checkAuth()
    }
  }, [hasInitialized])

  const value: AuthContextType = {
    user,
    company,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    register,
    checkAuth,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Export types for use in other components
export type { User, Company, RegisterData }