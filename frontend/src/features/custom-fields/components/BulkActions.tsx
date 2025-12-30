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
                    {selectedFields.length} field{selectedFields.length > 1 ? 's' : ''} selected
                </span>

                <div className="flex-1" />

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm">
                            Bulk Actions
                            <ChevronDown className="ml-2 h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {onMoveToFolder && (
                            <DropdownMenuItem onClick={() => onMoveToFolder('folder-1')}>
                                <FolderInput className="mr-2 h-4 w-4" />
                                Move to Folder
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={handleExport}>
                            <Download className="mr-2 h-4 w-4" />
                            Export Selected
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={() => setShowDeleteConfirm(true)}
                            className="text-red-600"
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Selected
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onSelectionClear}
                >
                    Clear Selection
                </Button>
            </div>

            <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete {selectedFields.length} field(s)?</AlertDialogTitle>
                        <AlertDialogDescription>
                            These fields will be moved to the Deleted Fields tab and can be restored later.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleBulkDelete}
                            className="bg-red-500 hover:bg-red-600"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}