import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    getFolders,
    getFoldersMeta,
    createFolder,
    updateFolder,
    deleteFolder,
} from '../api/custom-fields.api';
import { CustomFieldsFilters, CreateFolderDto, UpdateFolderDto } from '../types/custom-fields.types';
import { toast } from 'sonner';

export const useFolders = (page: number, filters?: CustomFieldsFilters) => {
    return useQuery({
        queryKey: ['custom-fields', 'folders', page, filters],
        queryFn: () => getFolders(page, filters),
        staleTime: 1000 * 30,
        refetchOnWindowFocus: false,
    });
};

export const useFoldersMeta = (filters?: CustomFieldsFilters) => {
    return useQuery({
        queryKey: ['custom-fields', 'folders', 'meta', filters],
        queryFn: () => getFoldersMeta(filters),
        staleTime: 1000 * 60 * 2,
        refetchOnWindowFocus: false,
    });
};

export const useFolderMutations = () => {
    const queryClient = useQueryClient();

    const create = useMutation({
        mutationFn: (data: CreateFolderDto) => createFolder(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields', 'folders'] });
            toast.success('Folder created successfully');
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to create folder');
        },
    });

    const update = useMutation({
        mutationFn: (data: UpdateFolderDto) => updateFolder(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields', 'folders'] });
            toast.success('Folder updated successfully');
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to update folder');
        },
    });

    const remove = useMutation({
        mutationFn: (id: string) => deleteFolder(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['custom-fields', 'folders'] });
            toast.success('Folder deleted successfully');
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to delete folder');
        },
    });

    return {
        create,
        update,
        remove,
    };
};