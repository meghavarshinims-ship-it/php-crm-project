import { useState } from 'react'
import {
    ColumnDef,
    ColumnFiltersState,
    SortingState,
    VisibilityState,
    getCoreRowModel,
    getFacetedRowModel,
    getFacetedUniqueValues,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from '@tanstack/react-table'
import { CommonTable, CustomFooter } from '@/components/common-table/CommonTable'
import { Card, CardContent } from '@/components/ui/card'
import TableToolbar from './ModelHomesTable/TableToolbar'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination'

export interface HomeModel {
    id: string
    modelName: string
    community: string
    homeDesign: string
    status: string
}

export interface DataTableProps {
    columns: ColumnDef<HomeModel, any>[]
    data: HomeModel[]
}

export const sampleHomes: HomeModel[] = [
    {
        id: "1",
        modelName: "Aspen",
        community: "Greenwood Estates",
        homeDesign: "Modern",
        status: "active",
    },
    {
        id: "2",
        modelName: "Cedar",
        community: "Lakeside Villas",
        homeDesign: "Traditional",
        status: "inactive",
    },
    {
        id: "3",
        modelName: "Birch",
        community: "Sunset Ridge",
        homeDesign: "Contemporary",
        status: "active",
    },
    {
        id: "4",
        modelName: "Maple",
        community: "Hilltop Heights",
        homeDesign: "Colonial",
        status: "inactive",
    },
    {
        id: "5",
        modelName: "Oakwood",
        community: "Riverbend",
        homeDesign: "Ranch",
        status: "active",
    },
]
import { Skeleton } from "@/components/ui/skeleton"

export function HomesTableSkeleton() {
    return (
        <Card className="w-full rounded-xl shadow-sm bg-white">
            <CardContent className="p-6 space-y-4">
                {/* Table header skeleton */}
                <div className="flex justify-between mb-4">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-6 w-24" />
                </div>

                {/* Table rows skeleton */}
                <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                        <div
                            key={i}
                            className="grid grid-cols-5 gap-4 items-center"
                        >
                            <Skeleton className="h-5 w-20" /> {/* id */}
                            <Skeleton className="h-5 w-28" /> {/* modelName */}
                            <Skeleton className="h-5 w-28" /> {/* community */}
                            <Skeleton className="h-5 w-24" /> {/* homeDesign */}
                            <Skeleton className="h-5 w-20" /> {/* status */}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}


export function ModelHomesTable({ columns, data }: DataTableProps) {
    const [rowSelection, setRowSelection] = useState({})
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
    const [sorting, setSorting] = useState<SortingState>([])
    // const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
    // const [isLoading, setIsLoading] = useState(false);

    const table = useReactTable({
        data,
        columns,
        state: {
            sorting,
            columnVisibility,
            rowSelection,
            columnFilters,
        },
        enableRowSelection: true,
        onRowSelectionChange: setRowSelection,
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        onColumnVisibilityChange: setColumnVisibility,
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFacetedRowModel: getFacetedRowModel(),
        getFacetedUniqueValues: getFacetedUniqueValues(),
    })

    // if (isLoading && !hasLoadedOnce) {
    //     return <ModelHomesTableSkeleton />;
    // }

    return (
        <>
            <Card className="w-full rounded-xl shadow-sm py-[-1px]">
                <CardContent className="p-0">
                    <TableToolbar />
                    {sampleHomes.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-4">
                            <p className="text-sm mt-2">No data found.</p>
                        </div>
                    )
                        : <CommonTable<HomeModel> columns={columns} data={sampleHomes} />}
                </CardContent>
            </Card>
            {sampleHomes.length > 0 && <DataTableNewPagination table={table} children={<CustomFooter />} moduleName='modelHomes' />}
        </>
    )
}
