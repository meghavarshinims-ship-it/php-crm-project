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
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CommonTable,
  CustomFooter,
} from '@/components/common-table/CommonTable'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination'
import TableToolbar from './HomeDesignsTable/TableToolbar'

export interface HomeDesigns {
  id: string
  HomeDesignName: string
  community: string
  homeDesign: string
  status: string
}

export interface DataTableProps {
  columns: ColumnDef<HomeDesigns, any>[]
  data: HomeDesigns[]
}

export const sampleHomes: HomeDesigns[] = [
  {
    id: '1',
    HomeDesignName: 'Aspen',
    community: 'Greenwood Estates',
    homeDesign: 'Modern',
    status: 'active',
  },
  {
    id: '2',
    HomeDesignName: 'Cedar',
    community: 'Lakeside Villas',
    homeDesign: 'Traditional',
    status: 'inactive',
  },
  {
    id: '3',
    HomeDesignName: 'Birch',
    community: 'Sunset Ridge',
    homeDesign: 'Contemporary',
    status: 'active',
  },
  {
    id: '4',
    HomeDesignName: 'Maple',
    community: 'Hilltop Heights',
    homeDesign: 'Colonial',
    status: 'inactive',
  },
  {
    id: '5',
    HomeDesignName: 'Oakwood',
    community: 'Riverbend',
    homeDesign: 'Ranch',
    status: 'active',
  },
]

export function HomesTableSkeleton() {
  return (
    <Card className='w-full rounded-xl bg-white shadow-sm'>
      <CardContent className='space-y-4 p-6'>
        {/* Table header skeleton */}
        <div className='mb-4 flex justify-between'>
          <Skeleton className='h-6 w-32' />
          <Skeleton className='h-6 w-24' />
        </div>

        {/* Table rows skeleton */}
        <div className='space-y-3'>
          {[...Array(5)].map((_, i) => (
            <div key={i} className='grid grid-cols-5 items-center gap-4'>
              <Skeleton className='h-5 w-20' /> {/* id */}
              <Skeleton className='h-5 w-28' /> {/* modelName */}
              <Skeleton className='h-5 w-28' /> {/* community */}
              <Skeleton className='h-5 w-24' /> {/* homeDesign */}
              <Skeleton className='h-5 w-20' /> {/* status */}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function HomeDesignsTable({ columns, data }: DataTableProps) {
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
      <Card className='w-full rounded-xl py-[-1px] shadow-sm'>
        <CardContent className='p-0'>
          <TableToolbar />
          {sampleHomes.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-4'>
              <p className='mt-2 text-sm'>No data found.</p>
            </div>
          ) : (
            <CommonTable<HomeDesigns> columns={columns} data={sampleHomes} />
          )}
        </CardContent>
      </Card>
      {sampleHomes.length > 0 && (
        <DataTableNewPagination
          table={table}
          children={<CustomFooter />}
          moduleName='homedesigns'
        />
      )}
    </>
  )
}
