// src/features/custom-fields/components/EmptyState.tsx
import { Button } from '@/components/ui/button';
import { FileQuestion, FolderPlus, Plus } from 'lucide-react';

interface EmptyStateProps {
    type: 'fields' | 'folders' | 'deleted';
    onAddField?: () => void;
    onAddFolder?: () => void;
}

export function EmptyState({ type, onAddField, onAddFolder }: EmptyStateProps) {
    if (type === 'fields') {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <div className="rounded-full bg-gray-100 p-6 mb-4">
                    <FileQuestion className="h-12 w-12 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No Custom Fields Found
                </h3>
                <p className="text-sm text-gray-500 mb-6 text-center sm:max-w-lg max-w-md text-wrap">
                    Create your first custom field to start collecting additional information
                    from your contacts, opportunities, and more.
                </p>
                {onAddField && (
                    <Button onClick={onAddField}>
                        <Plus className="h-4 w-4 mr-2" />
                        Create Custom Field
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
                    No Folders Found
                </h3>
                <p className="text-sm text-gray-500 mb-6 text-center sm:max-w-lg max-w-md text-wrap">
                    Create folders to organize your custom fields into logical groups.
                </p>
                {onAddFolder && (
                    <Button onClick={onAddFolder} variant="outline">
                        <FolderPlus className="h-4 w-4 mr-2" />
                        Create Folder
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
                No Deleted Fields
            </h3>
            <p className="text-sm text-gray-500 text-center sm:max-w-lg max-w-md text-wrap">
                When you delete custom fields, they will appear here and can be restored.
            </p>
        </div>
    );
}