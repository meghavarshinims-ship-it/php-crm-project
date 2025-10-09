import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    getPaginationRowModel,
    flexRender,
    ColumnDef,
    RowData,
    SortingState
} from '@tanstack/react-table'
import { useState } from 'react'
import {
    Table,
    TableHeader,
    TableBody,
    TableCell,
    TableRow,
} from '@/components/ui/table'
// import { DataTablePagination } from './pagination/DataTablePagination'
import { Button } from '../ui/button'
import { useContactStore } from '@/stores/contactStore'
import EditOpportunities from '@/features/opportunities/dialogs/EditOpportunities'
import { useNavigate } from '@tanstack/react-router'
import { useParams } from '@tanstack/react-router'
// import { DataTableNewPagination } from './pagination/DataTableNewPagination'

interface CommonTableProps<TData extends RowData> {
    columns: ColumnDef<TData>[]
    data: TData[] | any[]
    disableRowClick?: boolean;
    toggleRow?: any
}


// type CustomFooterProps<T> = {
//     table: TableType<T>
// }

// function CustomFooter<T>({ table }: CustomFooterProps<T>) {
// const totalPages = table.getPageCount()
// const currentPage = table.getState().pagination.pageIndex + 1
export function CustomFooter() {
    const globalPageState = useContactStore((state) => state.page)
    const metaData = useContactStore((state) => state.metaData)
    const setPage = useContactStore((state) => state.setPage)

    const pagesToShow = (page: number, totalPages: number): (number | "...")[] => {
        if (!totalPages || isNaN(totalPages) || totalPages < 1) return []

        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1)
        }

        if (page <= 3) {
            return [1, 2, 3, "...", totalPages - 2, totalPages - 1, totalPages]
        }

        if (page >= totalPages - 2) {
            return [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
        }

        return [1, "...", page - 1, page, page + 1, "...", totalPages]
    }

    return (
        <div className="flex items-center justify-between px-4 py-3 text-sm">
            <div className="space-x-1 hidden lg:flex items-center">
                {pagesToShow(globalPageState, metaData.meta.last_page).map((page, idx) => (
                    <Button
                        key={idx}
                        variant="ghost"
                        size="sm"
                        disabled={page === "..."}
                        onClick={() =>
                            typeof page === "number" &&
                            setPage(page)
                        }
                        className={`rounded-md w-8 h-8 ${page === globalPageState ? "bg-[var(--crm-btn-color)] text-black" : ""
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
    disableRowClick,
    toggleRow
}: CommonTableProps<TData>) {
    const [sorting, setSorting] = useState<SortingState>([])
    const [openEditDialog, setOpenEditDialog] = useState(false)
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false });


    const table = useReactTable({
        data,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    })

    const handleOpenEditDialog = (id: any, contact_id: any) => {
        // setOpenEditDialog(true)
        // router.history.replace(`/${identifier}/opportunities?id=${id}&contact_id=${contact_id}`);
        navigate({ to: `/${identifier}/opportunities/edit/opportunity?id=${id}&contact_id=${contact_id}` });
    }
    return (
        <div className="space-y-4">
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id} className="group h-[50px] hover:bg-[#E7EBF5] transition-colors duration-150">
                                {headerGroup.headers.map((header) => (
                                    <TableCell key={header.id} className={`${header.id === "name" || header.id === "Opportunity Name" && "sticky left-0 z-10 bg-white"} bg-[#F3F4F8] group-hover:bg-[#E7EBF5] transition-colors duration-150 will-change-transform`}>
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
                            <TableRow key={row.id}
                                // className="group h-[50px] hover:bg-[#E7EBF5] transition-colors duration-150 cursor-pointer"
                                className={`group h-[50px] hover:bg-[#E7EBF5] transition-colors duration-150 ${disableRowClick ? '' : 'cursor-pointer'
                                    }`}
                                onClick={() => {
                                    let value = row.getVisibleCells()[0].column.id;
                                    const hasEmployeeId = table?.options?.data?.some(obj => obj.hasOwnProperty('employeeId')) ?? false;
                                    const hasPrivateProfile = table?.options?.data?.some(obj => obj.hasOwnProperty('privateProfile')) ?? false;
                                    if (hasPrivateProfile) {
                                        value = "contacts"
                                    } else if (hasEmployeeId) {
                                        value = "employee"
                                    }

                                    switch (value) {
                                        case "Opportunity Name":
                                            handleOpenEditDialog(row.original.id, row.original.contact_id)
                                            break;
                                        case "contacts":
                                            const contact = row.original;
                                            toggleRow(contact);
                                            navigate({ to: `/${identifier}/contacts/edit/${contact.id}` });
                                            break;
                                        case "employee":
                                            const employee = row.original;
                                            navigate({ to: `/${identifier}/employees/edit/${employee.id}` });
                                            break;

                                        default:
                                            break;
                                    }
                                }
                                    // (event) => { event.stopPropagation(); row.getVisibleCells()[0].column.id === "Opportunity Name" ? handleOpenEditDialog(row.original.id, row.original.contact_id) : null }
                                }
                            >
                                {row.getVisibleCells().map((cell) => (
                                    <TableCell key={cell.id} className={`${cell.column.id === "name" || cell.column.id === "Opportunity Name" && "sticky left-0 z-10 bg-white"} group-hover:bg-[#E7EBF5] transition-colors duration-150 will-change-transform`}>
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            {/* <DataTablePagination table={table} children={<CustomFooter />} /> */}
            {/* <DataTableNewPagination table={table} children={<CustomFooter />} /> */}
            {table.getRowModel().rows[0]?.getVisibleCells()[0]?.column?.id === "Opportunity Name" && <EditOpportunities open={openEditDialog} setOpen={setOpenEditDialog} />}
        </div>
    )
}
