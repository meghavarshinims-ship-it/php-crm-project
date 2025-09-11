'use client'

import { useState } from 'react'
import { X, Check, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface RenameDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentFileName: string
  onRename: (newName: string) => Promise<void>
  isLoading?: boolean
}

export function RenameDialog({
  open,
  onOpenChange,
  currentFileName,
  onRename,
  isLoading = false,
}: RenameDialogProps) {
  const [fileName, setFileName] = useState(currentFileName)

  const handleSave = async () => {
    if (fileName.trim()) {
      await onRename(fileName.trim())
      onOpenChange(false)
      setFileName('')
    }
  }

  const handleCancel = () => {
    setFileName(currentFileName)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className='sm:max-w-md'
        onClick={(e) => e.stopPropagation()}
        hideClose
      >
        <DialogHeader className='flex flex-row items-center justify-between space-y-0 pb-4'>
          <DialogTitle className='text-xl font-semibold'>Rename</DialogTitle>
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
          <div className='space-y-2'>
            <Label
              htmlFor='fileName'
              className='text-muted-foreground text-sm font-medium'
            >
              File Name
            </Label>
            <Input
              id='fileName'
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className='text-primary-700 border-blue-100 bg-blue-50'
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSave()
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
              <X className='h-4 w-4' />
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              className='bg-primary flex items-center gap-2'
              disabled={isLoading}
            >
              {isLoading ? (
                <LoaderCircle className='h-4 w-4 animate-spin' />
              ) : (
                <Check className='h-4 w-4' />
              )}
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
