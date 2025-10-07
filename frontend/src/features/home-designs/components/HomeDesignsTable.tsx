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
import { toast } from '@/lib/toast-utils'
import { getHomeDesignList } from '@/api/HomeDesign'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewHomePagination'
import ExportHomeDesignDialog from '../dialog/ExportDialog'
import TableToolbar from './HomeDesignsTable/TableToolbar'

type HomeDesignsTableProps = {
  columns: ColumnDef<HomeDesign, any>[]
  data?: HomeDesign[]
  onRefresh?: (refreshFn: () => Promise<void>) => void
}

function TableSkeleton() {
  return (
    <Card className='w-full rounded-xl bg-white shadow-sm'>
      <CardContent className='p-0'>
        <div className='flex items-center justify-between border-b p-4'>
          <Skeleton className='h-8 w-40' />
          <div className='flex gap-2'>
            <Skeleton className='h-8 w-24' />
            <Skeleton className='h-8 w-24' />
          </div>
        </div>

        <div className='grid grid-cols-6 gap-4 border-b px-6 py-3'>
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className='h-4 w-20' />
          ))}
        </div>

        <div className='divide-y'>
          {[...Array(6)].map((_, row) => (
            <div key={row} className='grid grid-cols-6 gap-4 px-6 py-4'>
              {[...Array(6)].map((_, col) => (
                <Skeleton key={col} className='h-4 w-24' />
              ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}


export function HomeDesignsTable({
  columns,
  data,
  onRefresh,
}: HomeDesignsTableProps) {
  const [homeDesigns, setHomeDesigns] = useState<HomeDesign[]>(data ?? [])
  const [isLoading, setIsLoading] = useState(true)
  const [exportDialogOpen, setExportDialogOpen] = useState(false)
  const [filters, setFilters] = useState<Filters>({
    search: '',
    community: '',
    story: '',
    status_get: '',
    page: 1,
  })
  const [metaData, setMetaData] = useState<{
    meta: { total: number; last_page: number; per_page: number }
    links: any
  } | null>(null)

  const isInitialMount = useRef(true)
  const fetchTimeout = useRef<NodeJS.Timeout | null>(null)
  const previousFilters = useRef<Filters>(filters)

  // Memoized fetch function to prevent recreation on every render
  const fetchHomeDesigns = useCallback(async (params: Filters) => {
    try {
      setIsLoading(true)
      const apiParams = {
        name: params.search || undefined,
        communities: params.community || undefined,
        home_design_story_id: params.story || undefined,
        status_id: params.status_get || undefined,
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
          status_get: design.status?.name ?? 'N/A',
        }))
      )
    } catch (error) {
      console.error('Error fetching home designs:', error)
      toast.error('Failed to load home designs', { duration: 3000 })
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Single useEffect to handle all data fetching
  useEffect(() => {
    if (onRefresh) {
      onRefresh(() => fetchHomeDesigns(filters))
    }
  }, [onRefresh, fetchHomeDesigns, filters])

  // Main data fetching effect
  useEffect(() => {
    // Check if filters actually changed to prevent unnecessary calls
    const filtersChanged =
      previousFilters.current.search !== filters.search ||
      previousFilters.current.community !== filters.community ||
      previousFilters.current.story !== filters.story ||
      previousFilters.current.status_get !== filters.status_get ||
      previousFilters.current.page !== filters.page

    if (!filtersChanged && !isInitialMount.current) {
      return
    }

    // Skip initial mount if data is provided via props
    if (isInitialMount.current && data && data.length > 0) {
      isInitialMount.current = false
      previousFilters.current = filters
      return
    }

    if (isInitialMount.current) {
      isInitialMount.current = false
      fetchHomeDesigns(filters)
      previousFilters.current = filters
      return
    }

    // Clear any existing timeout
    if (fetchTimeout.current) {
      clearTimeout(fetchTimeout.current)
    }

    // For page changes, fetch immediately
    if (filters.page !== previousFilters.current.page) {
      fetchHomeDesigns(filters)
      previousFilters.current = filters
    } else {
      // For other filter changes, use debounce
      fetchTimeout.current = setTimeout(() => {
        fetchHomeDesigns(filters)
        previousFilters.current = filters
      }, 500)
    }

    return () => {
      if (fetchTimeout.current) {
        clearTimeout(fetchTimeout.current)
      }
    }
  }, [filters, fetchHomeDesigns, data])

  const handlePageChange = useCallback((page: number) => {
    setFilters((prev) => ({ ...prev, page }))
  }, [])

  const handleFiltersChange = useCallback((newFilters: Partial<Filters>) => {
    // Reset to page 1 when other filters change
    const shouldResetPage =
      newFilters.page === undefined &&
      (newFilters.search !== undefined ||
        newFilters.community !== undefined ||
        newFilters.story !== undefined ||
        newFilters.status_get !== undefined)

    setFilters((prev) => ({
      ...prev,
      ...newFilters,
      page: shouldResetPage ? 1 : newFilters.page || prev.page,
    }))
  }, [])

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
   if (isLoading) {
    return <TableSkeleton />
  }
  return (
    <>
      <Card className='w-full rounded-xl bg-white py-0 pt-1 shadow-sm'>
        <CardContent className='p-0'>
          <div className={isLoading ? 'pointer-events-none opacity-50' : ''}>
            <TableToolbar
              currentFilters={filters}
              onFiltersChange={handleFiltersChange}
              onExportClick={() => setExportDialogOpen(true)}
            />
          </div>

          {homeDesigns.length === 0 && !isLoading ? (
            // <div className='flex flex-col items-center justify-center py-12'>
            //   <p className='mt-2 text-sm text-gray-500'>
            //     No home designs found.
            //   </p>
            // </div>
            <Card>
                <p className="text-center text-gray-500 py-6">No data found</p>
            </Card>
          ) : (
            <CommonTable<HomeDesign> columns={columns} data={homeDesigns} />
          )}
        </CardContent>
      </Card>

      {homeDesigns.length > 0 && metaData && (
        <DataTableNewPagination
          table={table}
          moduleName='homedesigns'
          externalMetaData={metaData}
          currentPage={filters.page}
          onPageChange={handlePageChange}
        />
      )}
      <ExportHomeDesignDialog
        open={exportDialogOpen}
        setOpen={setExportDialogOpen}
        /* exportData={homeDesigns.length > 0 ? homeDesigns : []} */
      />
      </>
  )
}
