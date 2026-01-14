import { create } from 'zustand';

interface EditFieldState {
    editingField: any | null; // Using any for now to be flexible with complex field structure
    open: boolean;
    setEditingField: (field: any | null) => void;
    setOpen: (open: boolean) => void;
}

export const useEditFieldStore = create<EditFieldState>((set) => ({
    editingField: null,
    open: false,
    setEditingField: (field) => set({ editingField: field }),
    setOpen: (open) => set({ open }),
}));
