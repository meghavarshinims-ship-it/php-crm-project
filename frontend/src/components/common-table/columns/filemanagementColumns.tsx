import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Trash2 } from 'lucide-react'

export interface FileRecord {
  id: number
  slNo: number
  title: string
  fileName: string
  category: string
  sortOrder: number
  status: string
  action?: string
}

export const filemanagementColumns = (): ColumnDef<FileRecord, any>[] => [
  {
    accessorKey: 'slNo',
    header: () => <div className='w-[50px] font-semibold'>Sl.No</div>,
    cell: ({ row }) => <div>{row.original.slNo}</div>,
  },
  {
    accessorKey: 'title',
    header: () => <div className='w-[100px] font-semibold'>Title</div>,
    cell: ({ row }) => <div>{row.original.title}</div>,
  },
  {
    accessorKey: 'fileName',
    header: () => <div className='w-[150px] font-semibold'>File Name</div>,
    cell: ({ row }) => {
      const fileName = row.original.fileName
      const fileUrl = `/files/${fileName}` // your file path

      return (
        <a
          href={fileUrl}
          target='_blank'
          rel='noopener noreferrer'
          className='text-blue-600 hover:underline'
        >
          {fileName}
        </a>
      )
    },
  },
  {
    accessorKey: 'category',
    header: () => <div className='w-[150px] font-semibold'>Category</div>,
    cell: ({ row }) => <div>{row.original.category}</div>,
  },
  {
    accessorKey: 'sortOrder',
    header: () => <div className='w-[80px] font-semibold'>Sort Order</div>,
    cell: ({ row, table }) => {
      const value = row.getValue('sortOrder') as number

      const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = Number(e.target.value)
        // Update the row data directly
        table.options.data[row.index] = {
          ...row.original,
          sortOrder: newValue,
        }
        table.setOptions((prev) => ({ ...prev })) // force table re-render
      }

      return (
        <input
          type='number'
          value={value}
          onChange={handleChange}
          className='w-full rounded-sm border px-1 py-1 text-sm'
        />
      )
    },
  },
  {
    accessorKey: 'status',
    header: () => <div className='w-[80px] font-semibold'>Status</div>,
    cell: ({ row }) => {
      const status = row.original.status.toLowerCase()
      const isActive = status === 'online' // adjust logic if needed

      return (
        <div
          className={`inline-flex items-center gap-2 rounded-sm px-2 py-1 text-xs font-semibold ${
            isActive
              ? 'bg-[var(--Indication-Colors---state-success-surface,#E8F8EE)] text-[#2EAE4D]'
              : 'bg-[#FFF7E8] text-[#F5A524]'
          }`}
        >
          {/* Dot indicator */}
          <span
            className={`h-2 w-2 rounded-sm ${
              isActive ? 'bg-[#2EAE4D]' : 'bg-[#F5A524]'
            }`}
          />
          {/* Status text */}
          <span>{row.original.status}</span>
        </div>
      )
    },
  },
  {
    id: 'action',
    header: () => <div className='w-[120px] font-semibold'>Action</div>,
    cell: () => (
      <div className='flex items-center gap-3'>
        <button title='View'>
          <Eye className='text-black-500 h-6 w-6 hover:text-black' />
        </button>
        <button title='Delete'>
          <Trash2 className='h-5 w-5 text-red-500 hover:text-red-600' />
        </button>
      </div>
    ),
  },
]
