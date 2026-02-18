import { create } from 'zustand'

interface BrandingState {
  logo: string | null
  favicon: string | null
  isProfileUpdated: boolean
  setLogo: (logo: string | null) => void
  setFavicon: (favicon: string | null) => void
  setIsProfileUpdated: (isProfileUpdated: any) => void
}

export const useBrandingStore = create<BrandingState>((set) => ({
  logo: localStorage.getItem('business_logo'),
  favicon: localStorage.getItem('business_favicon'),
  isProfileUpdated: false,
  setLogo: (logo) => set({ logo }),
  setFavicon: (favicon) => set({ favicon }),
  setIsProfileUpdated: (isProfileUpdated: any) => set({isProfileUpdated})
}))
