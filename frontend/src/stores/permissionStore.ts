import { create } from 'zustand'

interface Permission {
    industryType: string,
    setIndustryType: (industryType: string) => void
}

export const usePermissionStore = create<Permission>((set) => ({
  industryType: '',
  setIndustryType: (industryType) => set(() => ({ industryType }))
}))