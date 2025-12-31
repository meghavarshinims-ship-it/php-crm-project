import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    createCustomField,
    updateCustomField,
    deleteCustomField,
    restoreCustomField,
    bulkDeleteCustomFields,
    bulkRestoreCustomFields,
    bulkMoveCustomFields,
} from '../api/custom-fields.api';
import { UpdateFieldDto, CreateFolderFieldDto } from '../types/custom-fields.types';
import { toast } from 'sonner'; // or your toast library

export const useCustomFieldMutations = () => {
    const queryClient = useQueryClient();

    const create = useMutation({
        mutationFn: (data: CreateFolderFieldDto) => createCustomField(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success('Field created successfully', { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to create field', { duration: 3000 });
        },
    });

    const update = useMutation({
        mutationFn: (data: UpdateFieldDto) => updateCustomField(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success('Field updated successfully');
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to update field', { duration: 3000 });
        },
    });

    const remove = useMutation({
        mutationFn: (id: string) => deleteCustomField(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success('Field deleted successfully', { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to delete field', { duration: 3000 });
        },
    });

    const restore = useMutation({
        mutationFn: (id: string) => restoreCustomField(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success('Field restored successfully', { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to restore field', { duration: 3000 });
        },
    });

    // Bulk operations
    const bulkDelete = useMutation({
        mutationFn: (ids: string[]) => bulkDeleteCustomFields(ids),
        onSuccess: (_, ids) => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success(`${ids.length} field(s) moved to trash successfully`, { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to delete fields', { duration: 3000 });
        },
    });

    const bulkRestore = useMutation({
        mutationFn: (ids: string[]) => bulkRestoreCustomFields(ids),
        onSuccess: (_, ids) => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success(`${ids.length} field(s) restored successfully`, { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to restore fields', { duration: 3000 });
        },
    });

    const bulkMove = useMutation({
        mutationFn: ({ ids, folderId }: { ids: string[], folderId: number }) =>
            bulkMoveCustomFields(ids, folderId),
        onSuccess: (_, { ids }) => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success(`${ids.length} field(s) moved successfully`, { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to move fields', { duration: 3000 });
        },
    });

    return {
        create,
        update,
        remove,
        restore,
        bulkDelete,
        bulkRestore,
        bulkMove,
    };
};