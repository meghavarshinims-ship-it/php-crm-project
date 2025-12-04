import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface OpportunitiesState {
  opportunities: any[]
  pipelineData: any[]
  selectedPipeline: any
  isAnyThingChangedInOpportunities: boolean
  fetchingUpdatedTask: boolean
  searchedValue: any
  reorderedOpportunitiesTableHeaders: any
  viewValue: string
  tabsValue: string
  editOpportunityActiveTab: string
  setEditOpportunityActiveTab: (value: string) => void
  setTabsValue: (value: string) => void
  setViewValue: (value: string) => void
  setReorderedOpportunitiesTableHeaders: (value: any) => void
  setSearchedValue: (value: any) => void
  setSelectedPipeline: (pipeline: any) => void
  setOpportunities: (opportunities: any[]) => void
  setPipelineData: (pipelineData: any[]) => void
  setIsAnyThingChangedInOpportunities: (value: boolean) => void
  setFetchingUpdatedTask: (value: boolean) => void
  activeFilters: { [key: string]: string[] }  // ⭐ ADD THIS
  setActiveFilters: (filters: { [key: string]: string[] }) => void
}

export const useOpportunitiesStore = create<OpportunitiesState>()(
  persist(
    (set) => ({
      opportunities: [],
      pipelineData: [],
      selectedPipeline: null,
      searchedValue: '',
      reorderedOpportunitiesTableHeaders: [],
      isAnyThingChangedInOpportunities: false,
      viewValue: 'grid',
      tabsValue: 'opportunities',
      editOpportunityActiveTab: 'opportunity details',
      fetchingUpdatedTask: false,
      setFetchingUpdatedTask: (value: boolean) => set({ fetchingUpdatedTask: value }),
      setEditOpportunityActiveTab: (value: string) => set({ editOpportunityActiveTab: value }),
      setTabsValue: (value: string) => set({ tabsValue: value }),
      setViewValue: (value: string) => set({ viewValue: value }),
      setReorderedOpportunitiesTableHeaders: (value: any) =>
        set({ reorderedOpportunitiesTableHeaders: value }),
      setSearchedValue: (value: any) => set({ searchedValue: value }),
      setSelectedPipeline: (pipeline: any) => set({ selectedPipeline: pipeline }),
      setOpportunities: (opportunities: any[]) => set({ opportunities }),
      setPipelineData: (pipelineData: any[]) => set({ pipelineData }),
      setIsAnyThingChangedInOpportunities: (value: boolean) =>
        set({ isAnyThingChangedInOpportunities: value }),
      activeFilters: {},
      setActiveFilters: (filters) => set({ activeFilters: filters }),
    }),
    {
      name: 'opportunities-storage', // key in localStorage
      partialize: (state) => ({
        selectedPipeline: state.selectedPipeline, // persist only this
        // add more if you want, e.g. searchedValue, reorderedOpportunitiesTableHeaders
      }),
    }
  )
)
