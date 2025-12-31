import { useState, useMemo } from 'react';
// import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Search, Plus, FolderPlus, ArrowLeft, FolderInput, Trash2, RotateCcw } from 'lucide-react';
import { useReactTable, getCoreRowModel } from '@tanstack/react-table';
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
import { getCustomFieldsColumns, getFoldersColumns } from './columns';
import { AddFieldDialog } from './dialogs/AddFieldDialog';
import { AddFolderDialog } from './dialogs/AddFolderDialog';
import { EditFolderDialog } from './dialogs/EditFolderDialog';
import { useEditFieldStore } from '../store/edit-field.store';
import { EditFieldDialog } from './dialogs/EditFieldDialog';
import { CustomFieldsFilters, CustomField, Folder } from '../types/custom-fields.types';
import { debounce } from '../utils/custom-fields.utils';
import { CommonTable } from '@/components/common-table/CommonTable';
import { EmptyState } from './EmptyState';
import { TableLoadingSkeleton } from './LoadingSkeleton';
import DataTableNewPagination from '@/components/common-table/pagination/DataTableNewPagination';
import { getCustomFields, getCustomFieldsMeta, getFolders, getFoldersMeta, getTrashedCustomFields, getTrashedCustomFieldsMeta } from '../api/custom-fields.api';
import { useFolderMutations } from '../hooks/useFolders';
import { useCustomFieldsStore } from '../store/custom-fields.store';
import { useCustomFieldMutations } from '../hooks/useCustomFieldMutations';

export function CustomFieldsList() {
    // const { t } = useTranslation();
    const { activeListTab: activeTab, setActiveListTab: setActiveTab } = useCustomFieldsStore();
    const { setEditingField: setEditFieldStore, setOpen: setEditFieldOpen } = useEditFieldStore();
    const { bulkDelete, bulkRestore, bulkMove } = useCustomFieldMutations();
    const { remove: removeFolder } = useFolderMutations();

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [showAddFieldDialog, setShowAddFieldDialog] = useState(false);
    const [showAddFolderDialog, setShowAddFolderDialog] = useState(false);
    // const [editingField, setEditingField] = useState<CustomField | null>(null); // Moved to store
    const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
    const [deletingFolder, setDeletingFolder] = useState<Folder | null>(null);
    const [selectedFieldIds, setSelectedFieldIds] = useState<string[]>([]);
    const [fieldsData, setFieldsData] = useState<CustomField[]>([]);
    const [foldersData, setFoldersData] = useState<Folder[]>([]);

    // Folder Details View State
    const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
    const [folderFieldsData, setFolderFieldsData] = useState<CustomField[]>([]);
    const [folderFieldsPage, setFolderFieldsPage] = useState(1);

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
        setIsLoading(true); // Trigger loading for the new view
        // The Pagination component will fetch data
    };

    const handleBackToFolders = () => {
        setSelectedFolder(null);
        setFolderFieldsData([]);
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

    // Bulk operation handlers
    const handleBulkDelete = async () => {
        if (selectedFieldIds.length === 0) return;
        try {
            await bulkDelete.mutateAsync(selectedFieldIds);
            setSelectedFieldIds([]);
        } catch (error) {
            // handled by mutation
        }
    };

    const handleBulkRestore = async () => {
        if (selectedFieldIds.length === 0) return;
        try {
            await bulkRestore.mutateAsync(selectedFieldIds);
            setSelectedFieldIds([]);
        } catch (error) {
            // handled by mutation
        }
    };

    const handleBulkMove = async (folderId: number) => {
        if (selectedFieldIds.length === 0) return;
        try {
            await bulkMove.mutateAsync({ ids: selectedFieldIds, folderId });
            setSelectedFieldIds([]);
        } catch (error) {
            // handled by mutation
        }
    };


    // Build filters based on active tab
    const filters: CustomFieldsFilters = useMemo(() => ({
        search: search || undefined,
        is_deleted: activeTab === 'deleted' ? true : undefined,
        tab: activeTab,
    }), [search, activeTab]);

    const folderFieldsFilters: CustomFieldsFilters = useMemo(() => ({
        folder_id: selectedFolder?.id?.toString(),
    }), [selectedFolder]);

    // Debounced search handler
    const handleSearchChange = useMemo(
        () => debounce((value: string) => {
            setSearch(value);
            handlePageChange(1);
        }, 300),
        []
    );

    // Create columns with selection state
    const customFieldsColumns = useMemo(
        () => getCustomFieldsColumns(
            selectedFieldIds,
            setSelectedFieldIds,
            fieldsData.map(f => f.id)
        ),
        [selectedFieldIds, fieldsData]
    );

    const foldersColumns = useMemo(
        () => getFoldersColumns(handleEditFolder, handleDeleteFolder),
        []
    );

    // Create minimal table instances for pagination (DataTableNewPagination requires table prop)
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
        setEditFieldStore(field);
        setEditFieldOpen(true);
    };

    // const handleExportAll = () => {
    //     const csv = exportFieldsToCSV(fieldsData);
    //     downloadCSV(csv, `custom-fields-${activeTab}-${Date.now()}.csv`);
    // };

    return (
        <div className="space-y-4 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <Tabs value={activeTab} onValueChange={(v) => {
                    setActiveTab(v as any);
                    handlePageChange(1);
                    setSelectedFieldIds([]);
                    setSelectedFolder(null);
                }}>
                    <TabsList className='flex gap-6 bg-transparent p-0 rounded-r-none rounded-l-none'>
                        <TabsTrigger value="all"
                            className="relative pb-2 text-base font-medium data-[state=active]:text-(--crm-btn-color) px-4 text-gray-600 
                            after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-[#5D5BD4] after:scale-x-0 
                            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-white py-3"
                        >
                            All Fields
                        </TabsTrigger>
                        <TabsTrigger value="folders"
                            className="relative pb-2 text-base font-medium data-[state=active]:text-(--crm-btn-color) px-4 text-gray-600 
                            after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-[#5D5BD4] after:scale-x-0 
                            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-white py-3"
                        >Folders</TabsTrigger>
                        <TabsTrigger value="deleted"
                            className="relative pb-2 text-base font-medium data-[state=active]:text-(--crm-btn-color) px-4 text-gray-600 
                        after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-[#5D5BD4] after:scale-x-0 
                        data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-white py-3"
                        >Deleted Fields</TabsTrigger>
                    </TabsList>

                </Tabs>
                <div className="flex gap-2">
                    {/* <Button
                        variant="outline"
                        onClick={handleExportAll}
                        disabled={fieldsData.length === 0}
                    >
                        <Download className="h-4 w-4 mr-2" />
                        Export
                    </Button> */}
                    <Button
                        variant="outline"
                        onClick={() => setShowAddFolderDialog(true)}
                    >
                        <FolderPlus className="h-4 w-4 mr-2" />
                        Add Folder
                    </Button>
                    <Button onClick={() => setShowAddFieldDialog(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Field
                    </Button>
                </div>
            </div>



            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={(v) => {
                setActiveTab(v as any);
                handlePageChange(1);
                setSelectedFieldIds([]);
                setSelectedFolder(null);
            }}>
                <div className="flex items-center justify-between">
                    {/* <TabsList>
                        <TabsTrigger value="all">
                            All Fields
                            {fieldsData.length > 0 && activeTab === 'all' && (
                                <span className="ml-2 px-2 py-0.5 text-xs bg-gray-200 rounded-full">
                                    {fieldsData.length}
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="folders">Folders</TabsTrigger>
                        <TabsTrigger value="deleted">Deleted Fields</TabsTrigger>
                    </TabsList> */}

                    {/* Search and Action Toolbar */}
                    <div className="flex items-center gap-2">
                        {/* Search */}
                        <div className="relative w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="Search fields..."
                                onChange={(e) => handleSearchChange(e.target.value)}
                                className="pl-9 h-9"
                            />
                        </div>

                        {/* Action Toolbar */}
                        <div className="flex items-center gap-2">
                            <TooltipProvider>
                                {activeTab === 'all' && (
                                    <>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="secondary"
                                                    size="icon"
                                                    className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300'
                                                    disabled={selectedFieldIds.length === 0}
                                                    onClick={() => {
                                                        handleBulkMove(0);
                                                        console.log('Move to folder clicked');
                                                    }}
                                                >
                                                    <FolderInput className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Move to folder</p>
                                            </TooltipContent>
                                        </Tooltip>

                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="secondary"
                                                    size="icon"
                                                    className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300'
                                                    disabled={selectedFieldIds.length === 0}
                                                    onClick={handleBulkDelete}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Delete fields</p>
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
                                                className='hover:bg-gray-300 hover:shadow bg-white border-[1.5px] border-gray-300'
                                                disabled={selectedFieldIds.length === 0}
                                                onClick={handleBulkRestore}
                                            >
                                                <RotateCcw className="h-4 w-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Restore fields</p>
                                        </TooltipContent>
                                    </Tooltip>
                                )}
                            </TooltipProvider>
                        </div>
                    </div>



                </div>

                {/* All Fields Tab */}
                <TabsContent value="all" className="space-y-4">
                    {
                        isLoading ? (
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
                        )
                    }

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
                        moduleKey="custom-fields"
                        filters={filters}
                    />
                </TabsContent >

                {/* Folders Tab */}
                < TabsContent value="folders" className="space-y-4" >
                    {
                        selectedFolder ? (
                            <>
                                <div className="flex items-center gap-2 mb-4">
                                    <Button variant="ghost" size="sm" onClick={handleBackToFolders}>
                                        <ArrowLeft className="h-4 w-4 mr-2" />
                                        Back to Folders
                                    </Button>
                                    <h2 className="text-lg font-semibold border-l pl-4 border-gray-300">
                                        {selectedFolder.fields.label || selectedFolder.key}
                                    </h2>
                                </div>

                                {
                                    isLoading ? (
                                        <TableLoadingSkeleton />
                                    ) : (
                                        <CommonTable
                                            columns={customFieldsColumns}
                                            data={folderFieldsData}
                                            onRowClick={handleRowClick} // Can edit fields inside folder
                                            emptyState={
                                                <EmptyState
                                                    type="fields"
                                                    onAddField={() => setShowAddFieldDialog(true)}
                                                />
                                            }
                                        />
                                    )
                                }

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
                                />
                            </>
                        )}
                </TabsContent >

                {/* Deleted Fields Tab */}
                < TabsContent value="deleted" className="space-y-4" >
                    {
                        isLoading ? (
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
                    />
                </TabsContent >
            </Tabs >

            {/* Dialogs */}
            < AddFieldDialog
                open={showAddFieldDialog}
                onOpenChange={setShowAddFieldDialog}
            />

            <AddFolderDialog
                open={showAddFolderDialog}
                onOpenChange={setShowAddFolderDialog}
            />

            {/* Edit Field Dialog (Controlled by store) */}
            <EditFieldDialog />

            {
                editingFolder && (
                    <EditFolderDialog
                        folder={editingFolder}
                        open={!!editingFolder}
                        onOpenChange={(open) => !open && setEditingFolder(null)}
                    />
                )
            }

            <AlertDialog open={!!deletingFolder} onOpenChange={(open) => !open && setDeletingFolder(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the folder
                            "{deletingFolder?.fields?.label || deletingFolder?.key}" and remove your data from our servers.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDeleteFolder} disabled={removeFolder.isPending} className="bg-red-600 hover:bg-red-700">
                            {removeFolder.isPending ? 'Deleting...' : 'Delete'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div >
    );
}