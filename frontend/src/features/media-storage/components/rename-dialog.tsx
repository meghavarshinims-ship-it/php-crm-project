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
    isFolder?: boolean
}

function splitNameAndExt(filename: string) {
  const lastDot = filename.lastIndexOf('.')
  if (lastDot === -1) return { name: filename, ext: '' }

  return {
    name: filename.substring(0, lastDot),
    ext: filename.substring(lastDot)
  }
}

export function RenameDialog({
  open,
  onOpenChange,
  currentFileName,
  onRename,
  isLoading = false,
  isFolder=false
}: RenameDialogProps) {


  const { name, ext } = splitNameAndExt(currentFileName)
const [fileName, setFileName] = useState(isFolder ? currentFileName : name)

   const handleSave = async () => {
    if (!fileName.trim()) return

    const finalName = isFolder ? fileName.trim() : fileName.trim() + ext

    await onRename(finalName)
    onOpenChange(false)
  //  setFileName('')
  }

  const handleCancel = () => {
    setFileName(isFolder ? currentFileName : name)
    onOpenChange(false)
  }



  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className='sm:max-w-md'
        onClick={(e) => e.stopPropagation()}
        hideClose
      >
        <DialogHeader className='flex flex-row items-center justify-between space-y-0 pb-0'>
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
          <div className='space-y-2 mb-0'>
            <Label
              htmlFor='fileName'
              className='text-muted-foreground text-sm font-medium mb-1'
            >
              File Name
            </Label>
            <Input
              id='fileName'
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className='text-primary-700'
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
              <X className='h-4 w-4 hidden' />
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              className='bg-primary flex items-center gap-2'
             disabled={isLoading || !fileName.trim()}

            >
              {isLoading ? (
                <LoaderCircle className='h-4 w-4 animate-spin' />
              ) : (
                <Check className='h-4 w-4 hidden' />
              )}
              Save
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
