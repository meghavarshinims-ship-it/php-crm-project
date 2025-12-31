import { create } from 'zustand';

interface CustomFieldsState {
    // Main Custom Fields List Tab
    activeListTab: 'all' | 'folders' | 'deleted';
    setActiveListTab: (tab: 'all' | 'folders' | 'deleted') => void;

    // Add Field Dialog Category Tab
    activeAddFieldTab: string;
    setActiveAddFieldTab: (tab: string) => void;
}

export const useCustomFieldsStore = create<CustomFieldsState>((set) => ({
    activeListTab: 'all',
    setActiveListTab: (tab) => set({ activeListTab: tab }),

    activeAddFieldTab: 'text_input',
    setActiveAddFieldTab: (tab) => set({ activeAddFieldTab: tab }),
}));
