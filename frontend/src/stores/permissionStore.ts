import { create } from 'zustand'

interface Permission {
    industryType: string,
    permissions: string[],
    setPermissions: (permissions: string[]) => void
    setIndustryType: (industryType: string) => void
}


import { persist } from 'zustand/middleware'
export const usePermissionStore = create<Permission>()(
  persist(
    (set) => ({
      industryType: '',
      permissions: [],
      setPermissions: (permissions) => set({ permissions }),
      setIndustryType: (industryType) => set({ industryType }),
    }),
    {
      name: 'permission-store', // 🗝 storage key name in localStorage
    }
  )
)
