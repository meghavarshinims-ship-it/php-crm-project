import { useState, useEffect } from 'react'
import { Link, useParams, useSearch } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type Props = {
  perPage: number
  onPerPageChange: (perPage: number) => void
  nextPageToken: string | null | undefined
  prevPageToken: string | null | undefined
  onPageChange?: (token: string | null) => void // Make optional since we're using Link
}

export function TokenPagination({
  perPage,
  onPerPageChange,
  nextPageToken,
  prevPageToken,
  onPageChange,
}: Props) {
  const params = useParams({
    from: '/$identifier/_authenticated/media-storage/',
  })
  const searchParams = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })

  // Calculate current page based on whether we have tokens
  const getCurrentPage = () => {
    if (!searchParams.pageToken && !searchParams.prevPageToken) return 1
    if (searchParams.page) return Number(searchParams.page)
    // If we have pageToken but no page, we're at least on page 2
    return searchParams.pageToken ? 2 : 1
  }

  const currentPage = getCurrentPage()

  // Helper function to create search params for navigation
  const createSearchParams = (
    overrides: Partial<typeof searchParams> = {}
  ) => ({
    page: searchParams.page,
    per_page: searchParams.per_page,
    search: searchParams.search,
    sort_by: searchParams.sort_by,
    sort_direction: searchParams.sort_direction,
    folder: searchParams.folder,
    ...overrides,
  })

  // Check if we can go to previous page
  const canGoPrev = () => {
    return currentPage > 1 || !!prevPageToken
  }

  // Check if we can go to next page
  const canGoNext = () => {
    return !!nextPageToken
  }

  // Create previous page search params
  const getPrevSearchParams = () => {
    if (currentPage === 2 || (prevPageToken && prevPageToken === '-1')) {
      // Going back to first page
      return createSearchParams({
        page: 1,
        pageToken: undefined,
        prevPageToken: undefined,
      })
    }

    return createSearchParams({
      page: Math.max(1, currentPage - 1),
      pageToken: prevPageToken || undefined,
      prevPageToken: searchParams.prevPageToken || undefined,
    })
  }

  // Create next page search params
  const getNextSearchParams = () => {
    return createSearchParams({
      page: currentPage + 1,
      pageToken: nextPageToken || undefined,
      prevPageToken:
        searchParams.pageToken || searchParams.prevPageToken || '-1',
    })
  }

  return (
    <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
      {/* Per Page Selector */}
      <div className='flex items-center gap-2'>
        <Select
          value={perPage.toString()}
          onValueChange={(val) => onPerPageChange(Number(val))}
        >
          <SelectTrigger className='w-20'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='5'>5</SelectItem>
            <SelectItem value='10'>10</SelectItem>
            <SelectItem value='20'>20</SelectItem>
            <SelectItem value='50'>50</SelectItem>
          </SelectContent>
        </Select>
        <span className='text-muted-foreground text-sm'>Entries per page</span>
      </div>

      {/* Pagination Controls */}
      <div className='flex items-center gap-2'>
        {/* Previous Button */}
        {canGoPrev() ? (
          <Link
            to='/$identifier/media-storage'
            params={params}
            // @ts-ignore
            search={getPrevSearchParams()}
          >
            <Button variant='outline' size='icon'>
              <ChevronLeft className='h-4 w-4' />
            </Button>
          </Link>
        ) : (
          <Button variant='outline' size='icon' disabled>
            <ChevronLeft className='h-4 w-4' />
          </Button>
        )}

        {/* Current Page Display */}
        <span className='px-2 text-sm font-medium'>{currentPage}</span>

        {/* Next Button */}
        {canGoNext() ? (
          <Link
            to='/$identifier/media-storage'
            params={params}
            // @ts-ignore
            search={getNextSearchParams()}
          >
            <Button variant='outline' size='icon'>
              <ChevronRight className='h-4 w-4' />
            </Button>
          </Link>
        ) : (
          <Button variant='outline' size='icon' disabled>
            <ChevronRight className='h-4 w-4' />
          </Button>
        )}
      </div>
    </div>
  )
}
