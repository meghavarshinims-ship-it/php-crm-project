// components/common-table/columns/filemanagementColumns.tsx
import { useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { FileRecord } from '@/types/filemanagement'
import {Trash2, Loader2 } from 'lucide-react'
import EditIcon from '@/assets/Employee/EditIcon.svg'
import { toast } from '@/lib/toast-utils'
import {
  deleteFileManagement,
  updateFileSortOrder,
 // updateFileStatus,
} from '@/api/HomeDesign'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
//import { Switch } from '@/components/ui/switch'

interface FileManagementColumnsProps {
  homeDesignId: number
  onRefresh?: () => void
  currentPage?: number
  onEdit?: (file: FileRecord) => void
}

export const filemanagementColumns = ({
  homeDesignId,
  onRefresh,
  currentPage = 1,
  onEdit,
}: FileManagementColumnsProps): ColumnDef<FileRecord, any>[] => [
  {
    accessorKey: 'slNo',
    header: () => <div className='w-[60px] font-semibold'>Sl.No</div>,
    cell: ({ row }) => {
      const itemsPerPage = 10
      const slNo = (currentPage - 1) * itemsPerPage + row.index + 1
      return <div className=''>{slNo}</div>
    },
  },
  {
    accessorKey: 'title',
    header: () => <div className='w-[150px] font-semibold'>Title</div>,
    cell: ({ row }) => <div className='font-medium'>{row.original.title}</div>,
  },
  {
    accessorKey: 'file_name',
    header: () => <div className='w-[200px] font-semibold'>File Name</div>,
    cell: ({ row }) => {
   //   const fileName = row.original.file_name
      const fileUrl = row.original.file_url

      return (
        <a
          href={fileUrl}
          target='_blank'
          rel='noopener noreferrer'
          className='block max-w-[180px] truncate text-blue-600 hover:underline'
        >
           <img src={fileUrl} className="w-20 h-20 object-cover" />
        </a>
      )
    },
  },
  {
    accessorKey: 'category',
    header: () => <div className='w-[120px] font-semibold'>Category</div>,
    cell: ({ row }) => <div>{row.original.category}</div>,
  },
  {
    accessorKey: 'sort_order',
    header: () => <div className='w-[100px] font-semibold'>Sort Order</div>,
    cell: ({ row }) => {
      const [loading, setLoading] = useState(false)

      const handleSortOrderChange = async (newValue: number) => {
        if (newValue === row.original.sort_order) return

        setLoading(true)
        try {
          await updateFileSortOrder(homeDesignId, row.original.id, newValue)
          onRefresh?.()
          toast.success('Sort order updated successfully!', { duration: 3000 })
        } catch (error) {
          console.error('Error updating sort order:', error)
          toast.error('Failed to update sort order', { duration: 3000 })
        } finally {
          setLoading(false)
        }
      }

      return (
        <div className='flex items-center gap-2'>
          {loading ? (
            <Loader2 className='h-4 w-4 animate-spin' />
          ) : (
            <input
              type='number'
              value={row.original.sort_order}
              readOnly={true}
              onChange={(e) => handleSortOrderChange(Number(e.target.value))}
              className='w-16 rounded border px-2 py-1 text-sm'
              min='1'
              disabled
            />
          )}
        </div>
      )
    },
  },
  {
    accessorKey: 'is_online',
    header: () => <div className='w-[100px] font-semibold'>Status</div>,
    cell: ({ row }) => {
    //  const [loading, setLoading] = useState(false)
      const isOnline = row.original.is_online === '1'

     /* const handleStatusChange = async (checked: boolean) => {
        setLoading(true)
        try {
          await updateFileStatus(homeDesignId, row.original.id, checked)
          onRefresh?.()
          toast.success(
            `File ${checked ? 'published' : 'unpublished'} successfully!`,
            { duration: 3000 }
          )
        } catch (error) {
          console.error('Error updating status:', error)
          toast.error('Failed to update status', { duration: 3000 })
        } finally {
          setLoading(false)
        }
      }*/

      return (
        <div className='flex items-center gap-2'>
          { /*loading ? (
            <Loader2 className='h-4 w-4 animate-spin' />
          ) : ( */ }
            <>
             {/* <Switch
                checked={isOnline}
                onCheckedChange={handleStatusChange}
                className='scale-90'
              /> */ }
              <span
                className={`text-xs font-semibold ${isOnline ? 'text-green-600' : 'text-orange-600'}`}
              >
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </>
         { /*)} */ }
        </div>
      )
    },
  },
  {
    id: 'action',
    header: () => <div className='w-[100px] font-semibold'>Actions</div>,
    cell: ({ row }) => {
      const file = row.original
      const [dialogOpen, setDialogOpen] = useState(false)
      const [loading, setLoading] = useState(false)

      const handleDelete = async () => {
        setLoading(true)
        try {
          await deleteFileManagement(homeDesignId, file.id)
          onRefresh?.()
          toast.success('File deleted successfully!', { duration: 3000 })
          setDialogOpen(false)
        } catch (error: any) {
          console.error('Delete failed', error)
          toast.error('Failed to delete file!', { duration: 3000 })
        } finally {
          setLoading(false)
        }
      }

      const handleEdit = () => {
        if (onEdit) {
          onEdit(file)
        }
      }

      return (
        <div className='flex items-center gap-2'>
          {/* Edit Button */}
          <Button
            variant='ghost'
            size='sm'
            onClick={handleEdit}
            className='h-8 w-8 p-0 hover:bg-blue-50'
            title='Edit file'
          >
            <img src={EditIcon} alt="editIcon" />
          </Button>

          {/* Delete Button */}
          <Button
            variant='ghost'
            size='sm'
            onClick={() => setDialogOpen(true)}
            className='h-8 w-8 p-0 hover:bg-red-50'
            title='Delete file'
          >
            <Trash2 className='h-4 w-4 text-red-500' />
          </Button>

          {/* Delete Confirmation Dialog */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className='sm:max-w-[425px]'>
              <DialogHeader>
                <DialogTitle>Delete File</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete <strong>{file.title}</strong>?
                  This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant='outline' onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant='destructive'
                  onClick={handleDelete}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                      Deleting...
                    </>
                  ) : (
                    'Delete'
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )
    },
  },
]
