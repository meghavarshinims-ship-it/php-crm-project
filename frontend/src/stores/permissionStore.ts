import { create } from 'zustand'

interface Permission {
    industryType: string,
    permissions: string[],
    role: any,
    setRole: (role: any) => void
    setPermissions: (permissions: string[]) => void
    setIndustryType: (industryType: string) => void
}


import { persist } from 'zustand/middleware'
export const usePermissionStore = create<Permission>()(
  persist(
    (set) => ({
      industryType: '',
      permissions: [],
      role: {},
      setPermissions: (permissions) => set({ permissions }),
      setIndustryType: (industryType) => set({ industryType }),
      setRole: (role) => set({ role }),
    }),
    {
      name: 'permission-store',
    }
  )
)
