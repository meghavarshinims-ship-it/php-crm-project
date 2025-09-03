import { create } from 'zustand'

interface OpportunitiesState {
    opportunities: any[]
    selectedPipeline: any
    isAnyThingChangedInOpportunities: boolean
    setSelectedPipeline: (pipeline: any) => void
    setOpportunities: (opportunities: any[]) => void
    setIsAnyThingChangedInOpportunities: (value: boolean) => void
}

export const useOpportunitiesStore = create<OpportunitiesState>()((set) => ({
    opportunities: [],
    selectedPipeline: null,
    setSelectedPipeline: (pipeline: any) => set({ selectedPipeline: pipeline }),
    isAnyThingChangedInOpportunities: false,
    setOpportunities: (opportunities: any[]) => set({ opportunities: opportunities }),
    setIsAnyThingChangedInOpportunities: (value: boolean) => set({ isAnyThingChangedInOpportunities: value }),
}))