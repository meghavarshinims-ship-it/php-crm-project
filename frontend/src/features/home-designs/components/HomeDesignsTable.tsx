import { useState, useEffect, useCallback,useRef } from 'react'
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
import { toast } from '@/lib/toast-utils'
import { getHomeDesignList } from '@/api/HomeDesign'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewHomePagination'
import ExportHomeDesignDialog from '../dialog/ExportDialog'
import TableToolbar from './HomeDesignsTable/TableToolbar'

const TableSkeleton = () => (
  <Card className="w-full rounded-xl bg-white shadow-sm">
    <CardContent className="p-0">
      <div className="flex items-center justify-between border-b p-4">
        <Skeleton className="h-8 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>
      <div className="divide-y">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="grid grid-cols-6 gap-4 px-6 py-4">
            {Array.from({ length: 6 }).map((_, j) => (
              <Skeleton key={j} className="h-4 w-24" />
            ))}
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
)

export type Filters = {
  search: string
  stories: string[]
  series: string[]
  status_get: string
  beds: string[]
  baths: string[]
  squareFeet: string[]
  page?: number
}

export function HomeDesignsTable({
  columns,
  data: initialData,
  refreshTrigger
}: {
  columns: ColumnDef<any, any>[]
  data?: any[]
  refreshTrigger:number
}) {
  const [homeDesigns, setHomeDesigns] = useState(initialData ?? [])
  const [exportDialogOpen, setExportDialogOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)


  const [filters, setFilters] = useState<Filters>({
    search: '',
    stories: [],
    series: [],
    status_get: '',
    beds: [],
    baths: [],
    squareFeet: [],
    page: 1,
  })

  const [metaData, setMetaData] = useState<any>(null)

    const isFirstLoad = useRef(true)


  /** ---------------- Fetch Home Designs ---------------- */
  const fetchHomeDesigns = useCallback(async (params: Filters) => {
     if (isFirstLoad.current) setIsLoading(true)
    try {
     
      const { data, meta, links } = await getHomeDesignList({
        name: params.search || undefined,
        home_design_story_id: params.stories.join(',') || undefined,
        series: params.series.join(',') || undefined,
        status_id: params.status_get || undefined,
        beds: params.beds.join(',') || undefined,
        baths: params.baths.join(',') || undefined,
        square_feet: params.squareFeet.join(',') || undefined,
        page: params.page,
      })

      const formatted = data.map((d: any) => ({
        ...d,
        community: d.communities?.[0]?.name ?? '',
        story: d.homeDesignStory?.title ?? '',
        series: d.homeDesignSeries?.title ?? '',
        status_get: d.status?.name ?? '',
      }))

      setHomeDesigns(formatted)
      setMetaData({
        meta: {
          total: meta?.total ?? 0,
          last_page: meta?.last_page ?? 1,
          per_page: meta?.per_page ?? 20,
        },
        links,
      })
    } catch (err) {
      console.error('Error fetching designs:', err)
      toast.error('Failed to load home designs')
      setHomeDesigns([])
    } finally {
      setIsLoading(false)
      isFirstLoad.current = false
    }
  }, [])

  /** Fetch only when filters change */
  useEffect(() => {
    fetchHomeDesigns(filters)
  }, [filters, fetchHomeDesigns,refreshTrigger])

  /** ---------------- Handlers ---------------- */
  const handleFiltersChange = useCallback((newFilters: Filters) => {
    setFilters(prev => ({ ...prev, ...newFilters, page: 1 }))
  }, [])

  const handlePageChange = useCallback((page: number) => {
    setFilters(prev => ({ ...prev, page }))
  }, [])

  /** ---------------- Table Setup ---------------- */
  const table = useReactTable({
    data: homeDesigns,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })


  return (
    <>
      <Card className="w-full rounded-xl bg-white shadow-sm py-0">
        <CardContent className="p-0">
          {/* Pass stable props to prevent toolbar refresh */}
          <TableToolbar
            currentFilters={filters}
            onFiltersChange={handleFiltersChange}
            onExportClick={() => setExportDialogOpen(true)}
          />

           {isLoading && isFirstLoad.current ? (
            <TableSkeleton />
          ) : homeDesigns.length === 0 ? (
            <div className="p-6 text-center text-gray-500">No data found</div>
          ) : (
            <CommonTable columns={columns} data={homeDesigns} />
          )}
          
        </CardContent>
      </Card>

      {homeDesigns.length > 0 && metaData && (
        <DataTableNewPagination
          table={table}
          moduleName="homedesigns"
          externalMetaData={metaData}
          currentPage={filters.page}
          onPageChange={handlePageChange}
        />
      )}

      <ExportHomeDesignDialog open={exportDialogOpen} filters={filters} setOpen={setExportDialogOpen} />
    </>
  )
}
