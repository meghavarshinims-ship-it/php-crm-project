import { useState, useEffect, useRef, useCallback } from 'react'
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
import { Filters } from '@/types/homedesign'
import { HomeDesign } from '@/types/homedesign'
import { toast } from 'sonner'
import { getHomeDesignList } from '@/api/HomeDesign'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CommonTable,
  CustomFooter,
} from '@/components/common-table/CommonTable'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewHomePagination'
import TableToolbar from './HomeDesignsTable/TableToolbar'

type HomeDesignsTableProps = {
  columns: ColumnDef<HomeDesign, any>[]
  data?: HomeDesign[]
  onRefresh?: (refreshFn: () => Promise<void>) => void
}

export function FullPageSkeleton() {
  return (
    <div className='absolute inset-0 z-50 flex flex-col gap-4 bg-white p-6'>
      <Skeleton className='h-10 w-1/3 rounded-md' />
      {[...Array(5)].map((_, i) => (
        <div key={i} className='grid grid-cols-5 items-center gap-4'>
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
        </div>
      ))}
      <Skeleton className='mt-4 h-10 w-1/4 rounded-md' />
    </div>
  )
}

export function HomeDesignsTable({
  columns,
  data,
  onRefresh,
}: HomeDesignsTableProps) {
  const [homeDesigns, setHomeDesigns] = useState<HomeDesign[]>(data ?? [])
  const [isLoading, setIsLoading] = useState(true)
  const [filters, setFilters] = useState<Filters>({
    search: '',
    community: '',
    story: '',
    status: '',
    page: 1,
  })
  const [metaData, setMetaData] = useState<{
    meta: { total: number; last_page: number; per_page: number }
    links: any
  } | null>(null)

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

      const { data, meta, links } = await getHomeDesignList(apiParams)

      // Update metadata with API response
      setMetaData({
        meta: {
          total: meta?.total || 0,
          last_page: meta?.last_page || 1,
          per_page: meta?.per_page || 20,
        },
        links: links || {},
      })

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

  useEffect(() => {
    if (onRefresh) {
      onRefresh(() => fetchHomeDesigns(filters))
    }
  }, [onRefresh, filters])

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

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }))
  }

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

  // ✅ Memoized fetchData and setData to prevent infinite API calls
  const fetchPageData = useCallback(async (page: number) => {
    try {
      setIsLoading(true)
      const res = await getHomeDesignList({ page })
      return res.data.map((design: any) => ({
        ...design,
        community: design.communities?.[0]?.name ?? 'N/A',
        story: design.homeDesignStory?.title ?? 'N/A',
        status: design.status_id === 1 ? 'Active' : 'Inactive',
      }))
    } finally {
      setIsLoading(false)
    }
  }, [])

  const setPageData = useCallback((data: HomeDesign[]) => {
    setHomeDesigns(data)
  }, [])

  return (
    <div className='relative w-full'>
      {isLoading && <FullPageSkeleton />}

      <Card className='relative z-0 w-full rounded-xl py-[-1px] shadow-sm'>
        <CardContent className='p-0'>
          <div className={isLoading ? 'pointer-events-none opacity-50' : ''}>
            <TableToolbar
              currentFilters={filters}
              onFiltersChange={(newFilters) => {
                // Reset to page 1 when filters change (except page filter)
                const merged = {
                  ...filters,
                  ...newFilters,
                  page: newFilters.page !== undefined ? newFilters.page : 1, // Reset to page 1 if other filters change
                }

                // Only update if filters actually changed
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
            <CommonTable<HomeDesign> columns={columns} data={homeDesigns} />
          )}
        </CardContent>
      </Card>

      {homeDesigns.length > 0 && metaData && (
        <DataTableNewPagination
          table={table}
          moduleName='homedesigns'
          fetchData={fetchPageData}
          setData={setPageData}
          externalMetaData={metaData}
          currentPage={filters.page}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  )
}
