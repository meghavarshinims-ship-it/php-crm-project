import { ColumnDef } from '@tanstack/react-table';
import { CustomField, Folder } from '../types/custom-fields.types';
import { Button } from '@/components/ui/button';
import { Copy, MoreVertical, PencilLine, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { usePermissionStore } from '@/stores/permissionStore';

export const customFieldsColumns: ColumnDef<CustomField>[] = [
    {
        accessorKey: 'field_name',
        header: 'Field Name',
        cell: ({ row }) => (
            <div className="font-medium">{row.original.fields.label}</div>
        ),
    },
    {
        accessorKey: 'object',
        header: 'Object',
        cell: ({ row }) => (
            <div className="capitalize">{row.original.custom_folder.type}</div>
        ),
    },
    {
        accessorKey: 'folder',
        header: 'Folder',
        cell: ({ row }) => {
            let label: any = "";
            const folder = row.original.custom_folder;
            const permission = usePermissionStore(state => state.industryType)
            if (folder.fields.hasOwnProperty("labels")) {
                if (permission === "homeBuilder") {
                    label = folder?.fields?.labels?.homeBuilder;
                } else {
                    label = folder?.fields?.labels?.default;
                }
            } else {
                label = folder.fields.label
            }
            return (
            <div className="flex items-center gap-2">
                {folder ? (
                    <>
                        <span className="text-gray-600">📁</span>
                        <span>{label}</span>
                    </>
                ) : (
                    <span className="text-gray-400">-</span>
                )}
            </div>
        )},
    },
    {
        accessorKey: 'unique_key',
        header: 'Unique Key',
        cell: ({ row }) => (
            <div className="flex items-center gap-2">
                <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                    {row.original.custom_folder.key}
                </code>
                <Button
                    variant="ghost"
                    size="sm"
                    data-no-rowclick
                    onClick={(e) => {
                        e.stopPropagation();
                        navigator.clipboard.writeText(row.original.custom_folder.key);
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
        header: 'Created On',
        cell: ({ row }) => (
            <div className="text-sm text-gray-500">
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
            header: 'Folder Name',
            cell: ({ row }) => {
                const folder = row.original;
                // Handle both label and labels (for homeBuilder)
                const label = folder.fields.label ||
                    folder.fields.labels?.default ||
                    folder.fields.labels?.homeBuilder ||
                    folder.key;

                return (
                    <div className="font-medium">{label}</div>
                );
            },
        },
        {
            accessorKey: 'type',
            header: 'Object',
            cell: ({ row }) => (
                <div className="capitalize">{row.original.type}</div>
            ),
        },
        {
            accessorKey: 'fields_count',
            header: 'Fields',
            cell: ({ row }) => (
                <div>{row.original.custom_folder_fields_count || 0}</div>
            ),
        },
        {
            accessorKey: 'created_at',
            header: 'Created On',
            cell: ({ row }) => (
                <div className="text-sm text-gray-500">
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