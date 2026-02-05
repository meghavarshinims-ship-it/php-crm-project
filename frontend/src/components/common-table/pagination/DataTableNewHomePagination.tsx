import { Table } from '@tanstack/react-table'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useContactStore } from '@/stores/contactStore'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'

interface Props<T> {
  table: Table<T>
  children?: React.ReactNode
  moduleName: string
  fetchData?: (page: number) => Promise<T[]>
  setData?: (data: T[]) => void
  // New props for external metadata and page control
  externalMetaData?: {
    meta: { total: number; last_page: number; per_page: number }
    links: any
  } | null
  currentPage?: number
  onPageChange?: (page: number) => void
}

export function DataTableNewPagination<T>({
  table,

  externalMetaData,
  currentPage,
  onPageChange,
}: Props<T>) {
  const { t } = useTranslation()
  const page = useContactStore((state) => state.page)
  const setPage = useContactStore((state) => state.setPage)
  //const setMetaData = useContactStore((state) => state.setMetaData)
  const metaData = useContactStore((state) => state.metaData)

  // Use external metadata if provided, otherwise use store metadata
  const effectiveMetaData = externalMetaData || metaData
  const effectivePage = currentPage !== undefined ? currentPage : page
  const effectiveSetPage = onPageChange || setPage

  const totalResults = effectiveMetaData?.meta?.total ?? 0
  const lastPage = effectiveMetaData?.meta?.last_page ?? 1
  const perPage = effectiveMetaData?.meta?.per_page ?? 20

  // REMOVED the problematic useEffect that was causing duplicate API calls
  // The parent component (HomeDesignsTable) is now responsible for data fetching

  const generatePages = () => {
    const pages: (number | string)[] = []
    if (lastPage <= 7) {
      for (let i = 1; i <= lastPage; i++) pages.push(i)
    } else {
      if (effectivePage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', lastPage)
      } else if (effectivePage >= lastPage - 3) {
        pages.push(
          1,
          '...',
          lastPage - 4,
          lastPage - 3,
          lastPage - 2,
          lastPage - 1,
          lastPage
        )
      } else {
        pages.push(
          1,
          '...',
          effectivePage - 1,
          effectivePage,
          effectivePage + 1,
          '...',
          lastPage
        )
      }
    }
    return pages
  }

  const handlePageClick = (newPage: number) => {
    if (newPage >= 1 && newPage <= lastPage && newPage !== effectivePage) {
      table.setPageIndex(newPage - 1)
      effectiveSetPage(newPage)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <div className='flex items-center justify-between px-4 py-3 text-sm'>
      <div className='flex items-center space-x-2'>
        {/* Go To First */}
        <Button
          variant='ghost'
          size='sm'
          disabled={effectivePage === 1}
          onClick={() => handlePageClick(1)}
          className='text-[var(--crm-btn-color)] hover:text-[var(--crm-btn-color)]/70 hover:bg-blue-50 font-normal px-2 hidden sm:flex'
        >
          {t("pagination.go_to_first") || "Go To First"}
        </Button>

        <Button
          variant='ghost'
          size='sm'
          disabled={effectivePage === 1}
          onClick={() => handlePageClick(effectivePage - 1)}
          className='h-[40px] hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500'
        >
          <ChevronLeft className='text-[var(--crm-btn-color)]' /> {t("common.previous") || "Go Back"}
        </Button>

        <div className='flex items-center space-x-1'>
          {generatePages().map((p, idx) =>
            p === '...' ? (
              <span key={idx} className='px-2'>
                ...
              </span>
            ) : (
              <Button
                key={p}
                variant={p === effectivePage ? 'default' : 'ghost'}
                size='sm'
                className={
                  p === effectivePage
                    ? 'h-[40px] w-[48px] rounded bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
                    : 'text-gray-700 hover:text-[var(--crm-btn-color)]'
                }
                onClick={() => handlePageClick(p as number)}
              >
                {p}
              </Button>
            )
          )}
        </div>

        <Button
          variant='ghost'
          size='sm'
          disabled={effectivePage >= lastPage}
          onClick={() => handlePageClick(effectivePage + 1)}
          className='h-[40px] hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500'
        >
          {t("common.next") || "Next"} <ChevronRight className='text-[var(--crm-btn-color)]' />
        </Button>

        {/* Go To Last */}
        {lastPage > 1 && (
          <Button
            variant='ghost'
            size='sm'
            disabled={effectivePage >= lastPage}
            onClick={() => handlePageClick(lastPage)}
            className='text-[var(--crm-btn-color)] hover:text-[var(--crm-btn-color)]/70 hover:bg-blue-50 font-normal px-2 hidden sm:flex'
          >
            {t("pagination.go_to_last") || "Go To Last"}
          </Button>
        )}
      </div>

      <div className='font-semibold text-[#64748B]'>
        {totalResults > 0 ? (
          <>
            {t("pagination.showing")} {(effectivePage - 1) * perPage + 1} -{' '}
            {Math.min(effectivePage * perPage, totalResults)} {t("common.of")} {totalResults}{' '}
            {t("pagination.results")}
          </>
        ) : (
          t("pagination.no_results") || 'No results'
        )}
      </div>
    </div>
  )
}
