import { JSX, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useParams } from '@tanstack/react-router'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  ColumnDef,
  RowData,
  SortingState,
} from '@tanstack/react-table'
import { useContactStore } from '@/stores/contactStore'
import {
  Table,
  TableHeader,
  TableBody,
  TableCell,
  TableRow,
} from '@/components/ui/table'
import { Button } from '../ui/button'

// interface CommonTableProps<TData extends RowData> {
//   columns: ColumnDef<TData>[]
//   data: TData[] | any[]
//   disableRowClick?: boolean
//   toggleRow?: any
// }

interface CommonTableProps<TData extends RowData> {
  columns: ColumnDef<TData, any>[]
  data: TData[] | any[]
  disableRowClick?: boolean
  toggleRow?: any
  onRowClick?: (row: TData) => void
  emptyState?: JSX.Element
  sorting?: SortingState
  onSortingChange?: React.Dispatch<React.SetStateAction<SortingState>>
}

export function CustomFooter() {
  const globalPageState = useContactStore((state) => state.page)
  const metaData = useContactStore((state) => state.metaData)
  const setPage = useContactStore((state) => state.setPage)

  const pagesToShow = (
    page: number,
    totalPages: number
  ): (number | '...')[] => {
    if (!totalPages || isNaN(totalPages) || totalPages < 1) return []

    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }

    if (page <= 3) {
      return [1, 2, 3, '...', totalPages - 2, totalPages - 1, totalPages]
    }

    if (page >= totalPages - 2) {
      return [
        1,
        '...',
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ]
    }

    return [1, '...', page - 1, page, page + 1, '...', totalPages]
  }

  return (
    <div className='flex items-center justify-between px-4 py-3 text-sm'>
      <div className='hidden items-center space-x-1 lg:flex'>
        {pagesToShow(globalPageState, metaData.meta.last_page).map(
          (page, idx) => (
            <Button
              key={idx}
              variant='ghost'
              size='sm'
              disabled={page === '...'}
              onClick={() => typeof page === 'number' && setPage(page)}
              className={`h-8 w-8 rounded-md ${page === globalPageState
                ? 'bg-[var(--crm-btn-color)] text-black'
                : ''
                }`}
            >
              {page}
            </Button>
          )
        )}
      </div>
    </div>
  )
}

export function CommonTable<TData extends RowData>({
  columns,
  data,
  disableRowClick,
  toggleRow,
  onRowClick,
  emptyState,
  sorting: externalSorting,
  onSortingChange: setExternalSorting,
}: CommonTableProps<TData>) {
  const [internalSorting, setInternalSorting] = useState<SortingState>([])

  const sorting = externalSorting ?? internalSorting;
  const setSorting = setExternalSorting ?? setInternalSorting;

  // const [openEditDialog, setOpenEditDialog] = useState(false)
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true, // ✅ Fix: Assume data is for current page only
  })

  const handleOpenEditDialog = (id: any, contact_id: any) => {
    navigate({
      to: `/${identifier}/opportunities/edit/opportunity?id=${id}&contact_id=${contact_id}`,
    })
  }

  // Fixed row click handler that respects disableRowClick
  const handleRowClick = (e: React.MouseEvent, row: any) => {
    if (disableRowClick) return // Don't navigate if row clicking is disabled

    const target = e.target as HTMLElement
    // If the click originated from a button/link/input/select/textarea or any element marked with data-no-rowclick, ignore it.
    if (target.closest('button, a, input, select, textarea, [data-no-rowclick], [role="button"]')) {
      return
    }

    // If an external onRowClick is provided, call it and stop further processing.
    if (onRowClick) {
      try {
        onRowClick(row.original)
      } catch (err) {
        // swallow errors to avoid breaking other flows
        // (you can log if you want: console.error(err))
      }
      return
    }

    let value = row.getVisibleCells()[0].column.id
    const hasEmployeeId =
      table?.options?.data?.some((obj) => obj.hasOwnProperty('employeeId')) ??
      false
    const hasPrivateProfile =
      table?.options?.data?.some((obj) =>
        obj.hasOwnProperty('privateProfile')
      ) ?? false

    if (hasPrivateProfile) {
      value = 'contacts'
    } else if (hasEmployeeId) {
      value = 'employee'
    }

    switch (value) {
      case 'Opportunity Name':
        handleOpenEditDialog(row.original.id, row.original.contact_id)
        break
      case 'contacts':
        const contact = row.original
        toggleRow(contact)
        navigate({ to: `/${identifier}/contacts/edit/${contact.id}` })
        break
      case 'employee':
        const employee = row.original
        employee.id != 1 && navigate({ to: `/${identifier}/employees/edit/${employee.id}` })
        break
      default:
        break
    }
  }

  return (
    <div className='space-y-4'>
      <div className='rounded-md border'>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className='group h-[50px] transition-colors duration-150 hover:bg-[#E7EBF5] bg-[#F3F4F8]'
              >
                {headerGroup.headers.map((header) => (
                  <TableCell
                    key={header.id}
                    className={`${(header.id === 'name' || header.id === 'Opportunity Name') ? 'sticky xl:static left-0 xl:left-auto z-20 xl:z-auto bg-[#F3F4F8]' : 'bg-[#F3F4F8]'} transition-colors duration-150 will-change-transform group-hover:bg-[#E7EBF5]`}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className={`group h-[50px] transition-colors duration-150 hover:bg-[#E7EBF5] ${disableRowClick ? '' : 'cursor-pointer'
                  }`}
                onClick={(e) => handleRowClick(e, row)}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={`${(cell.column.id === 'name' || cell.column.id === 'Opportunity Name') ? 'sticky xl:static left-0 xl:left-auto z-10 xl:z-auto bg-white xl:bg-transparent before:absolute xl:before:hidden before:bottom-0 before:left-0 before:h-[0.5px] before:w-full before:bg-[#E7EBF5]' : ''} transition-colors duration-150 will-change-transform group-hover:bg-[#E7EBF5]`}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {table.getRowModel().rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='text-center'
                >
                  {emptyState}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
