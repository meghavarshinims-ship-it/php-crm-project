import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    createCustomField,
    updateCustomField,
    deleteCustomField,
    restoreCustomField,
} from '../api/custom-fields.api';
import { CreateFieldDto, UpdateFieldDto } from '../types/custom-fields.types';
import { toast } from 'sonner'; // or your toast library

export const useCustomFieldMutations = () => {
    const queryClient = useQueryClient();

    const create = useMutation({
        mutationFn: (data: CreateFieldDto) => createCustomField(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success('Field created successfully');
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to create field');
        },
    });

    const update = useMutation({
        mutationFn: (data: UpdateFieldDto) => updateCustomField(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success('Field updated successfully');
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to update field');
        },
    });

    const remove = useMutation({
        mutationFn: (id: string) => deleteCustomField(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success('Field deleted successfully');
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to delete field');
        },
    });

    const restore = useMutation({
        mutationFn: (id: string) => restoreCustomField(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields'] });
            toast.success('Field restored successfully');
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to restore field');
        },
    });

    return {
        create,
        update,
        remove,
        restore,
    };
};