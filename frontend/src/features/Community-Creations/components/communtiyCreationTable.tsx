import { useEffect, useState } from 'react'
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
import { getAllCommunity } from '@/api/Community'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CommonTable,
  CustomFooter,
} from '@/components/common-table/CommonTable'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination'
import TableToolbar from './communityCreationTable/TableToolbar'

export interface CommunityModel {
  id: string
  communityName: string
  Code: string
  region: string
  price: string
  status: string
}

export interface DataTableProps {
  columns: ColumnDef<CommunityModel, any>[]
  data: CommunityModel[]
}
export const sampleHomes: CommunityModel[] = [
    {
        id: "1",
        communityName: "Aspen",
        Code: "Greenwood Estates",
        region: "Salt Lake",
        price: "$200,000",
        status: "Active",
    },
    {
        id: "2",
        communityName: "Cedar",
        Code:"Lakeside Villas",
         region: "Salt Lake",
        price: "$500,000",
        status: "Inactive",
    },
    {
        id: "3",
        communityName: "Birch",
        Code:"Sunset Ridge",
         region: "Salt Lake",
        price: "$400,000",
        status: "Active",
    },
    {
        id: "4",
        communityName: "Maple",
        Code:"Hilltop Heights",
       region: "Salt Lake",
        price: "$400,000",
        status: "Inactive",
    },
    {
        id: "5",
        communityName: "Oakwood",
        Code:"Riverbend",
         region: "Salt Lake",
        price: "$350,000",
        status: "Active",   
    },
]
import { Skeleton } from "@/components/ui/skeleton"
import TableToolbar from './communityCreationTable/TableToolbar'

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
              <Skeleton className='h-5 w-28' /> {/* communityName */}
              <Skeleton className='h-5 w-28' /> {/* community */}
              <Skeleton className='h-5 w-24' /> {/* region */}
              <Skeleton className='h-5 w-20' /> {/* status */}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function CommunityCreationsTable({
  columns,
}: {
  columns: ColumnDef<CommunityModel, any>[]
}) {
  const [data, setData] = useState<CommunityModel[]>([])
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

  // ✅ Fetch API data
  useEffect(() => {
    getAllCommunity().then((res) => {

      // 🔁 Map API response to expected format (adjust keys as needed)
      const formatted: CommunityModel[] = res.map((item: any) => ({
        id: item.id.toString(),
        communityName: item.name || '', 
        Code: item.code || '', 
        region: item?.region?.name || '', 
        price: item.starting_price || '', 
        status: item.status.status || '',
      }))

      setData(formatted)
    //   setIsLoading(false)
    })
  }, [])

  // if (isLoading && !hasLoadedOnce) {
  //     return <ModelHomesTableSkeleton />;
  // }

  return (
    <>
      <Card className='w-full rounded-xl py-[-1px] shadow-sm'>
        <CardContent className='p-0'>
          <TableToolbar />
          {data.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-4'>
              <p className='mt-2 text-sm'>No data found.</p>
            </div>
          ) : (
            <CommonTable<CommunityModel> columns={columns} data={data} />
          )}
        </CardContent>
      </Card>
      {data.length > 0 && (
        <DataTableNewPagination
          table={table}
          children={<CustomFooter />}
          moduleName='modelHomes'
        />
      )}
    </>
  )
}
