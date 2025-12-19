import {
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@radix-ui/react-icons'
import { Table } from '@tanstack/react-table'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'
useTranslation

interface DataTablePaginationProps<TData> {
  table: Table<TData>
}

export function DataTablePagination<TData>({
  table,
}: DataTablePaginationProps<TData>) {
  const { t } = useTranslation()
  const pageCount = table.getPageCount()
  const pageIndex = table.getState().pagination.pageIndex

  // Helper to render page numbers with ellipsis
  const renderPageNumbers = () => {
    const pages = []
    for (let i = 0; i < pageCount; i++) {
      if (
        i === 0 ||
        i === pageCount - 1 ||
        Math.abs(i - pageIndex) <= 1
      ) {
        pages.push(
          <Button
            key={i}
            variant={i === pageIndex ? 'secondary' : 'ghost'}
            className="h-8 w-8 p-0"
            onClick={() => table.setPageIndex(i)}
          >
            {i + 1}
          </Button>
        )
      } else if (
        (i === 1 && pageIndex > 2) ||
        (i === pageCount - 2 && pageIndex < pageCount - 3) ||
        (i === pageIndex - 2 && pageIndex > 2) ||
        (i === pageIndex + 2 && pageIndex < pageCount - 3)
      ) {
        pages.push(
          <span key={`ellipsis-${i}`} className="px-2 text-muted-foreground">
            ...
          </span>
        )
      }
    }
    return pages
  }

  return (
    <div className="relative flex items-center justify-between py-4">
      <div>
        <Button
          variant="outline"
          className="h-10 px-6"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          <ChevronLeftIcon className="mr-2 h-4 w-4" />
          {t('common.previous')}
        </Button>
      </div>
      <div className="absolute left-1/2 -translate-x-1/2 flex items-center space-x-1">
        {renderPageNumbers()}
      </div>
      <div>
        <Button
          variant="outline"
          className="h-10 px-6"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          {t('common.next')}
          <ChevronRightIcon className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}