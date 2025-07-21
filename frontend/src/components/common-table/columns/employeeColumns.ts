import { ColumnDef } from '@tanstack/react-table'
import { Employee } from '../types/tableTypes'

export const employeeColumns: ColumnDef<Employee>[] = [
    {
        accessorKey: 'name',
        header: 'Name',
    },
    {
        accessorKey: 'email',
        header: 'Email',
    },
    {
        accessorKey: 'role',
        header: 'Role',
    },
    {
        accessorKey: 'status',
        header: 'Status',
    },
]
