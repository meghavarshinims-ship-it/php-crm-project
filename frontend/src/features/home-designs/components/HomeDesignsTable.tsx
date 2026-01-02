import { useState, useEffect, useCallback,useRef } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { toast } from '@/lib/toast-utils'
import { getHomeDesignList } from '@/api/HomeDesign'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import ExportHomeDesignDialog from '../dialog/ExportDialog'
import TableToolbar from './HomeDesignsTable/TableToolbar'
import Pagination from '@/components/pagination/pagination'
import { useTranslation } from 'react-i18next'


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
  const { t , i18n} = useTranslation()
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
      },
      i18n.language
    )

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
      console.error(t('homeDesign.fetch_design_failed'), err)
      toast.error(t('homeDesign.fetch_design_failed'), { duration: 3000 })
      setHomeDesigns([])
    } finally {
      setIsLoading(false)
      isFirstLoad.current = false
    }
  }, [i18n.language])


  useEffect(() => {
  if (refreshTrigger) {
    // reset page to 1 when refreshTrigger changes (i.e., after deletion)
    setFilters(prev => ({ ...prev, page: 1 }))
  }
}, [refreshTrigger])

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



  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none bg-white py-0">
        <CardContent className="pl-3 pr-3">
          {/* Pass stable props to prevent toolbar refresh */}
          <TableToolbar
            currentFilters={filters}
            onFiltersChange={handleFiltersChange}
            onExportClick={() => setExportDialogOpen(true)}
          />

           {isLoading && isFirstLoad.current ? (
            <TableSkeleton />
          ) : homeDesigns.length === 0 ? (
            <div className="mx-0 my-3 flex h-[120px] items-center justify-center rounded-lg border border-gray-300">
                <div className="p-6 text-center text-gray-500">{t('common.no_data_found')}</div>
            </div>
            
          ) : (
            <CommonTable columns={columns} data={homeDesigns} disableRowClick/>
          )}
          
        </CardContent>
      </Card>

   

      {homeDesigns.length > 0 && metaData && (
      <Pagination
                page={filters.page ?? 1}
                total={metaData?.meta.total ?? 0}     
                pageSize={metaData?.meta.per_page ?? 10} 
                lastSize={metaData?.meta.last_page ?? 1}
                onPageChange={handlePageChange}
              />

       )}


      <ExportHomeDesignDialog open={exportDialogOpen} filters={filters} setOpen={setExportDialogOpen} />
    </>
  )
}
