'use client'

import { useState } from 'react'
import { X, Check, LoaderCircle, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useTranslation } from "react-i18next"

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
  const [error, setError] = useState('')

  const validateFileName = (name: string): boolean => {
    // Allow only alphanumeric characters and spaces
    const regex = /^[a-zA-Z0-9()\s]+$/
    
    if (!name.trim()) {
      setError(isFolder ? 'Folder name is required' : 'File name is required')
      return false
    }

    if (name.trim().length > 50) {
      setError(isFolder ? 'Folder name cannot exceed 50 characters' : 'File name cannot exceed 50 characters')
      return false
    }
    
    if (!regex.test(name)) {
      setError(isFolder 
        ? 'Folder name can only contain letters, numbers, and spaces'
        : 'File name can only contain letters, numbers, and spaces'
      )
      return false
    }
    
    setError('')
    return true
  }

  const handleFileNameChange = (value: string) => {
    setFileName(value)
    if (value.trim()) {
      validateFileName(value)
    } else {
      setError('')
    }
  }

  const handleSave = async () => {
    if (!validateFileName(fileName)) return

    const finalName = isFolder ? fileName.trim() : fileName.trim() + ext

    await onRename(finalName)
    setError('')
    onOpenChange(false)
  }

  const handleCancel = () => {
    setFileName(isFolder ? currentFileName : name)
    setError('')
    onOpenChange(false)
  }
  const { t } = useTranslation();



  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className='sm:max-w-md'
        onClick={(e) => e.stopPropagation()}
        hideClose
      >
        <DialogHeader className='flex flex-row items-center justify-between space-y-0 pb-0'>
          <DialogTitle className='text-xl font-semibold'>
            {isFolder
              ? `${t("common.rename")} ${t("common.folder")}`
              : `${t("common.rename")} ${t("common.file")}`}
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
          <div className='space-y-2 mb-0'>
            <Label
              htmlFor='fileName'
              className='text-muted-foreground text-sm font-medium mb-1'
            >
             {isFolder ? t("assets.folder_name") : t("assets.file_name")}
             <span className='text-red-500 ml-1'>*</span>
            </Label>
            <Input
              id='fileName'
              value={fileName}
              onChange={(e) => handleFileNameChange(e.target.value)}
              placeholder={
                isFolder
                  ? t("assets.placeholder_folder_name")
                  : `${t("common.enter")} ${t("assets.file_name")}`
              }
              className={`text-primary-700 bg-white ${error ? 'border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30' : ''}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSave()
                }
              }}
            />
            {error && (
              <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                <AlertCircle className='h-4 w-4' />
                {error}
              </p>
            )}
          </div>

          <div className='flex justify-end gap-3 pt-4'>
            <Button
              variant='outline'
              onClick={handleCancel}
              className='flex items-center gap-2 bg-transparent'
            >
              <X className='h-4 w-4 hidden' />
                {t("assets.cancel")}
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
                {t("assets.save")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
