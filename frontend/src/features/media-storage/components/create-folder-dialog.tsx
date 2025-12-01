'use client'

import { useState } from 'react'
import { LoaderCircle, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface CreateFolderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreateFolder: (folderName: string) => Promise<void>
  isLoading?: boolean
}

export function CreateFolderDialog({
  open,
  onOpenChange,
  onCreateFolder,
  isLoading = false,
}: CreateFolderDialogProps) {
  const [folderName, setFolderName] = useState('')

  const handleCreate = async () => {
    if (folderName.trim()) {
      await onCreateFolder(folderName.trim())
      setFolderName('')
      onOpenChange(false)
    }
  }

  const handleCancel = () => {
    setFolderName('')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md' hideClose>
        <DialogHeader className='flex flex-row items-center justify-between space-y-0 pb-0'>
          <DialogTitle className='text-xl font-semibold'>
            Create Folder
          </DialogTitle>
          <Button
            variant='ghost'
            size='icon'
            className='h-6 w-6 rounded-full'
            onClick={() => onOpenChange(false)}
          >
            <X className='h-4 w-4' />
          </Button>
        </DialogHeader>

        <div className='space-y-4'>
          <div className='mb-2'>
            <Label
              htmlFor='folderName'
              className='text-muted-foreground text-sm font-medium mb-1'
            >
              Folder Name<span className='text-red-500 -ml-2'>*</span>
            </Label>
            <Input
              id='folderName'
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              placeholder='Enter folder name'
              className='border-gray-200'
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleCreate()
                }
              }}
            />
          </div>

          <div className='flex justify-end gap-3 pt-4'>
            <Button
              variant='outline'
              onClick={handleCancel}
              className='flex items-center gap-2 bg-transparent'
            >
              <X className='h-4 w-4 hidden' />
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={!folderName.trim() || isLoading}
              className='flex items-center gap-2'
            >
              {isLoading ? (
                <LoaderCircle className='h-4 w-4 animate-spin' />
              ) : (
                <Plus className='h-4 w-4 hidden' />
              )}
              Create
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
