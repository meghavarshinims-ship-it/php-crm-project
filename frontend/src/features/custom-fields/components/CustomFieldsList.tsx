import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { Search, FolderPlus, FolderInput, Trash2, RotateCcw, FolderOpen, LayoutGridIcon, History, Folder as FolderIcon, CirclePlus } from 'lucide-react';
import { useReactTable, getCoreRowModel } from '@tanstack/react-table';
import { cn } from '@/lib/utils';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { getCustomFieldsColumns, getFoldersColumns } from './columns';
import { AddFieldDialog } from './dialogs/AddFieldDialog';
import { AddFolderDialog } from './dialogs/AddFolderDialog';
import { EditFolderDialog } from './dialogs/EditFolderDialog';
import { useEditFieldStore } from '../store/edit-field.store';
import { EditFieldDialog } from './dialogs/EditFieldDialog';
import { CustomFieldsFilters, CustomField, Folder } from '../types/custom-fields.types';
import { debounce } from '../utils/custom-fields.utils';
import { toast } from 'sonner';
import { CommonTable } from '@/components/common-table/CommonTable';
import { EmptyState } from './EmptyState';
import { TableLoadingSkeleton } from './LoadingSkeleton';
import DataTableNewPagination from '@/components/common-table/pagination/DataTableNewPagination';
import { getCustomFields, getCustomFieldsMeta, getFolders, getFoldersMeta, getTrashedCustomFields, getTrashedCustomFieldsMeta } from '../api/custom-fields.api';
import { useFolderMutations } from '../hooks/useFolders';
import { useCustomFieldsStore } from '../store/custom-fields.store';
import { useCustomFieldMutations } from '../hooks/useCustomFieldMutations';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import i18n from '@/i18n';

const getLabel = (folder: Folder) => {
    return folder.fields.label ||
        folder.fields.labels?.homeBuilder ||
        folder.fields.labels?.default ||
        folder.key;
};

export function CustomFieldsList() {
    const { t } = useTranslation();
    const { activeListTab: activeTab, setActiveListTab: setActiveTab } = useCustomFieldsStore();
    const { setEditingField: setEditFieldStore, setOpen: setEditFieldOpen } = useEditFieldStore();
    const { bulkDelete, bulkRestore, bulkMove } = useCustomFieldMutations();
    const { remove: removeFolder } = useFolderMutations();

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [showAddFieldDialog, setShowAddFieldDialog] = useState(false);
    const [showAddFolderDialog, setShowAddFolderDialog] = useState(false);
    const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
    const [deletingFolder, setDeletingFolder] = useState<Folder | null>(null);
    const [selectedFieldIds, setSelectedFieldIds] = useState<string[]>([]);

    // ✅ NEW: Bulk operation confirmation states
    const [showBulkDeleteConfirmation, setShowBulkDeleteConfirmation] = useState(false);
    const [showBulkRestoreConfirmation, setShowBulkRestoreConfirmation] = useState(false);
    const [showBulkMoveDialog, setShowBulkMoveDialog] = useState(false);
    const [selectedMoveFolder, setSelectedMoveFolder] = useState<number | null>(null);

    const [fieldsData, setFieldsData] = useState<CustomField[]>([]);
    const [foldersData, setFoldersData] = useState<Folder[]>([]);

    // Folder Details View State
    const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
    const [folderFieldsData, setFolderFieldsData] = useState<CustomField[]>([]);
    const [folderFieldsPage, setFolderFieldsPage] = useState(1);
    const [restoringField, setRestoringField] = useState<CustomField | null>(null);

    const [isLoading, setIsLoading] = useState(false);

    const handlePageChange = (newPage: number) => {
        setPage(newPage);
        setIsLoading(true);
    };

    const handleFolderFieldsPageChange = (newPage: number) => {
        setFolderFieldsPage(newPage);
        setIsLoading(true);
    };

    const handleDataLoad = (setData: any) => (data: any) => {
        setData(data);
        setIsLoading(false);
    };

    const handleEditFolder = (folder: Folder) => {
        setEditingFolder(folder);
    };

    const handleDeleteFolder = (folder: Folder) => {
        setDeletingFolder(folder);
    };

    const handleFolderRowClick = (folder: Folder) => {
        setSelectedFolder(folder);
        setFolderFieldsPage(1);
        setIsLoading(true);
    };

    const handleBackToFolders = () => {
        setSelectedFolder(null);
        setFolderFieldsData([]);
        if (activeTab !== 'folders') {
            setActiveTab('folders');
            handlePageChange(1);
        }
    };

    const confirmDeleteFolder = async () => {
        if (!deletingFolder) return;
        try {
            await removeFolder.mutateAsync(deletingFolder.id);
            setDeletingFolder(null);
        } catch (error) {
            // handled by mutation
        }
    };

    const handleSingleRestore = (field: CustomField) => {
        setRestoringField(field);
    };

    const confirmSingleRestore = async () => {
        if (!restoringField) return;
        try {
            await bulkRestore.mutateAsync([restoringField.id]);
            setRestoringField(null);
            setSelectedFieldIds(prev => prev.filter(id => id !== restoringField.id));
        } catch (error) {
            // handled by mutation
        }
    };

    // ✅ UPDATED: Bulk Delete - Show confirmation dialog
    const handleBulkDeleteClick = () => {
        if (selectedFieldIds.length === 0) return;
        setShowBulkDeleteConfirmation(true);
    };

    // ✅ UPDATED: Confirm bulk delete with validation for non-deletable fields
    const confirmBulkDelete = async () => {
        if (selectedFieldIds.length === 0) return;

        try {
            // ✅ FIXED: Check if any selected fields are non-deletable using correct property
            const nonDeletableFields = fieldsData.filter(field =>
                selectedFieldIds.includes(field.id) && field.deletable === false
            );

            if (nonDeletableFields.length > 0) {
                // Show error and prevent deletion
                toast.error(t('custom_fields.messages.protected_fields_error', { count: nonDeletableFields.length }), { duration: 3000 });
                return;
            }

            // Proceed with deletion if all fields are deletable
            await bulkDelete.mutateAsync(selectedFieldIds);
            setSelectedFieldIds([]);
            setShowBulkDeleteConfirmation(false);
        } catch (error) {
            // handled by mutation
        }
    };

    // ✅ UPDATED: Show restore confirmation dialog
    const handleBulkRestoreClick = () => {
        if (selectedFieldIds.length === 0) return;
        setShowBulkRestoreConfirmation(true);
    };

    // ✅ UPDATED: Confirm bulk restore with proper payload
    const confirmBulkRestore = async () => {
        if (selectedFieldIds.length === 0) return;
        try {
            // Create the payload with the required structure
            await bulkRestore.mutateAsync(selectedFieldIds);
            setSelectedFieldIds([]);
            setShowBulkRestoreConfirmation(false);
        } catch (error) {
            // handled by mutation
        }
    };

    // ✅ UPDATED: Show move to folder dialog with folder loading
    const handleBulkMoveClick = () => {
        if (selectedFieldIds.length === 0) return;

        // Ensure folders are loaded before showing the dialog
        if (foldersData.length === 0) {
            setIsLoading(true);
            // Load folders for the move dialog
            getFolders(1, {}).then(data => {
                setFoldersData(data);
                setIsLoading(false);
                setShowBulkMoveDialog(true);
            }).catch(() => {
                setIsLoading(false);
                toast.error(t('custom_fields.messages.load_folders_failed'), { duration: 3000 });
            });
        } else {
            setShowBulkMoveDialog(true);
        }
    };

    // ✅ UPDATED: Confirm bulk move with proper payload structure
    const confirmBulkMove = async () => {
        if (selectedFieldIds.length === 0 || selectedMoveFolder === null) return;
        try {
            // Create the payload with the required structure
            const fieldsToMove = fieldsData.filter(field => selectedFieldIds.includes(field.id));
            const payload = fieldsToMove.map(field => ({
                id: field.id,
                custom_folder_id: field.folder_id ? parseInt(field.folder_id) : 0,
                key: field.key,
                label: field.fields.label || field.key,
                fields: {
                    label: field.fields.label || field.key,
                    input_type: field.field_type,
                    placeholder: field.placeholder || '',
                    required: field.is_required || false,
                    value: '',
                    industry_type: field.fields.industry_type || []
                },
                sort_order: field.sort_order || 0,
                deletable: field?.deletable !== false
            }));
            await bulkMove.mutateAsync({ fields: payload, folderId: selectedMoveFolder });
            setSelectedFieldIds([]);
            setShowBulkMoveDialog(false);
            setSelectedMoveFolder(null);
        } catch (error) {
            // handled by mutation
        }
    };

    // ✅ FIXED: Build filters based on active tab with correct search parameter
    const filters: CustomFieldsFilters = useMemo(() => ({
        label: search || undefined,
        tab: activeTab,
        lang: i18n.language
    }), [search, activeTab, i18n.language]);

    const folderFieldsFilters: CustomFieldsFilters = useMemo(() => ({
        custom_folder_id: selectedFolder?.id?.toString(),
        label: search || undefined,
        lang: i18n.language
    }), [selectedFolder, search, i18n.language]);

    // Debounced search handler
    const handleSearchChange = useMemo(
        () => debounce((value: string) => {
            setSearch(value);
            handlePageChange(1);
        }, 300),
        []
    );

    const onSearchInputChange = (value: string) => {
        setSearchInput(value);
        handleSearchChange(value);
    };

    // Create columns with selection state
    const customFieldsColumns = useMemo(
        () => getCustomFieldsColumns(
            selectedFieldIds,
            setSelectedFieldIds,
            fieldsData.map(f => f.id),
            t,
            activeTab === 'deleted' ? handleSingleRestore : undefined
        ),
        [selectedFieldIds, fieldsData, t, activeTab]
    );

    const foldersColumns = useMemo(
        () => getFoldersColumns(handleEditFolder, handleDeleteFolder, t),
        [t]
    );

    // Create minimal table instances for pagination
    const fieldsTable = useReactTable({
        data: fieldsData,
        columns: customFieldsColumns,
        getCoreRowModel: getCoreRowModel(),
    });

    const foldersTable = useReactTable({
        data: foldersData,
        columns: foldersColumns,
        getCoreRowModel: getCoreRowModel(),
    });

    const folderFieldsTable = useReactTable({
        data: folderFieldsData,
        columns: customFieldsColumns,
        getCoreRowModel: getCoreRowModel(),
    });

    const handleRowClick = (field: CustomField) => {
        if (activeTab !== "deleted") {
            setEditFieldStore(field);
            setEditFieldOpen(true);
        }
    };

    return (
        <div className="md:pl-3 pl-1 pr-0 px-6 sm:pr-3">
            {/* Breadcrumbs */}
            <Breadcrumb className="bg-[#F0F1FE] px-3 lg:px-5 py-3 rounded-[5px] mb-4">
                <BreadcrumbList className="flex-wrap">
                    <BreadcrumbItem>
                        <BreadcrumbLink
                            onClick={handleBackToFolders}
                            className="cursor-pointer hover:text-(--crm-btn-color)"
                        >
                            <div className="flex gap-2 items-center flex-shrink-0">
                                <LayoutGridIcon className="h-4 w-4" />
                                {t('custom_fields.table.object')}
                            </div>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    {selectedFolder && (
                        <>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <div className="flex gap-2 items-center text-(--crm-btn-color)">
                                    <FolderIcon className="h-4 w-4" />
                                    {getLabel(selectedFolder) || selectedFolder.key}
                                </div>
                            </BreadcrumbItem>
                        </>
                    )}
                    {activeTab === 'deleted' && (
                        <>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <div className="flex gap-2 items-center text-(--crm-btn-color)">
                                    <Trash2 className="h-4 w-4" />
                                    {t('custom_fields.tabs.deleted_fields')}
                                </div>
                            </BreadcrumbItem>
                        </>
                    )}
                </BreadcrumbList>
            </Breadcrumb>

            {/* Header / Tabs / Search Row */}
            <Tabs value={activeTab} onValueChange={(v) => {
                setActiveTab(v as any);
                setSearch('');
                setSearchInput('');
                handlePageChange(1);
                setSelectedFieldIds([]);
                setSelectedFolder(null);
                // Clear data to prevent flickering between tabs
                setFieldsData([]);
                setFolderFieldsData([]);
                setFoldersData([]);
            }} className="w-full">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between mb-2 gap-2">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                        {/* <TabsList className='flex gap-6 bg-transparent p-0 rounded-none shadow-none border-none'>
                            <TabsTrigger value="folders"
                                className="relative pb-2 text-base font-medium data-[state=active]:text-(--crm-btn-color) px-2 text-gray-600 
                                after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-[#5D5BD4] after:scale-x-0 
                                data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-white py-3"
                            >
                                {t('custom_fields.tabs.folders')}
                            </TabsTrigger>
                            <TabsTrigger value="all"
                                className="relative pb-2 text-base font-medium data-[state=active]:text-(--crm-btn-color) px-2 text-gray-600 
                                after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-[#5D5BD4] after:scale-x-0 
                                data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-white py-3"
                            >
                                {t('custom_fields.tabs.all_fields')}
                            </TabsTrigger>
                            <TabsTrigger value="deleted"
                                className="relative pb-2 text-base font-medium data-[state=active]:text-(--crm-btn-color) px-2 text-gray-600 
                            after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-[#5D5BD4] after:scale-x-0 
                            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-white py-3"
                            >
                                {t('custom_fields.tabs.deleted_fields')}
                            </TabsTrigger>
                        </TabsList> */}

                        {/* <div className="h-6 w-[1px] bg-gray-200 mx-1" /> */}

                        {/* Search */}
                        <div className="relative w-60">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder={t('custom_fields.search_placeholder')}
                                value={searchInput}
                                onChange={(e) => onSearchInputChange(e.target.value)}
                                className="pl-9 h-9 w-[240px]"
                            />
                        </div>

                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="secondary"
                                        size="icon"
                                        className={cn(
                                            'hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300 h-9 w-9 flex-shrink-0',
                                            activeTab === 'deleted' && 'bg-[#EEF0FE] border-[var(--crm-btn-color)] shadow-sm'
                                        )}
                                        onClick={() => {
                                            setActiveTab(activeTab === 'deleted' ? 'folders' : 'deleted');
                                            setSelectedFolder(null);
                                        }}
                                    >
                                        <History className={cn("h-4 w-4", activeTab === 'deleted' ? "text-(--crm-btn-color)" : "text-gray-500")} />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{activeTab === 'deleted' ? t('custom_fields.back_to_folders') : t('custom_fields.tabs.deleted_fields')}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

                        <div className="h-6 w-[1px] bg-gray-200" />

                        {/* Action Toolbar */}
                        <div className="flex items-center gap-2">
                            <TooltipProvider>
                                {(activeTab === 'all' || (activeTab === 'folders' && selectedFolder)) && (
                                    <>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="secondary"
                                                    size="icon"
                                                    className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300 h-9 w-9'
                                                    disabled={selectedFieldIds.length === 0}
                                                    onClick={handleBulkMoveClick}
                                                >
                                                    <FolderInput className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{t('custom_fields.bulk_actions.move_to_folder')}</p>
                                            </TooltipContent>
                                        </Tooltip>

                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="secondary"
                                                    size="icon"
                                                    className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300 h-9 w-9'
                                                    disabled={selectedFieldIds.length === 0}
                                                    onClick={handleBulkDeleteClick}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{t('custom_fields.bulk_actions.delete_selected')}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </>
                                )}

                                {activeTab === 'deleted' && (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                variant="secondary"
                                                size="icon"
                                                className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300 h-9 w-9'
                                                disabled={selectedFieldIds.length === 0}
                                                onClick={handleBulkRestoreClick}
                                            >
                                                <RotateCcw className="h-4 w-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t('custom_fields.restore_field')}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                )}
                            </TooltipProvider>
                        </div>
                    </div>

                    <div className="flex gap-2 ml-auto lg:ml-0">
                        <Button
                            variant="outline"
                            onClick={() => setShowAddFolderDialog(true)}
                            className="h-9"
                        >
                            <FolderPlus className="h-4 w-4" />
                            {t('custom_fields.add_folder')}
                        </Button>
                        <Button
                            onClick={() => setShowAddFieldDialog(true)}
                            className="h-9 bg-(--crm-btn-color) hover:bg-(--crm-btnHover-color)"
                        >
                            <CirclePlus className="h-4 w-4" />
                            {t('custom_fields.add_field')}
                        </Button>
                    </div>
                </div>


                {/* All Fields Tab */}
                <TabsContent value="all" className="space-y-4">
                    {isLoading ? (
                        <TableLoadingSkeleton />
                    ) : (
                        <CommonTable
                            columns={customFieldsColumns}
                            data={fieldsData}
                            onRowClick={handleRowClick}
                            emptyState={
                                <EmptyState
                                    type="fields"
                                    onAddField={() => setShowAddFieldDialog(true)}
                                />
                            }
                        />
                    )}

                    <DataTableNewPagination
                        table={fieldsTable}
                        page={page}
                        setPage={handlePageChange}
                        fetchMeta={async (f) => await getCustomFieldsMeta({ ...filters, ...f })}
                        fetchPage={async (p, f) => {
                            try {
                                return await getCustomFields(p, { ...filters, ...f });
                            } catch (e) {
                                setIsLoading(false);
                                throw e;
                            }
                        }}
                        onPageData={handleDataLoad(setFieldsData)}
                        moduleKey="custom-fields-all"
                        filters={filters}
                        enabled={activeTab === 'all'}
                    />
                </TabsContent>

                {/* Folders Tab */}
                <TabsContent value="folders" className="space-y-4">
                    {selectedFolder ? (
                        <>
                            {isLoading ? (
                                <TableLoadingSkeleton />
                            ) : (
                                <CommonTable
                                    columns={customFieldsColumns}
                                    data={folderFieldsData}
                                    onRowClick={handleRowClick}
                                    emptyState={
                                        <EmptyState
                                            type="fields"
                                            onAddField={() => setShowAddFieldDialog(true)}
                                        />
                                    }
                                />
                            )}

                            <DataTableNewPagination
                                table={folderFieldsTable}
                                page={folderFieldsPage}
                                setPage={handleFolderFieldsPageChange}
                                fetchMeta={async (f) => await getCustomFieldsMeta({ ...folderFieldsFilters, ...f })}
                                fetchPage={async (p, f) => {
                                    try {
                                        return await getCustomFields(p, { ...folderFieldsFilters, ...f });
                                    } catch (e) {
                                        setIsLoading(false);
                                        throw e;
                                    }
                                }}
                                onPageData={handleDataLoad(setFolderFieldsData)}
                                moduleKey={`custom-fields-folder-${selectedFolder.id}`}
                                filters={folderFieldsFilters}
                                enabled={activeTab === 'folders' && !!selectedFolder}
                            />
                        </>
                    ) : (
                        <>
                            {isLoading ? (
                                <TableLoadingSkeleton />
                            ) : (
                                <CommonTable
                                    columns={foldersColumns}
                                    data={foldersData}
                                    onRowClick={handleFolderRowClick}
                                    emptyState={
                                        <EmptyState
                                            type="folders"
                                            onAddFolder={() => setShowAddFolderDialog(true)}
                                        />
                                    }
                                />
                            )}

                            <DataTableNewPagination
                                table={foldersTable}
                                page={page}
                                setPage={handlePageChange}
                                fetchMeta={async (f) => await getFoldersMeta({ ...filters, ...f })}
                                fetchPage={async (p, f) => {
                                    try {
                                        return await getFolders(p, { ...filters, ...f });
                                    } catch (e) {
                                        setIsLoading(false);
                                        throw e;
                                    }
                                }}
                                onPageData={handleDataLoad(setFoldersData)}
                                moduleKey="custom-fields-folders"
                                filters={filters}
                                enabled={activeTab === 'folders' && !selectedFolder}
                            />
                        </>
                    )}
                </TabsContent>

                {/* Deleted Fields Tab */}
                <TabsContent value="deleted" className="space-y-4">
                    {isLoading ? (
                        <TableLoadingSkeleton />
                    ) : (
                        <CommonTable
                            columns={customFieldsColumns}
                            data={fieldsData}
                            onRowClick={handleRowClick}
                            emptyState={<EmptyState type="deleted" />}
                        />
                    )}

                    <DataTableNewPagination
                        table={fieldsTable}
                        page={page}
                        setPage={handlePageChange}
                        fetchMeta={async (f) => await getTrashedCustomFieldsMeta({ ...filters, ...f })}
                        fetchPage={async (p, f) => {
                            try {
                                return await getTrashedCustomFields(p, { ...filters, ...f });
                            } catch (e) {
                                setIsLoading(false);
                                throw e;
                            }
                        }}
                        onPageData={handleDataLoad(setFieldsData)}
                        moduleKey="custom-fields-deleted"
                        filters={filters}
                        enabled={activeTab === 'deleted'}
                    />
                </TabsContent>
            </Tabs>

            {/* ============================================ */}
            {/* Dialogs */}
            {/* ============================================ */}

            {/* Add Field Dialog */}
            <AddFieldDialog
                open={showAddFieldDialog}
                onOpenChange={setShowAddFieldDialog}
                selectedFolder={selectedFolder || undefined}
            />

            {/* Add Folder Dialog */}
            <AddFolderDialog
                open={showAddFolderDialog}
                onOpenChange={setShowAddFolderDialog}
            />

            {/* Edit Field Dialog */}
            <EditFieldDialog />

            {/* Edit Folder Dialog */}
            {editingFolder && (
                <EditFolderDialog
                    folder={editingFolder}
                    open={!!editingFolder}
                    onOpenChange={(open) => !open && setEditingFolder(null)}
                />
            )}

            {/* ✅ NEW: Bulk Delete Confirmation Dialog */}
            <AlertDialog open={showBulkDeleteConfirmation} onOpenChange={setShowBulkDeleteConfirmation}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('custom_fields.bulk_actions.delete_confirm_title', { count: selectedFieldIds.length })}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('custom_fields.bulk_actions.delete_confirm_description', { count: selectedFieldIds.length })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setShowBulkDeleteConfirmation(false)}>
                            {t('custom_fields.dialog.cancel')}
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmBulkDelete}
                            disabled={bulkDelete.isPending}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            {bulkDelete.isPending ? t('custom_fields.dialog.deleting') : t('custom_fields.delete_confirm.delete')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* ✅ NEW: Bulk Move to Folder Dialog */}
            <Dialog open={showBulkMoveDialog} onOpenChange={setShowBulkMoveDialog}>
                <DialogContent className="max-w-md bg-white">
                    <DialogHeader>
                        <DialogTitle>{t('custom_fields.bulk_actions.move_to_folder_title', { count: selectedFieldIds.length })}</DialogTitle>
                        <DialogDescription>
                            {t('custom_fields.bulk_actions.move_to_folder_description')}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-4">
                        <Label htmlFor="target-folder" className="mb-2 block">
                            {t('custom_fields.form.target_folder')}
                        </Label>
                        <Select
                            value={selectedMoveFolder?.toString()}
                            onValueChange={(value) => setSelectedMoveFolder(Number(value))}
                        >
                            <SelectTrigger id="target-folder" className='w-full'>
                                <SelectValue placeholder={t('custom_fields.form.target_folder_placeholder')} />
                            </SelectTrigger>
                            <SelectContent>
                                {foldersData.map((folder) => (
                                    <SelectItem key={folder.id} value={folder.id.toString()}>
                                        <div className="flex items-center gap-2">
                                            <FolderOpen className="h-4 w-4" />
                                            <span>{folder.fields.label || folder.key}</span>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setShowBulkMoveDialog(false);
                                setSelectedMoveFolder(null);
                            }}
                        >
                            {t('custom_fields.dialog.cancel')}
                        </Button>
                        <Button
                            onClick={confirmBulkMove}
                            disabled={!selectedMoveFolder || bulkMove.isPending}
                        >
                            {bulkMove.isPending ? t('custom_fields.dialog.moving') : t('custom_fields.dialog.move_fields')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ✅ NEW: Bulk Restore Confirmation Dialog */}
            <AlertDialog open={showBulkRestoreConfirmation} onOpenChange={setShowBulkRestoreConfirmation}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('custom_fields.bulk_actions.restore_confirm_title', { count: selectedFieldIds.length })}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('custom_fields.bulk_actions.restore_confirm_description', { count: selectedFieldIds.length })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setShowBulkRestoreConfirmation(false)}>
                            {t('custom_fields.dialog.cancel')}
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmBulkRestore}
                            disabled={bulkRestore.isPending}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            {bulkRestore.isPending ? t('custom_fields.dialog.restoring') : t('custom_fields.dialog.restore')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* ✅ NEW: Single Restore Confirmation Dialog */}
            <AlertDialog open={!!restoringField} onOpenChange={(open) => !open && setRestoringField(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('custom_fields.bulk_actions.restore_confirm_title', { count: 1 })}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('custom_fields.bulk_actions.restore_confirm_description', { count: 1 })}
                            {restoringField && (
                                <span className="block mt-2 font-medium text-black italic">
                                    "{restoringField.fields?.label || restoringField.key}"
                                </span>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setRestoringField(null)}>
                            {t('custom_fields.dialog.cancel')}
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmSingleRestore}
                            disabled={bulkRestore.isPending}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            {bulkRestore.isPending ? t('custom_fields.dialog.restoring') : t('custom_fields.dialog.restore')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Delete Folder Confirmation Dialog */}
            <AlertDialog open={!!deletingFolder} onOpenChange={(open) => !open && setDeletingFolder(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('custom_fields.delete_confirm.folder_title')}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('custom_fields.delete_confirm.folder_description', { name: deletingFolder?.fields?.label || deletingFolder?.key })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t('custom_fields.dialog.cancel')}</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmDeleteFolder}
                            disabled={removeFolder.isPending}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            {removeFolder.isPending ? t('custom_fields.dialog.deleting') : t('custom_fields.dialog.delete')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}