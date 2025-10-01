import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogOverlay,
  DialogTitle,
} from '@/components/ui/dialog'
import { FileItem } from '../../types'
import { useDeleteFile } from '../hooks/useDeleteFile'
import { AddFileForm } from './add-files'
import CommunityListFiles from './list-files'

export default function FileManagement() {
  const { id } = useParams({
    from: '/$identifier/_authenticated/community/$id/',
  })
  const [selectedFile, setSelectedFile] = useState<Partial<FileItem> | null>(
    null
  )

  const { mutateAsync: deleteFile, isPending } = useDeleteFile()

  const [deleteItem, setDeleteItem] = useState<string | null>(null)

  const addFile = () => {
    setSelectedFile({
      title: '',
      category: '',
      is_online: false,
      file_name: '',
      file_url: '',
      sort_order: 0,
      // @ts-ignore
      id: null,
    })
  }

  return (
    <div className='bg-white p-4 rounded-md ctl-block-border space-y-6'>
      <div>
        <div className='flex justify-end pb-4'>
          <Button onClick={addFile}>
            <Plus className='h-4 w-4' />
            Add New File
          </Button>
        </div>
        {selectedFile ? (
          <AddFileForm
            id={selectedFile.id as number}
            mode={selectedFile.id ? 'edit' : 'add'}
            // @ts-ignore
            editData={selectedFile}
            onCancelEdit={() => setSelectedFile(null)}
            onSuccess={() => setSelectedFile(null)}
          />
        ) : (
          <CommunityListFiles
            onEdit={(row) => setSelectedFile(row)}
            onDelete={(row) => setDeleteItem(row.id?.toString())}
            onStatusChange={(row, status) =>
              console.log('Status Change', row, status)
            }
          />
        )}
      </div>

      <Dialog open={!!deleteItem} onOpenChange={() => setDeleteItem(null)}>
        <DialogOverlay className='fixed inset-0 bg-black/50' />
        <DialogContent className='fixed top-1/2 left-1/2 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-lg'>
          <DialogTitle className='mb-4 text-lg font-medium'>
            Confirm Deletion
          </DialogTitle>
          <p className='mb-4'>Are you sure you want to delete this file?</p>

          <div className='flex justify-end space-x-2'>
            <Button variant='outline' onClick={() => setDeleteItem(null)}>
              Cancel
            </Button>
            <Button
              variant='destructive'
              onClick={() =>
                deleteFile({
                  community_id: id,
                  file_id: deleteItem as string,
                })
                  .then(() => {
                    setDeleteItem(null)
                    toast.success('File deleted successfully', {
                      duration: 3000,
                    })
                  })
                  .catch((error) => {
                    console.error('Delete failed:', error)
                    toast.error('Failed to delete file', { duration: 3000 })
                  })
              }
              disabled={isPending}
            >
              {isPending && <Loader2 className='h-4 w-4 animate-spin' />} Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
