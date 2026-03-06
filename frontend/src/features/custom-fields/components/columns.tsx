import { ColumnDef } from '@tanstack/react-table';
import { CustomField, Folder } from '../types/custom-fields.types';
import { Button } from '@/components/ui/button';
import { Folder as FolderIcon, FolderOpen, LayoutGridIcon, MoreVertical, PencilLine, Trash2, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { usePermissionStore } from '@/stores/permissionStore';
import { Checkbox } from '@/components/ui/checkbox';
import { TFunction } from 'i18next';
import { Badge } from '@/components/ui/badge';

export const getCustomFieldsColumns = (
    selectedIds: string[],
    setSelectedIds: (ids: string[]) => void,
    allIds: string[],
    t: TFunction,
    onRestore?: (field: CustomField) => void
): ColumnDef<CustomField>[] => [
        {
            accessorKey: 'object',
            header: () => {
                const allSelected = allIds.length > 0 && allIds.every(id => selectedIds.includes(id));
                return (
                    <div className="flex items-center gap-3 pl-2">
                        <Checkbox
                            checked={allSelected}
                            onCheckedChange={(value) => {
                                if (value) {
                                    setSelectedIds(allIds);
                                } else {
                                    setSelectedIds([]);
                                }
                            }}
                            aria-label={t('custom_fields.table.select_all')}
                            className="mb-1 scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                        />
                        <span className='font-bold text-black'>{t('custom_fields.table.object')}</span>
                    </div>
                );
            },
            cell: ({ row }) => {
                const objectKey = row.original?.custom_folder?.type;
                const isSelected = selectedIds.includes(row.original.id);
                return (
                    <div className="flex items-center gap-3 pl-2">
                        <Checkbox
                            checked={isSelected}
                            onCheckedChange={(value) => {
                                if (value) {
                                    setSelectedIds([...selectedIds, row.original.id]);
                                } else {
                                    setSelectedIds(selectedIds.filter(id => id !== row.original.id));
                                }
                            }}
                            aria-label={t('custom_fields.table.select_row')}
                            onClick={(e) => e.stopPropagation()}
                            className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                        />
                        <div className="capitalize text-xs">{t(`custom_fields.objects.${objectKey}`, { defaultValue: objectKey })}</div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'field_name',
            header: () => <span className='font-bold text-black'>{t('custom_fields.table.field_name')}</span>,
            cell: ({ row }) => {
                // Check if field is deletable - use custom_folder.deletable as indicator
                const isDeletable = row.original?.deletable !== false;

                return (
                    <div className="flex items-center gap-3">
                        <div className="font-medium text-xs">{row.original.fields.label}</div>
                        {!isDeletable && (
                            <span className="text-xs text-gray-400 ml-2" title={t('custom_fields.messages.protected_fields_error', { count: 1 })}>
                                ({t('custom_fields.form.protected')})
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            accessorKey: 'folder',
            header: () => <span className='font-bold text-black'>{t('custom_fields.table.folder')}</span>,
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
            accessorKey: 'is_required',
            header: () => <span className='font-bold text-black'>{t('custom_fields.table.mandatory')}</span>,
            cell: ({ row }) => {
                const isRequired = row.original.fields?.required || row.original.is_required;
                return (
                    isRequired && (
                        <Badge className="bg-yellow-100/50 text-yellow-700 border-yellow-200 hover:bg-yellow-100/50 shadow-none">
                            {t('common.yes', { defaultValue: 'Yes' })}
                        </Badge>
                    )
                );
            },
        },
        // {
        //     accessorKey: 'unique_key',
        //     header: () => <span className='font-bold text-black'>{t('custom_fields.table.unique_key')}</span>,
        //     cell: ({ row }) => (
        //         <div className="flex items-center gap-2">
        //             <code className="text-xs bg-gray-100 px-2 py-1 rounded">
        //                 {row.original.key}
        //             </code>
        //             <Button
        //                 variant="ghost"
        //                 size="sm"
        //                 data-no-rowclick
        //                 onClick={(e) => {
        //                     e.stopPropagation();
        //                     navigator.clipboard.writeText(row.original.key);
        //                     toast.success(t('custom_fields.messages.unique_key_copied'));
        //                 }}
        //             >
        //                 <Copy className="h-4 w-4" />
        //             </Button>
        //         </div>
        //     ),
        // },
        {
            accessorKey: 'created_at',
            header: () => <span className='font-bold text-black'>{t('custom_fields.table.created_on')}</span>,
            cell: ({ row }) => {
                const date = new Date(row.original.created_at);
                const formatted = format(date, 'MMM d, yyyy hh:mm a');

                return (
                    <div className="text-xs text-gray-500">
                        {formatted.replace('AM', 'am').replace('PM', 'pm')}
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: () => onRestore ? <span className='font-bold text-black'>{t('custom_fields.bulk_actions.bulk_actions')}</span> : null,
            cell: ({ row }) => {
                if (!onRestore) return null;
                return (
                    <Popover>
                        <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button size="icon" variant="ghost">
                                <MoreVertical className="w-4 h-4" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[150px] h-auto p-0 right-0 absolute">
                            <div className="flex flex-col">
                                <Button
                                    className="flex gap-2 justify-start cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 bg-accent shadow-none border-none outline-none focus-visible:ring-0 active:scale-95 transition-transform"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onRestore(row.original);
                                    }}
                                >
                                    <RotateCcw className="w-5 h-5 text-muted-foreground" />
                                    <span className="text-sm text-muted-foreground font-medium text-start">{t('custom_fields.restore_field')}</span>
                                </Button>
                            </div>
                        </PopoverContent>
                    </Popover>
                );
            },
        },
    ];


export const getFoldersColumns = (
    onEdit: (folder: Folder) => void,
    onDelete: (folder: Folder) => void,
    t: TFunction
): ColumnDef<Folder>[] => [
        {
            accessorKey: 'type',
            header: () => <span className='font-bold text-black'>{t('custom_fields.table.object')}</span>,
            cell: ({ row }) => {
                const objectKey = row.original.type;
                return (
                    <div className='flex items-center gap-2'>
                        <span className="text-gray-600"><LayoutGridIcon className="h-4 w-4" /></span>
                        <div className="capitalize text-xs">{t(`custom_fields.objects.${objectKey}`, { defaultValue: objectKey })}</div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'fields.label',
            header: () => <span className='font-bold text-black'>{t('custom_fields.form.folder_name')}</span>,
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
                                <span className="text-gray-600"><FolderIcon className="h-4 w-4" /></span>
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
            accessorKey: 'fields_count',
            header: () => <span className='font-bold text-black'>{t('custom_fields.table.fields_count')}</span>,
            cell: ({ row }) => (
                <div className="text-xs">{row.original.custom_folder_fields_count || 0}</div>
            ),
        },
        {
            accessorKey: 'created_at',
            header: () => <span className='font-bold text-black'>{t('custom_fields.table.created_on')}</span>,
            cell: ({ row }) => {
                const date = new Date(row.original.created_at);
                const formatted = format(date, 'MMM d, yyyy hh:mm a');

                return (
                    <div className="text-xs text-gray-500">
                        {formatted.replace('AM', 'am').replace('PM', 'pm')}
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: () => <span className='font-bold text-black'>{t('custom_fields.bulk_actions.bulk_actions')}</span>,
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
                        {canEdit && (
                            <PopoverContent className="w-[150px] h-auto p-0 right-0 absolute">
                                <div className="flex flex-col">
                                    <Button
                                        className="flex gap-2 justify-start cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 bg-accent shadow-none border-none outline-none focus-visible:ring-0 active:scale-95 transition-transform"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onEdit(folder);
                                        }}
                                        disabled={!canEdit}
                                    >
                                        <PencilLine className="w-5 h-5 text-muted-foreground" />
                                        <span className="text-sm text-muted-foreground font-medium text-start">{t('common.edit', { defaultValue: 'Edit' })}</span>
                                    </Button>

                                    <Button
                                        className="flex gap-2 justify-start cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 bg-accent shadow-none border-none outline-none focus-visible:ring-0 active:scale-95 transition-transform"
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            onDelete(folder);
                                        }}
                                        disabled={!canDelete}
                                    >
                                        <Trash2 className="w-5 h-5 text-muted-foreground" />
                                        <span className="text-sm text-muted-foreground font-medium text-start">{t('common.delete', { defaultValue: 'Delete' })}</span>
                                    </Button>
                                </div>
                            </PopoverContent>
                        )}
                    </Popover>
                );
            },
        },
    ];