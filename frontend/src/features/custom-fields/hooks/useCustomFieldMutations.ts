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
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';

export const useCustomFieldMutations = () => {
    const queryClient = useQueryClient();
    const { t } = useTranslation();

    const invalidateCustomFieldsUi = () => {
        // Broad invalidation for all custom field related queries
        // This covers: 
        // 1. Hook-based queries: ['custom-fields', ...]
        // 2. DataTableNewPagination module keys: ['custom-fields-all', ...], ['custom-fields-folders', ...], ['custom-fields-deleted', ...]
        // 3. Dynamic folder-specific keys: ['custom-fields-folder-1', ...]
        queryClient.invalidateQueries({
            predicate: (query) => {
                const firstKey = query.queryKey[0];
                return typeof firstKey === 'string' && (
                    firstKey === 'custom-fields' ||
                    firstKey.startsWith('custom-fields-')
                );
            }
        });
    };

    const create = useMutation({
        mutationFn: (data: CreateFolderFieldDto) => createCustomField(data),
        onSuccess: () => {
            invalidateCustomFieldsUi();
            toast.success(t('custom_fields.messages.field_created'), { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || t('custom_fields.messages.create_failed'), { duration: 3000 });
        },
    });

    const update = useMutation({
        mutationFn: (data: UpdateFieldDto) => updateCustomField(data),
        onSuccess: () => {
            invalidateCustomFieldsUi();
            toast.success(t('custom_fields.messages.field_updated'), { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || t('custom_fields.messages.update_failed'), { duration: 3000 });
        },
    });

    const remove = useMutation({
        mutationFn: (id: string) => deleteCustomField(id),
        onSuccess: () => {
            invalidateCustomFieldsUi();
            toast.success(t('custom_fields.messages.field_deleted'), { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || t('custom_fields.messages.delete_failed'), { duration: 3000 });
        },
    });

    const restore = useMutation({
        mutationFn: (id: string) => restoreCustomField(id),
        onSuccess: () => {
            invalidateCustomFieldsUi();
            toast.success(t('custom_fields.messages.field_restored'), { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || t('custom_fields.messages.restore_failed'), { duration: 3000 });
        },
    });

    // Bulk operations
    const bulkDelete = useMutation({
        mutationFn: (ids: string[]) => bulkDeleteCustomFields(ids),
        onSuccess: (_, ids) => {
            invalidateCustomFieldsUi();
            toast.success(t('custom_fields.messages.bulk_delete_success', { count: ids.length }), { duration: 3000 });
        },
        onError: (error: any) => {
            const response = error.response?.data;
            toast.error(response?.message || t('custom_fields.messages.bulk_delete_failed'), { duration: 3000 });
        },
    });

    const bulkRestore = useMutation({
        mutationFn: (ids: string[]) => bulkRestoreCustomFields(ids),
        onSuccess: (_, ids) => {
            invalidateCustomFieldsUi();
            toast.success(t('custom_fields.messages.bulk_restore_success', { count: ids.length }), { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || t('custom_fields.messages.bulk_restore_failed'), { duration: 3000 });
        },
    });

    const bulkMove = useMutation({
        mutationFn: ({ fields, folderId }: {
            fields: {
                id: string;
                custom_folder_id: number;
                key: string;
                label: string;
                fields: {
                    label: string;
                    input_type: string;
                    placeholder?: string;
                    required?: boolean;
                    value?: string;
                    industry_type?: string[];
                };
                sort_order: number;
                deletable: boolean;
            }[],
            folderId: number
        }) => bulkMoveCustomFields(fields, folderId),
        onSuccess: (_, { fields }) => {
            invalidateCustomFieldsUi();
            toast.success(t('custom_fields.messages.bulk_move_success', { count: fields.length }), { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || t('custom_fields.messages.bulk_move_failed'), { duration: 3000 });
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