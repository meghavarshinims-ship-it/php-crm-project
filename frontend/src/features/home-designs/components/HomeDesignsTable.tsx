import { useState, useEffect, useRef } from 'react'
import {
  ColumnDef,
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
} from '@tanstack/react-table'
import { toast } from 'sonner'
import { getHomeDesignList } from '@/api/HomeDesign'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CommonTable,
  CustomFooter,
} from '@/components/common-table/CommonTable'
import { HomeDesigns } from '@/components/common-table/columns/HomeDesignsColumns'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination'
import TableToolbar from './HomeDesignsTable/TableToolbar'

interface Filters {
  search: string
  community: string
  story: string
  status: string
  page: number
}

// Props type
type HomeDesignsTableProps = {
  columns: ColumnDef<HomeDesigns, any>[]
  data?: HomeDesigns[] // optional override data
  onRefresh?: (refreshFn: () => Promise<void>) => void // parent can capture refresh
}

// Full-page skeleton that covers toolbar + table + pagination
export function FullPageSkeleton() {
  return (
    <div className='absolute inset-0 z-50 flex flex-col gap-4 bg-white p-6'>
      <Skeleton className='h-10 w-1/3 rounded-md' /> {/* Toolbar */}
      {[...Array(5)].map((_, i) => (
        <div key={i} className='grid grid-cols-5 items-center gap-4'>
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
        </div>
      ))}
      <Skeleton className='mt-4 h-10 w-1/4 rounded-md' /> {/* Pagination */}
    </div>
  )
}

export function HomeDesignsTable({
  columns,
  data,
  onRefresh,
}: HomeDesignsTableProps) {
  const [homeDesigns, setHomeDesigns] = useState<HomeDesigns[]>(data ?? [])
  const [isLoading, setIsLoading] = useState(true)
  const [filters, setFilters] = useState<Filters>({
    search: '',
    community: '',
    story: '',
    status: '',
    page: 1,
  })

  const isInitialMount = useRef(true)
  const fetchTimeout = useRef<NodeJS.Timeout | null>(null)

  const fetchHomeDesigns = async (params: Filters) => {
    try {
      setIsLoading(true)
      const apiParams = {
        name: params.search || undefined,
        communities: params.community || undefined,
        home_design_story_id: params.story || undefined,
        status_id: params.status || undefined,
        page: params.page,
      }

      const { data } = await getHomeDesignList(apiParams)

      setHomeDesigns(
        data.map((design: any) => ({
          ...design,
          community: design.communities?.[0]?.name ?? 'N/A',
          story: design.homeDesignStory?.title ?? 'N/A',
          status: design.status_id === 1 ? 'Active' : 'Inactive',
        }))
      )
    } catch (error) {
      console.error('Error fetching home designs:', error)
      toast.error('Failed to load home designs')
    } finally {
      setIsLoading(false)
    }
  }

  // Allow parent to capture refresh function
  useEffect(() => {
    if (onRefresh) {
      onRefresh(() => fetchHomeDesigns(filters))
    }
  }, [onRefresh, filters])

  // Fetch on filters change with debounce
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      fetchHomeDesigns(filters)
      return
    }

    if (fetchTimeout.current) clearTimeout(fetchTimeout.current)
    fetchTimeout.current = setTimeout(() => {
      fetchHomeDesigns(filters)
    }, 500)

    return () => {
      if (fetchTimeout.current) clearTimeout(fetchTimeout.current)
    }
  }, [filters])

  const table = useReactTable({
    data: homeDesigns,
    columns,
    state: {},
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  return (
    <div className='relative w-full'>
      {isLoading && <FullPageSkeleton />}

      <Card className='relative z-0 w-full rounded-xl py-[-1px] shadow-sm'>
        <CardContent className='p-0'>
          {/* Disable toolbar interactions while loading */}
          <div className={isLoading ? 'pointer-events-none opacity-50' : ''}>
            <TableToolbar
              currentFilters={filters}
              onFiltersChange={(newFilters) => {
                const merged = {
                  ...filters,
                  ...newFilters,
                  page: newFilters.page ?? 1,
                }
                if (
                  merged.search !== filters.search ||
                  merged.community !== filters.community ||
                  merged.story !== filters.story ||
                  merged.status !== filters.status ||
                  merged.page !== filters.page
                ) {
                  setFilters(merged)
                }
              }}
              onExportClick={() => console.log('Export clicked')}
            />
          </div>

          {homeDesigns.length === 0 && !isLoading ? (
            <div className='flex flex-col items-center justify-center py-12'>
              <p className='mt-2 text-sm text-gray-500'>
                No home designs found.
              </p>
            </div>
          ) : (
            <CommonTable<HomeDesigns> columns={columns} data={homeDesigns} />
          )}
        </CardContent>
      </Card>

      {homeDesigns.length > 0 && (
        <DataTableNewPagination
          table={table}
          children={<CustomFooter />}
          moduleName='homedesigns'
        />
      )}
    </div>
  )
}
