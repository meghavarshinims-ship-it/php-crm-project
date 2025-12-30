import { ColumnDef } from '@tanstack/react-table';
import { CustomField, Folder } from '../types/custom-fields.types';
import { Button } from '@/components/ui/button';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export const customFieldsColumns: ColumnDef<CustomField>[] = [
    {
        accessorKey: 'field_name',
        header: 'Field Name',
        cell: ({ row }) => (
            <div className="font-medium">{row.original.field_name}</div>
        ),
    },
    {
        accessorKey: 'object',
        header: 'Object',
        cell: ({ row }) => (
            <div className="capitalize">{row.original.object}</div>
        ),
    },
    {
        accessorKey: 'folder',
        header: 'Folder',
        cell: ({ row }) => (
            <div className="flex items-center gap-2">
                {row.original.folder ? (
                    <>
                        <span className="text-gray-600">📁</span>
                        <span>{row.original.folder.folder_name}</span>
                    </>
                ) : (
                    <span className="text-gray-400">-</span>
                )}
            </div>
        ),
    },
    {
        accessorKey: 'unique_key',
        header: 'Unique Key',
        cell: ({ row }) => (
            <div className="flex items-center gap-2">
                <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                    {row.original.unique_key}
                </code>
                <Button
                    variant="ghost"
                    size="sm"
                    data-no-rowclick
                    onClick={(e) => {
                        e.stopPropagation();
                        navigator.clipboard.writeText(row.original.unique_key);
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

export const foldersColumns: ColumnDef<Folder>[] = [
    {
        accessorKey: 'folder_name',
        header: 'Folder Name',
        cell: ({ row }) => (
            <div className="font-medium">{row.original.folder_name}</div>
        ),
    },
    {
        accessorKey: 'object',
        header: 'Object',
        cell: ({ row }) => (
            <div className="capitalize">{row.original.object}</div>
        ),
    },
    {
        accessorKey: 'fields_count',
        header: 'Fields',
        cell: ({ row }) => (
            <div className="text-center">{row.original.fields_count || 0}</div>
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