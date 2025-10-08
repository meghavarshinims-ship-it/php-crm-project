import { create } from 'zustand'

interface Permission {
    industryType: string,
    permissions: string[],
    setPermissions: (permissions: string[]) => void
    setIndustryType: (industryType: string) => void
}

export const usePermissionStore = create<Permission>((set) => ({
  industryType: '',
  permissions: [],
  setPermissions: (permissions) => set(() => ({ permissions })),
  setIndustryType: (industryType) => set(() => ({ industryType }))
}))