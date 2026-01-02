import { ColumnDef } from '@tanstack/react-table';
import { CustomField, Folder } from '../types/custom-fields.types';
import { Button } from '@/components/ui/button';
import { Copy, FolderOpen, MoreVertical, PencilLine, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { usePermissionStore } from '@/stores/permissionStore';
import { Checkbox } from '@/components/ui/checkbox';

export const getCustomFieldsColumns = (
    selectedIds: string[],
    setSelectedIds: (ids: string[]) => void,
    allIds: string[]
): ColumnDef<CustomField>[] => [
        {
            accessorKey: 'field_name',
            header: () => {
                const allSelected = allIds.length > 0 && allIds.every(id => selectedIds.includes(id));
                const someSelected = !allSelected && allIds.some(id => selectedIds.includes(id));

                return (
                    <div className="flex items-center gap-3">
                        <Checkbox
                            checked={allSelected || (someSelected && "indeterminate")}
                            onCheckedChange={(value) => {
                                if (value) {
                                    setSelectedIds(allIds);
                                } else {
                                    setSelectedIds([]);
                                }
                            }}
                            aria-label="Select all"
                            className="mb-1 scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                        />
                        <span className='font-medium'>Field Name</span>
                    </div>
                );
            },
            cell: ({ row }) => {
                const isSelected = selectedIds.includes(row.original.id);
                // Check if field is deletable - use custom_folder.deletable as indicator
                const isDeletable = row.original?.deletable !== false;

                return (
                    <div className="flex items-center gap-3">
                        <Checkbox
                            checked={isSelected}
                            onCheckedChange={(value) => {
                                if (value) {
                                        setSelectedIds([...selectedIds, row.original.id]);
                                } else {
                                    setSelectedIds(selectedIds.filter(id => id !== row.original.id));
                                }
                            }}
                            aria-label="Select row"
                            onClick={(e) => e.stopPropagation()}
                            className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                        />
                        <div className="font-medium text-xs">{row.original.fields.label}</div>
                        {!isDeletable && (
                            <span className="text-xs text-gray-400 ml-2" title="This field cannot be deleted">
                                (Protected)
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            accessorKey: 'object',
            header: () => <span className='font-medium'>Object</span> ,
            cell: ({ row }) => (
                <div className="capitalize text-xs">{row.original?.custom_folder?.type}</div>
            ),
        },
        {
            accessorKey: 'folder',
            header: () => <span className='font-medium'>Folder</span> ,
            cell: ({ row }) => {
                let label: any = "";
                const folder = row?.original?.custom_folder;
                const permission = usePermissionStore(state => state.industryType)
                if (folder?.fields?.hasOwnProperty("labels")) {
                    if (permission === "homeBuilder") {
                        label = folder?.fields?.labels?.homeBuilder;
                    } else {
                        label = folder?.fields?.labels?.default;
                    }
                } else {
                    label = folder?.fields?.label
                }
                return (
                    <div className="flex items-center gap-2">
                        {folder ? (
                            <>
                                <span className="text-gray-600"><FolderOpen className="h-4 w-4" /></span>
                                <span className='text-xs'>{label}</span>
                            </>
                        ) : (
                            <span className="text-gray-400">-</span>
                        )}
                    </div>
                )
            },
        },
        {
            accessorKey: 'unique_key',
            header: () => <span className='font-medium'>Unique Key</span> ,
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                        {row.original.key}
                    </code>
                    <Button
                        variant="ghost"
                        size="sm"
                        data-no-rowclick
                        onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(row.original.key);
                            toast.success('Unique key copied to clipboard');
                        }}
                    >
                        <Copy className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
        {
            accessorKey: 'created_at',
            header: () => <span className='font-medium'>Created On</span> ,
            cell: ({ row }) => (
                <div className="text-xs text-gray-500">
                    {format(new Date(row.original.created_at), 'M/d/yyyy')} at{' '}
                    {format(new Date(row.original.created_at), 'h:mm a')}
                </div>
            ),
        },
    ];

// ✅ Updated folder columns to match your API structure
export const getFoldersColumns = (
    onEdit: (folder: Folder) => void,
    onDelete: (folder: Folder) => void
): ColumnDef<Folder>[] => [
        {
            accessorKey: 'fields.label',
            header: () => <span className='font-medium'>Folder Name</span> ,
            cell: ({ row }) => {
                let label: any = "";
                const folder = row?.original;
                const permission = usePermissionStore(state => state.industryType)
                if (folder?.fields?.hasOwnProperty("labels")) {
                    if (permission === "homeBuilder") {
                        label = folder?.fields?.labels?.homeBuilder;
                    } else {
                        label = folder?.fields?.labels?.default;
                    }
                } else {
                    label = folder?.fields?.label
                }
                return (
                    <div className="flex items-center gap-2">
                        {folder ? (
                            <>
                                <span className="text-gray-600"><FolderOpen className="h-4 w-4" /></span>
                                <span className='text-xs'>{label}</span>
                            </>
                        ) : (
                            <span className="text-gray-400">-</span>
                        )}
                    </div>
                )
            },
        },
        {
            accessorKey: 'type',
            header: () => <span className='font-medium'>Object</span> ,
            cell: ({ row }) => (
                <div className="capitalize text-xs">{row.original.type}</div>
            ),
        },
        {
            accessorKey: 'fields_count',
            header: () => <span className='font-medium'>Fields</span> ,
            cell: ({ row }) => (
                <div className="text-xs">{row.original.custom_folder_fields_count || 0}</div>
            ),
        },
        {
            accessorKey: 'created_at',
            header: () => <span className='font-medium'>Created On</span> ,
            cell: ({ row }) => (
                <div className="text-xs text-gray-500">
                    {format(new Date(row.original.created_at), 'M/d/yyyy')}
                </div>
            ),
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => {
                const folder = row.original;
                const canEdit = folder.deletable;
                const canDelete = folder.deletable;

                return (
                    <Popover>
                        <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button size="icon" variant="ghost">
                                <MoreVertical className="w-4 h-4" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[150px] h-auto p-0 right-0 absolute">
                            <div className="flex flex-col">
                                {/* {canEdit && ( */}
                                <Button
                                    className="flex gap-2 justify-start cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 bg-accent"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onEdit(folder);
                                    }}
                                    disabled={!canEdit}
                                >
                                    {/* <img src={EditIcon} alt="" className="w-5 h-5" /> */}
                                    <PencilLine className="w-5 h-5 text-muted-foreground" />
                                    <span className="text-sm text-muted-foreground font-medium text-start">Edit</span>
                                </Button>
                                {/* )} */}

                                {/* {canDelete && ( */}
                                <Button
                                    className="flex gap-2 justify-start cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 bg-accent"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onDelete(folder);
                                    }}
                                    disabled={!canDelete}
                                >
                                    <Trash2 className="w-5 h-5 text-muted-foreground" />
                                    <span className="text-sm text-muted-foreground font-medium text-start">Delete</span>
                                </Button>
                                {/* )} */}
                            </div>
                        </PopoverContent>
                    </Popover>
                );
            },
        },
    ];