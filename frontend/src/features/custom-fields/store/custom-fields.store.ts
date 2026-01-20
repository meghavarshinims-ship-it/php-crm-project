import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface CustomFieldsState {
    // Main Custom Fields List Tab
    activeListTab: 'all' | 'folders' | 'deleted';
    setActiveListTab: (tab: 'all' | 'folders' | 'deleted') => void;

    // Add Field Dialog Category Tab
    activeAddFieldTab: string;
    setActiveAddFieldTab: (tab: string) => void;

    // Reset state
    reset: () => void;
}

const initialState = {
    activeListTab: 'folders' as const,
    activeAddFieldTab: 'text_input',
};

export const useCustomFieldsStore = create<CustomFieldsState>()(
    persist(
        (set) => ({
            ...initialState,
            setActiveListTab: (tab) => set({ activeListTab: tab }),
            setActiveAddFieldTab: (tab) => set({ activeAddFieldTab: tab }),
            reset: () => set(initialState),
        }),
        {
            name: 'custom-fields-store',
            storage: createJSONStorage(() => localStorage),
        }
    )
);
