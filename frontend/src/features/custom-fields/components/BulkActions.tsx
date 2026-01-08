import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Trash2, FolderInput, Download, ChevronDown } from 'lucide-react';
import { useCustomFieldMutations } from '../hooks/useCustomFieldMutations';
import { exportFieldsToCSV, downloadCSV } from '../utils/custom-fields.utils';
import { CustomField } from '../types/custom-fields.types';
import { useTranslation } from 'react-i18next';

interface BulkActionsProps {
    selectedFields: CustomField[];
    onSelectionClear: () => void;
    onMoveToFolder?: (folderId: string) => void;
}

export function BulkActions({
    selectedFields,
    onSelectionClear,
    onMoveToFolder
}: BulkActionsProps) {
    const { t } = useTranslation();
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const { remove } = useCustomFieldMutations();

    const handleBulkDelete = async () => {
        try {
            await Promise.all(
                selectedFields.map(field => remove.mutateAsync(field.id))
            );
            onSelectionClear();
            setShowDeleteConfirm(false);
        } catch (error) {
            // Error handled by mutation
        }
    };

    const handleExport = () => {
        const csv = exportFieldsToCSV(selectedFields);
        downloadCSV(csv, `custom-fields-${Date.now()}.csv`);
    };

    if (selectedFields.length === 0) {
        return null;
    }

    return (
        <>
            <div className="flex items-center gap-2 p-4 bg-blue-50 border-b border-blue-200">
                <span className="text-sm font-medium text-blue-900">
                    {t('custom_fields.bulk_actions.selected', { count: selectedFields.length })}
                </span>

                <div className="flex-1" />

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm">
                            {t('custom_fields.bulk_actions.bulk_actions')}
                            <ChevronDown className="ml-2 h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {onMoveToFolder && (
                            <DropdownMenuItem onClick={() => onMoveToFolder('folder-1')}>
                                <FolderInput className="mr-2 h-4 w-4" />
                                {t('custom_fields.bulk_actions.move_to_folder')}
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={handleExport}>
                            <Download className="mr-2 h-4 w-4" />
                            {t('custom_fields.bulk_actions.export_selected')}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={() => setShowDeleteConfirm(true)}
                            className="text-red-600"
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            {t('custom_fields.bulk_actions.delete_selected')}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onSelectionClear}
                >
                    {t('custom_fields.bulk_actions.clear_selection')}
                </Button>
            </div>

            <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('custom_fields.bulk_actions.delete_confirm_title', { count: selectedFields.length })}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('custom_fields.bulk_actions.delete_confirm_description', { count: selectedFields.length })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t('custom_fields.dialog.cancel')}</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleBulkDelete}
                            className="bg-red-500 hover:bg-red-600"
                        >
                            {t('custom_fields.dialog.delete')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}