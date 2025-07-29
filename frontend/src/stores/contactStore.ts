import { create } from 'zustand'
import { Contact, FormattedContact } from '@/types/contact'

interface ContactState {
    contacts: any[]
    selectedFilters: { label: string, value: string[] } | null
    selectedContact: Contact | null,
    selectedStatus: string | null,
    selectedRows: FormattedContact[] | []
    tag: { name: string }
    selectedTags: { id: number, name: string }[]
    advancedFilters: {
        firstName: string
        lastName: string
        email: string
        phone: string
        logNotes: string
        realtor: string
    }
    setAdvancedFilters: (filters: { firstName: string, lastName: string, email: string, phone: string, logNotes: string, realtor: string }) => void
    setSelectedTags: (tags: { id: number, name: string }[]) => void
    setTag: (tag: { name: string }) => void
    setSelectedRows: (rows: FormattedContact[] | any[]) => void
    setSelectedStatus: (status: string | null) => void,
    setSelectedFilters: (filters: { label: string, value: string[] } | null) => void
    setContacts: (contacts: any[]) => void
    addContact: (contact: Contact) => void
    removeContact: (id: number) => void
    selectContact: (contact: Contact | null) => void
    resetContacts: () => void
}

export const useContactStore = create<ContactState>((set) => ({
    contacts: [],
    selectedFilters: null,
    selectedContact: null,
    selectedStatus: null,
    selectedRows: [],
    tag: { name: '' },
    selectedTags: [],
    advancedFilters: {
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        logNotes: '',
        realtor: '',
    },
    setAdvancedFilters: (filters) => set(() => ({ advancedFilters: filters })),
    setSelectedTags: (tags) => set(() => ({ selectedTags: tags })),
    setTag: (tag) => set(() => ({ tag })),
    setSelectedRows: (rows) => set(() => ({ selectedRows: rows })),
    setSelectedStatus: (status) => set(() => ({ selectedStatus: status })),
    setSelectedFilters: (filters) => set(() => ({ selectedFilters: filters })),
    setContacts: (contacts) => set(() => ({ contacts })),
    addContact: (contact) =>
        set((state) => ({ contacts: [...state.contacts, contact] })),
    removeContact: (id) =>
        set((state) => ({
            contacts: state.contacts.filter((c) => c.id !== id),
        })),
    selectContact: (contact) => set(() => ({ selectedContact: contact })),
    resetContacts: () =>
        set(() => ({ contacts: [], selectedContact: null })),
}))
