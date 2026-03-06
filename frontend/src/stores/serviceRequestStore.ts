import { create } from 'zustand'

interface ServiceRequestState {
    searchValue: string
    cursor: string | null
    offset: number
    limit: number
    setSearchValue: (value: string) => void
    setCursor: (cursor: string | null) => void
    setOffset: (offset: number | ((prev: number) => number)) => void
    setLimit: (limit: number) => void
    resetState: () => void
}

export const useServiceRequestStore = create<ServiceRequestState>((set) => ({
    searchValue: '',
    cursor: null,
    offset: 0,
    limit: 25,
    setSearchValue: (value) => set(() => ({ searchValue: value })),
    setCursor: (cursor) => set(() => ({ cursor })),
    setOffset: (offset) => set((state) => ({
        offset: typeof offset === 'function' ? offset(state.offset) : offset
    })),
    setLimit: (limit) => set(() => ({ limit })),
    resetState: () => set(() => ({
        searchValue: '',
        cursor: null,
        offset: 0,
        limit: 25,
    })),
}))
