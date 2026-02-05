// src/features/custom-fields/components/EmptyState.tsx
import { Button } from '@/components/ui/button';
import { CirclePlus, FileQuestion, FolderPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface EmptyStateProps {
    type: 'fields' | 'folders' | 'deleted';
    onAddField?: () => void;
    onAddFolder?: () => void;
}

export function EmptyState({ type, onAddField, onAddFolder }: EmptyStateProps) {
    const { t } = useTranslation();

    if (type === 'fields') {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <div className="rounded-full bg-gray-100 p-6 mb-4">
                    <FileQuestion className="h-12 w-12 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {t('custom_fields.empty_state.no_fields')}
                </h3>
                <p className="text-sm text-gray-500 mb-6 text-center sm:max-w-lg max-w-md text-wrap">
                    {t('custom_fields.empty_state.no_fields_description')}
                </p>
                {onAddField && (
                    <Button onClick={onAddField}>
                        <CirclePlus className="h-4 w-4" />
                        {t('custom_fields.empty_state.create_field')}
                    </Button>
                )}
            </div>
        );
    }

    if (type === 'folders') {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <div className="rounded-full bg-gray-100 p-6 mb-4">
                    <FolderPlus className="h-12 w-12 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {t('custom_fields.empty_state.no_folders')}
                </h3>
                <p className="text-sm text-gray-500 mb-6 text-center sm:max-w-lg max-w-md text-wrap">
                    {t('custom_fields.empty_state.no_folders_description')}
                </p>
                {onAddFolder && (
                    <Button onClick={onAddFolder} variant="outline">
                        <FolderPlus className="h-4 w-4" />
                        {t('custom_fields.empty_state.create_folder')}
                    </Button>
                )}
            </div>
        );
    }

    // type === 'deleted'
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <div className="rounded-full bg-gray-100 p-6 mb-4">
                <FileQuestion className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {t('custom_fields.empty_state.no_deleted')}
            </h3>
            <p className="text-sm text-gray-500 text-center sm:max-w-lg max-w-md text-wrap">
                {t('custom_fields.empty_state.no_deleted_description')}
            </p>
        </div>
    );
}