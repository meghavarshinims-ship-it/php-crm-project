import { useState } from 'react'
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
  onPageChange: (token: string | null) => void
}

export function TokenPagination({
  perPage,
  onPerPageChange,
  nextPageToken,
  prevPageToken,
  onPageChange,
}: Props) {
  const [currentPage, setCurrentPage] = useState(1)

  const handleNext = () => {
    if (!nextPageToken) return
    setCurrentPage((p) => p + 1)
    onPageChange(nextPageToken)
  }

  const handlePrev = () => {
    if (!prevPageToken) return
    console.log(prevPageToken === '-1')
    if (parseInt(prevPageToken) === -1) {
      onPageChange(null)
      setCurrentPage(1)
      return
    }
    setCurrentPage((p) => Math.max(1, p - 1))
    onPageChange(prevPageToken)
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
            <button type='button' className='w-20'>
              <SelectValue />
            </button>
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
        <Button
          variant='outline'
          size='icon'
          onClick={handlePrev}
          disabled={!prevPageToken}
        >
          <ChevronLeft className='h-4 w-4' />
        </Button>

        <span className='text-sm font-medium'>{currentPage}</span>

        <Button
          variant='outline'
          size='icon'
          onClick={handleNext}
          disabled={!nextPageToken}
        >
          <ChevronRight className='h-4 w-4' />
        </Button>
      </div>
    </div>
  )
}
