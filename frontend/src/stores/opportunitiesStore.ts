import { create } from 'zustand'

interface OpportunitiesState {
    opportunities: any[]
    pipelineData: any[]
    selectedPipeline: any
    isAnyThingChangedInOpportunities: boolean
    searchedValue: any
    setSearchedValue: (value: any) => void
    setSelectedPipeline: (pipeline: any) => void
    setOpportunities: (opportunities: any[]) => void
    setPipelineData: (pipelineData: any[]) => void
    setIsAnyThingChangedInOpportunities: (value: boolean) => void
}

export const useOpportunitiesStore = create<OpportunitiesState>()((set) => ({
    opportunities: [],
    pipelineData: [],
    selectedPipeline: null,
    searchedValue: '',
    setSearchedValue: (value: any) => set({ searchedValue: value }),
    setSelectedPipeline: (pipeline: any) => set({ selectedPipeline: pipeline }),
    isAnyThingChangedInOpportunities: false,
    setOpportunities: (opportunities: any[]) => set({ opportunities: opportunities }),
    setPipelineData: (pipelineData: any[]) => set({ pipelineData: pipelineData }),
    setIsAnyThingChangedInOpportunities: (value: boolean) => set({ isAnyThingChangedInOpportunities: value }),
}))