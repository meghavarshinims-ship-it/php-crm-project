import { create } from 'zustand'
import { Contact, FormattedContact, PaginationLink, PaginationMeta } from '@/types/contact'

interface ContactState {
    contacts: any[]
    selectedFilters: { label: string, value: string[] } | null
    selectedContact: Contact | null,
    selectedStatus: string | null,
    selectedRows: FormattedContact[] | []
    tag: { name: string }
    selectedTags: { id: number, name: string }[]
    advancedFilters: {
        first_name: string
        last_name: string
        email: string
        phone_no: string
        logNotes: string
        realtor: string
        owner: string
    }
    metaData: { meta: PaginationMeta, links: PaginationLink }
    page: number
    addAppointment: { contact_id: number, title: string, description: string, location: string, date: Date | undefined, time: string, meeting_link: string }
    isAnyThingChangedInContactDetails: boolean
    selectedWhatsAppTemplate: { id: number, name: string, preview_text: string, button_text: string, image: string, header: { type: string, text: string, image: string } }
    chatsLoading: boolean
    deleteSingleRow: number | null
    showWhatsAppChat: boolean
    searchedValue: string
    cursor: string | null
    offset: number
    limit: number
    setCursor: (cursor: string | null) => void
    setOffset: (offset: number | ((prev: number) => number)) => void
    setLimit: (limit: number) => void
    setSearchedValue: (value: string) => void
    setShowWhatsAppChat: (show: boolean) => void
    setDeleteSingleRow: (contactId: number | null) => void
    setChatsLoading: (loading: boolean) => void
    setSelectedWhatsAppTemplate: (template: { id: number, name: string, preview_text: string, button_text: string, image: string, header: { type: string, text: string, image: string } }) => void
    setIsAnyThingChangedInContactDetails: (value: boolean) => void
    setAddAppointment: (appointment: { contact_id: number, title: string, description: string, location: string, date: Date | undefined, time: string, meeting_link: string }) => void
    setPage: (page: number) => void
    setMetaData: (metaData: { meta: PaginationMeta, links: PaginationLink }) => void
    setAdvancedFilters: (filters: { first_name: string, last_name: string, email: string, phone_no: string, logNotes: string, realtor: string, owner: string }) => void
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
    resetState: () => void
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
        first_name: '',
        last_name: '',
        email: '',
        phone_no: '',
        logNotes: '',
        realtor: '',
        owner: '',
    },
    metaData: {
        meta: { current_page: 1, last_page: 1, per_page: 1, total: 1 }, links: {
            url: null,
            label: 'string',
            active: false
        }
    },
    page: 1,
    addAppointment: { contact_id: 0, title: '', description: '', location: '', date: new Date(), time: '', meeting_link: '' },
    isAnyThingChangedInContactDetails: false,
    selectedWhatsAppTemplate: { id: 0, name: '', preview_text: '', button_text: '', image: '', header: { type: '', text: '', image: '' } },
    chatsLoading: false,
    deleteSingleRow: null,
    showWhatsAppChat: false,
    searchedValue: '',
    cursor: null,
    offset: 0,
    limit: 25,
    setCursor: (cursor) => set(() => ({ cursor })),
    setOffset: (offset) => set((state) => ({
        offset: typeof offset === 'function' ? offset(state.offset) : offset
    })),
    setLimit: (limit) => set(() => ({ limit })),
    setSearchedValue: (value) => set(() => ({ searchedValue: value })),
    setShowWhatsAppChat: (show) => set(() => ({ showWhatsAppChat: show })),
    setDeleteSingleRow: (contactId) => set(() => ({ deleteSingleRow: contactId })),
    setChatsLoading: (loading) => set(() => ({ chatsLoading: loading })),
    setSelectedWhatsAppTemplate: (template) => set(() => ({ selectedWhatsAppTemplate: template })),
    setIsAnyThingChangedInContactDetails: (value) => set(() => ({ isAnyThingChangedInContactDetails: value })),
    setAddAppointment: (appointment) => set(() => ({ addAppointment: appointment })),
    setPage: (page) => set(() => ({ page })),
    setMetaData: (metaData) => set(() => ({ metaData })),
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
    resetState: () => set(() => ({
        selectedFilters: null,
        selectedStatus: null,
        searchedValue: '',
        cursor: null,
        offset: 0,
        advancedFilters: {
            first_name: '',
            last_name: '',
            email: '',
            phone_no: '',
            logNotes: '',
            realtor: '',
            owner: '',
        },
    })),
}))
