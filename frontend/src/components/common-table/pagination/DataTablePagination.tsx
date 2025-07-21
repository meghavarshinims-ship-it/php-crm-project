import { Table } from '@tanstack/react-table'
import { Button } from '@/components/ui/button'
import previousArrow from '@/assets/previousArrow.svg'
import nextArrow from '@/assets/nextArrow.svg'

interface Props<T> {
    table: Table<T>;
    children?: React.ReactNode
}

export function DataTablePagination<T>({ table, children }: Props<T>) {
    return (
        <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
            <Button
                variant="outline"
                className='border-[1.5px] border-[#E2E4E9] w-[100px] md:w-auto'
                size="lg"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
            >
                <img src={previousArrow} alt="prev" className="mr-2" />
                Previous
            </Button>

            {children || <span>
                Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
            </span>}

            <Button
                variant="outline"
                className='border-[1.5px] border-[#E2E4E9] w-[100px] md:w-auto'
                size="lg"
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
            >
                Next
                <img src={nextArrow} alt="prev" className="ml-2" />
            </Button>
        </div>
    )
}
