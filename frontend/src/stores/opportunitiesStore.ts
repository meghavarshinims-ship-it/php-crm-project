import { create } from 'zustand'

interface OpportunitiesState {
    opportunities: any[]
    setOpportunities: (opportunities: any[]) => void
}

export const useOpportunitiesStore = create<OpportunitiesState>()((set) => ({
    opportunities: [],
    setOpportunities: (opportunities: any[]) => set({ opportunities: opportunities }),
}))