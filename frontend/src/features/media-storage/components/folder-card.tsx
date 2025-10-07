import { useState } from 'react'
import { Link, useParams, useSearch } from '@tanstack/react-router'
import {
  Folder as FolderIcon,
  LoaderCircle,
  MoreVertical,
  PencilLine,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { Card } from '@/components/ui/card'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useDeleteFile } from '../hooks/useDeleteFile'
import { useDeletePermanent } from '../hooks/useDeletePermanent'
import { useRenameFile } from '../hooks/useRenameFile'
import { useRestoreFile } from '../hooks/useRestoreFile'
import { Folder } from '../types'
import { DeleteConfirmDialog } from './delete-confirm-dialog'
import { RenameDialog } from './rename-dialog'

export const FolderCard = ({
  folder,
  isTrashEnabled,
}: {
  folder: Folder
  onSelect?: (folder: Folder) => void
  isTrashEnabled?: boolean
}) => {
  // const { handleDownloadFile } = useMediaStorage()
  const [isRenameOpen, setIsRenameOpen] = useState(false)
  const [isLoading, setLoading] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
  const [confirmDeleteDialog, setConfirmDeleteDialog] = useState(false)
  const searchParams = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })
  const params = useParams({
    from: '/$identifier/_authenticated/media-storage/',
  })

  const { mutateAsync: rename } = useRenameFile()
  const { mutateAsync: deleteFile } = useDeleteFile()
  const { mutateAsync: restore, isPending: loadingRestore } = useRestoreFile()
  const { mutateAsync: deletePermanent, isPending: loadingDelete } =
    useDeletePermanent()

  const openRenameDialog = () => {
    setIsRenameOpen(true)
  }

  const handleRename = async (newName: string) => {
    try {
      setLoading(true)
      await rename({ id: folder.id, name: newName })
      setIsRenameOpen(false)
      toast.success('Folder renamed successfully!', { duration: 3000 })
    } catch (error) {
      console.log('Rename error:', error)
      toast.error('Failed to rename folder. Please try again.', {
        duration: 3000,
      })
    } finally {
      setLoading(false)
      setActionsOpen(false)
    }
  }

  const handleRemove = async () => {
    try {
      setLoading(true)
      await deleteFile(folder.id)
      toast.success('Folder moved to trash successfully!', { duration: 3000 })
    } catch (error) {
      console.log('Delete error:', error)
      toast.error('Failed to move folder to trash. Please try again.', {
        duration: 3000,
      })
    } finally {
      setLoading(false)
      setActionsOpen(false)
    }
  }

  const handleRestore = async () => {
    try {
      await restore(folder.id)
      toast.success('File restored successfully!.')
    } catch (error) {
      console.log(error)
      toast.error('Failed to restore folder. Please try again.', {
        duration: 3000,
      })
    } finally {
      setActionsOpen(false)
    }
  }

  const handleDeletePermanent = async () => {
    try {
      await deletePermanent(folder.id)
      toast.success('Folder deleted permanently!', {
        duration: 3000,
      })
    } catch (error) {
      console.error(`Error while deleting folder`, error)
      toast.error('Failed to delete folder permanently. Please try again.', {
        duration: 3000,
      })
    } finally {
      setActionsOpen(false)
      setConfirmDeleteDialog(false)
    }
  }

  return (
    <Link
      to='/$identifier/media-storage'
      search={{
        ...searchParams,
        folder: folder.id,
      }}
      params={params}
    >
      <Card
        className='flex w-full cursor-pointer flex-col justify-between rounded-lg border border-gray-200 bg-white px-2 py-2 shadow-sm transition-shadow hover:shadow-md'
        // onClick={() => onSelect?.(folder)}
      >
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-3 overflow-hidden'>
            <FolderIcon
              width={24}
              className='fill-primary border-primary stroke-primary'
            />
            <div className='overflow-hidden'>
              <p className='truncate font-medium'>{folder.name}</p>
              <p className='truncate text-sm text-gray-500'>
                {folder.assetCount} Assets
              </p>
            </div>
          </div>

          <Popover open={actionsOpen} onOpenChange={setActionsOpen}>
            <PopoverTrigger asChild>
              <button
                className='rounded p-1 hover:bg-gray-100'
                onClick={(e) => e.stopPropagation()}
              >
                <MoreVertical className='h-4 w-4' />
              </button>
            </PopoverTrigger>

            <PopoverContent
              align='end'
              side='bottom'
              className='w-40 p-1'
              onClick={(e) => e.stopPropagation()}
            >
              {!isTrashEnabled ? (
                <>
                  <button
                    className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                    onClick={openRenameDialog}
                  >
                    <PencilLine className='h-4 w-4' />
                    Rename
                  </button>

                  <button
                    className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                    onClick={handleRemove}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <LoaderCircle className='h-4 w-4 animate-spin' />
                    ) : (
                      <Trash2 className='h-4 w-4' />
                    )}
                    Move to trash
                  </button>
                </>
              ) : (
                <>
                  <button
                    className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                    onClick={handleRestore}
                    disabled={loadingRestore}
                  >
                    {loadingRestore ? (
                      <LoaderCircle className='h-4 w-4 animate-spin' />
                    ) : (
                      <RotateCcw className='h-4 w-4 rotate-18' />
                    )}
                    Restore
                  </button>

                  <button
                    className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] text-red-400 hover:bg-gray-50'
                    onClick={() => setConfirmDeleteDialog(true)}
                  >
                    {isLoading ? (
                      <LoaderCircle className='h-4 w-4 animate-spin' />
                    ) : (
                      <Trash2 className='h-4 w-4' />
                    )}
                    Delete
                  </button>
                </>
              )}
            </PopoverContent>
          </Popover>
        </div>

        {!isTrashEnabled && (
          <RenameDialog
            key={folder.id} // Ensure the dialog resets when a different folder is selected
            open={isRenameOpen}
            currentFileName={folder?.name}
            onRename={handleRename}
            onOpenChange={setIsRenameOpen}
            isLoading={isLoading}
          />
        )}

        {isTrashEnabled && (
          <DeleteConfirmDialog
            itemName={folder.name}
            open={confirmDeleteDialog}
            onOpenChange={setConfirmDeleteDialog}
            onConfirm={handleDeletePermanent}
            isLoading={loadingDelete}
          />
        )}
      </Card>
    </Link>
  )
}
