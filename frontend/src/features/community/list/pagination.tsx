import { ChevronLeft, ChevronRight } from 'lucide-react'

type PaginationProps = {
  page: number
  total: number
  pageSize: number
  onPageChange: (page: number) => void
}

export default function Pagination({
  page,
  total,
  pageSize,
  onPageChange,
}: PaginationProps) {
  const numPages = Math.ceil(total / pageSize)
  return (
    <div className='mt-3 flex items-center justify-between'>
      <div className='flex items-center gap-2'>
        <button
          className={`flex items-center gap-1 rounded px-3 py-2 text-gray-400 ${page === 1 ? '' : 'hover:text-[#5f3cff]'}`}
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={16} /> Go Back
        </button>
        <span className='rounded bg-[#5f3cff] px-5 py-2 font-semibold text-white'>
          {page}
        </span>
        <button
          className={`flex items-center gap-1 rounded px-3 py-2 text-gray-400 ${page === numPages ? '' : 'hover:text-[#5f3cff]'}`}
          disabled={page === numPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight size={16} />
        </button>
      </div>
      <div className='text-sm font-medium text-gray-500'>
        {`Showing ${(page - 1) * pageSize + 1} - ${Math.min(
          page * pageSize,
          total
        )} of ${total} results`}
      </div>
    </div>
  )
}
