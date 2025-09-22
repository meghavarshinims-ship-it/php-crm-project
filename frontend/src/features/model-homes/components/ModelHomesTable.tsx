// import { useState } from 'react'
// import {
//     ColumnDef,
//     ColumnFiltersState,
//     RowData,
//     SortingState,
//     VisibilityState,
//     getCoreRowModel,
//     getFacetedRowModel,
//     getFacetedUniqueValues,
//     getFilteredRowModel,
//     getPaginationRowModel,
//     getSortedRowModel,
//     useReactTable,
// } from '@tanstack/react-table'
// import { CommonTable, CustomFooter } from '@/components/common-table/CommonTable'
// import { Card, CardContent } from '@/components/ui/card'


// declare module '@tanstack/react-table' {
//     // eslint-disable-next-line @typescript-eslint/no-unused-vars
//     interface ColumnMeta<TData extends RowData, TValue> {
//         className: string
//     }
// }

// // interface DataTableProps {
// // //     columns: ColumnDef<User>[]
// // //     data: User[]
// // // }

// export function ModelHomesTable({ columns, data }: DataTableProps) {
//     const [rowSelection, setRowSelection] = useState({})
//     const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
//     const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
//     const [sorting, setSorting] = useState<SortingState>([])

//     const table = useReactTable({
//         data,
//         columns,
//         state: {
//             sorting,
//             columnVisibility,
//             rowSelection,
//             columnFilters,
//         },
//         enableRowSelection: true,
//         onRowSelectionChange: setRowSelection,
//         onSortingChange: setSorting,
//         onColumnFiltersChange: setColumnFilters,
//         onColumnVisibilityChange: setColumnVisibility,
//         getCoreRowModel: getCoreRowModel(),
//         getFilteredRowModel: getFilteredRowModel(),
//         getPaginationRowModel: getPaginationRowModel(),
//         getSortedRowModel: getSortedRowModel(),
//         getFacetedRowModel: getFacetedRowModel(),
//         getFacetedUniqueValues: getFacetedUniqueValues(),
//     })

//     return (
//         <>
//             <Card className="w-full rounded-xl shadow-sm py-[-1px]">
//                 <CardContent className="p-0">
//                     {/* <TableToolbar selectedRowsData={selectedRows} />
//                     {contactData.length === 0 ? ( */}
//                         <div className="flex flex-col items-center justify-center py-4">
//                             <p className="text-sm mt-2">No contacts found.</p>
//                         </div>
//                     {/* ) */}
//                         {/* : <CommonTable<Contact> columns={columns} data={contactData} />} */}
//                 </CardContent>
//                 {/* <ShowAllTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} tagsData={tagsData} />
//                 <DeleteConfirmDialog open={openDelete} setOpen={setOpenDelete} /> */}
//             </Card>
//             {/* {contactData.length > 0 && <DataTableNewPagination table={table} children={<CustomFooter />} />} */}
//         </>
//     )
// }
