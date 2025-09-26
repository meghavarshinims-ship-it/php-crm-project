import { useEffect } from 'react'
import { Table } from '@tanstack/react-table'
import { FormattedContact, RawContact } from '@/types/contact'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getHomeDesignMetaData, getHomeDesignByPage } from '@/api/HomeDesign'
import { getContactsMetaData, getContactsByPage } from '@/api/contact'
import { useContactStore } from '@/stores/contactStore'
import { Button } from '@/components/ui/button'
import { transformContactData } from '@/features/contacts/components/ContactTable/table'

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
  moduleName,
  fetchData,
  setData,
  externalMetaData,
  currentPage,
  onPageChange,
}: Props<T>) {
  const page = useContactStore((state) => state.page)
  const setPage = useContactStore((state) => state.setPage)
  const setMetaData = useContactStore((state) => state.setMetaData)
  const metaData = useContactStore((state) => state.metaData)

  // Use external metadata if provided, otherwise use store metadata
  const effectiveMetaData = externalMetaData || metaData
  const effectivePage = currentPage !== undefined ? currentPage : page
  const effectiveSetPage = onPageChange || setPage

  const totalResults = effectiveMetaData?.meta?.total ?? 0
  const lastPage = effectiveMetaData?.meta?.last_page ?? 1
  const perPage = effectiveMetaData?.meta?.per_page ?? 20

  useEffect(() => {
    // Only run store-based logic if external props are not provided
    if (!externalMetaData && !currentPage && !onPageChange) {
      if (moduleName === 'contacts') {
        getContactsMetaData().then((res) => {
          if (res?.meta) {
            setMetaData({
              meta: res.meta,
              links: res.links,
            })
          }
        })

        if (fetchData && setData) {
          fetchData(effectivePage)
            .then((data) => setData(data))
            .catch((err) => console.error('Failed to fetch page data:', err))
        } else {
          getContactsByPage(effectivePage).then((res) => {
            const data: FormattedContact[] = transformContactData(
              res as unknown as RawContact[]
            )
            useContactStore.setState({ contacts: data })
          })
        }
      }

      if (moduleName === 'homedesigns') {
        getHomeDesignMetaData().then((res) => {
          if (res?.meta) {
            setMetaData({
              meta: res.meta,
              links: res.links,
            })
          }
        })

        if (fetchData && setData) {
          fetchData(effectivePage)
            .then((data) => setData(data))
            .catch((err) => console.error('Failed to fetch page data:', err))
        } else {
          getHomeDesignByPage(effectivePage).then((res) => {
            const data: FormattedContact[] = transformContactData(
              res as unknown as RawContact[]
            )
            useContactStore.setState({ contacts: data })
          })
        }
      }
    }
  }, [
    effectivePage,
    setMetaData,
    fetchData,
    setData,
    externalMetaData,
    currentPage,
    onPageChange,
  ])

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

  return (
    <div className='flex items-center justify-between px-4 py-3 text-sm'>
      <div className='flex items-center space-x-2'>
        <Button
          variant='ghost'
          size='sm'
          disabled={effectivePage === 1}
          onClick={() => {
            if (effectivePage > 1) {
              table.setPageIndex(effectivePage - 2)
              effectiveSetPage(effectivePage - 1)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }
          }}
          className='h-[40px] hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500'
        >
          <ChevronLeft className='text-[var(--crm-btn-color)]' /> Go Back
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
                onClick={() => {
                  table.setPageIndex((p as number) - 1)
                  effectiveSetPage(p as number)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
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
          onClick={() => {
            if (effectivePage < lastPage) {
              table.setPageIndex(effectivePage)
              effectiveSetPage(effectivePage + 1)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }
          }}
          className='h-[40px] hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500'
        >
          Next <ChevronRight className='text-[var(--crm-btn-color)]' />
        </Button>
      </div>

      <div className='font-semibold text-[#64748B]'>
        {totalResults > 0 ? (
          <>
            Showing {(effectivePage - 1) * perPage + 1} -{' '}
            {Math.min(effectivePage * perPage, totalResults)} of {totalResults}{' '}
            results
          </>
        ) : (
          'No results'
        )}
      </div>
    </div>
  )
}
