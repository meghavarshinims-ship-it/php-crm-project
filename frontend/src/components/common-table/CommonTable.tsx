import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    getPaginationRowModel,
    flexRender,
    ColumnDef,
    RowData,
    SortingState,
    Table as TableType

} from '@tanstack/react-table'
import { useState } from 'react'
import {
    Table,
    TableHeader,
    TableBody,
    TableCell,
    TableRow,
} from '@/components/ui/table'
import { DataTablePagination } from './pagination/DataTablePagination'
import { Button } from '../ui/button'

interface CommonTableProps<TData extends RowData> {
    columns: ColumnDef<TData>[]
    data: TData[] | any[]
}


type CustomFooterProps<T> = {
    table: TableType<T>
}

function CustomFooter<T>({ table }: CustomFooterProps<T>) {
    const totalPages = table.getPageCount()
    const currentPage = table.getState().pagination.pageIndex + 1

    const pagesToShow = (currentPage: number, totalPages: number): (number | "...")[] => {
        if (!totalPages || isNaN(totalPages) || totalPages < 1) return []

        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1)
        }

        if (currentPage <= 3) {
            return [1, 2, 3, "...", totalPages - 2, totalPages - 1, totalPages]
        }

        if (currentPage >= totalPages - 2) {
            return [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
        }

        return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages]
    }

    return (
        <div className="flex items-center justify-between px-4 py-3 text-sm">
            <div className="space-x-1 hidden lg:flex items-center">
                {pagesToShow(currentPage, totalPages).map((page, idx) => (
                    <Button
                        key={idx}
                        variant="ghost"
                        size="sm"
                        disabled={page === "..."}
                        onClick={() =>
                            typeof page === "number" &&
                            table.setPageIndex(page - 1)
                        }
                        className={`rounded-md w-8 h-8 ${page === currentPage ? "bg-[#F8F8F8] text-black" : ""
                            }`}
                    >
                        {page}
                    </Button>
                ))}
            </div>
        </div>
    )
}


export function CommonTable<TData extends RowData>({
    columns,
    data,
}: CommonTableProps<TData>) {
    const [sorting, setSorting] = useState<SortingState>([])

    const table = useReactTable({
        data,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    })
    return (
        <div className="space-y-4">
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id} className="group h-[50px] hover:bg-[#E7EBF5] transition-colors duration-150">
                                {headerGroup.headers.map((header) => (
                                    <TableCell key={header.id} className={`${header.id === "name" && "sticky left-0 z-10 bg-white"} bg-[#F3F4F8] group-hover:bg-[#E7EBF5] transition-colors duration-150 will-change-transform`}>
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(header.column.columnDef.header, header.getContext())}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows.map((row) => (
                            <TableRow key={row.id} className="group h-[50px] hover:bg-[#E7EBF5] transition-colors duration-150">
                                {row.getVisibleCells().map((cell) => (
                                    <TableCell key={cell.id} className={`${cell.column.id === "name" && "sticky left-0 z-10 bg-white"} group-hover:bg-[#E7EBF5] transition-colors duration-150 will-change-transform`}>
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </TableCell>
                                    ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <DataTablePagination table={table} children={<CustomFooter table={table} />} />
        </div>
    )
}
