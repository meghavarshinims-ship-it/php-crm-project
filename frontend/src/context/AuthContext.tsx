import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { api, User, Company, RegisterData } from '@/lib/api'
import { toast } from '@/lib/toast-utils'
import { usePermissionStore } from '@/stores/permissionStore'
import i18n from '@/i18n'

interface AuthContextType {
  user: User | null
  company: Company | null
  loading: boolean
  isAuthenticated: boolean
  tenantIdentifier: string | null
  login: (email: string, password: string, remember_me?: boolean) => Promise<void>
  logout: () => Promise<void>
  register: (data: RegisterData) => Promise<void>
  checkAuth: () => Promise<void>
  updateUser: (userData: Partial<User>) => void
  updateCompany: (companyData: Partial<Company>) => void
  updateUserPermissions: (newPermissions: any, newRole?: any) => void
  updateUserLanguage: (newLang: string) => void
  verifyMagicSession: (token: string, tenantId?: string) => Promise<void>
  loginDirectly: (token: string, userData: User, companyData: Company) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [company, setCompany] = useState<Company | null>(null)
  const [tenantIdentifier, setTenantIdentifier] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasInitialized, setHasInitialized] = useState(false)
  const setIndustryType = usePermissionStore((state) => state.setIndustryType)
  const setPermissions = usePermissionStore((state) => state.setPermissions)
  const setRole = usePermissionStore((state) => state.setRole)

  const clearAuthData = () => {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_data')
    localStorage.removeItem('company_data')
    localStorage.removeItem('tenant_identifier')
    localStorage.removeItem('user_display_name')
    localStorage.removeItem('profile_picture')
    localStorage.removeItem('companyLogo')
    localStorage.removeItem('i18nextLng')
    localStorage.removeItem('user_timezone')
    localStorage.removeItem('company_timezone')
    localStorage.removeItem('current_time_zone_name')
    localStorage.removeItem('country_code')
    i18n.changeLanguage('en')
    setUser(null)
    setCompany(null)
    setTenantIdentifier(null)
  }

  const setAuthData = (token: string, userData: User, companyData: Company) => {
    // Get identifier from company data returned by API
    const identifier = companyData.identifier
    localStorage.setItem('auth_token', token)
    localStorage.setItem('user_data', JSON.stringify(userData))
    localStorage.setItem('company_data', JSON.stringify(companyData))
    localStorage.setItem('tenant_identifier', identifier)
    if (userData.timezone) localStorage.setItem('user_timezone', userData.timezone)
    if (companyData.timezone) localStorage.setItem('company_timezone', companyData.timezone)
    if (userData.current_time_zone_name) localStorage.setItem('current_time_zone_name', userData.current_time_zone_name)
    localStorage.setItem('country_code', (userData.country_code && userData.country_code !== 'Unknown') ? userData.country_code : 'in')
    setUser(userData)
    setCompany(companyData)
    setTenantIdentifier(identifier)
    setIndustryType(companyData.crm_type)
    setPermissions(userData.permissions)
    setRole(userData.role)
    if (userData.preferred_language) {
      i18n.changeLanguage(userData.preferred_language)
    }
  }

  const updateUser = (userData: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null
      const updated = { ...prev, ...userData }
      localStorage.setItem('user_data', JSON.stringify(updated))
      if (updated.timezone) localStorage.setItem('user_timezone', updated.timezone)
      if (updated.current_time_zone_name) localStorage.setItem('current_time_zone_name', updated.current_time_zone_name)
      localStorage.setItem('country_code', (updated.country_code && updated.country_code !== 'Unknown') ? updated.country_code : 'in')
      return updated
    })
  }

  const updateCompany = (companyData: Partial<Company>) => {
    setCompany((prev) => {
      if (!prev) return null
      const updated = { ...prev, ...companyData }
      localStorage.setItem('company_data', JSON.stringify(updated))
      if (updated.timezone) localStorage.setItem('company_timezone', updated.timezone)
      return updated
    })
  }

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      const userData = localStorage.getItem('user_data')
      const companyData = localStorage.getItem('company_data')
      const identifier = localStorage.getItem('tenant_identifier')

      if (!token || !userData || !companyData || !identifier) {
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

      setUser(parsedUser)
      setCompany(parsedCompany)
      // Use identifier from stored company data
      setTenantIdentifier(parsedCompany.identifier)
      setIndustryType(parsedCompany.crm_type)
      setPermissions(parsedUser.permissions)
      setRole(parsedUser.role)
      if (parsedUser.preferred_language) {
        i18n.changeLanguage(parsedUser.preferred_language)
      }
    } catch (error) {
      clearAuthData()
    } finally {
      setLoading(false)
      setHasInitialized(true)
    }
  }

  // Login without requiring identifier parameter
  const login = async (email: string, password: string, remember_me?: boolean) => {
    try {
      const response = await api.auth.login({ email, password, remember_me })
      const logo = response?.data?.data?.company?.logo
      if (logo && typeof logo === 'string') {
        localStorage.setItem('companyLogo', logo);
      } else {
        localStorage.removeItem('companyLogo')
      }
      if (!response.data.success) {
        throw new Error(response.data.message || 'Login failed')
      }
      const { token, user: userData, company: companyData } = response.data.data

      // Company data from API should contain the identifier
      if (!companyData.identifier) {
        throw new Error('Company identifier not found in response')
      }

      setAuthData(token, userData, companyData)
    } catch (error: any) {
      clearAuthData()
      throw error
    }
  }

  // Verify magic session
  const verifyMagicSession = async (token: string, tenantId?: string) => {

    try {
      setLoading(true)
      const response = await api.auth.getMagicSessionData(token, tenantId)
      if (!response.data.success) {
        throw new Error(response.data.message || 'Magic login failed')
      }
      const { user: userData, company: companyData } = response.data.data
      const validToken = response.data.data.token || token
      if (!companyData.identifier) {
        throw new Error('Company identifier not found in response')
      }
      setAuthData(validToken, userData, companyData)
      toast.success('Login successful!', {
        description: 'Redirecting to Contacts...',
        duration: 2000,
      })
    } catch (error: any) {
      clearAuthData()
      throw error
    } finally {
        setLoading(false)
    }
  }

  // Register without requiring identifier parameter
  const register = async (data: RegisterData) => {
    try {
      const response = await api.auth.register({ ...data })
      if (!response.data.success) {
        throw new Error(response.data.message || 'Registration failed')
      }
      const { token, user: userData, company: companyData } = response.data.data

      // Company data from API should contain the identifier
      if (!companyData.identifier) {
        throw new Error('Company identifier not found in response')
      }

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
    } catch (_) {
      // Ignore logout API errors
    } finally {
      clearAuthData()
      toast.success('Logged out successfully', {
        description: 'You have been signed out of your account.',
        duration: 3000,
      })
    }
  }

  const updateUserPermissions = (newPermissions: any, newRole?: any) => {
    setUser((prevUser) => {
      if (!prevUser) return prevUser
      const updatedUser = { ...prevUser, permissions: newPermissions, role: newRole ?? prevUser.role }
      localStorage.setItem('user_data', JSON.stringify(updatedUser))
      setPermissions(newPermissions)
      if (newRole) setRole(newRole)
      return updatedUser
    })
  }

  const updateUserLanguage = (newLang: string) => {
    setUser((prevUser) => {
      if (!prevUser) return prevUser
      const updatedUser = { ...prevUser, preferred_language: newLang }
      localStorage.setItem('user_data', JSON.stringify(updatedUser))
      return updatedUser
    })
  }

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
    tenantIdentifier,
    login,
    logout,
    register,
    checkAuth,
    updateUser,
    updateCompany,
    updateUserPermissions,
    updateUserLanguage,
    verifyMagicSession,
    loginDirectly: setAuthData // Expose internal setter for auto-login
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

export type { User, Company, RegisterData }