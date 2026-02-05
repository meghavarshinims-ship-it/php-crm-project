'use client'

import { useState } from 'react'
import { AlertCircle, LoaderCircle, Plus, X } from 'lucide-react'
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
  const [error, setError] = useState('')

  const validateFolderName = (name: string): boolean => {
    // Allow only alphanumeric characters and spaces
    const regex = /^[a-zA-Z0-9\s]+$/
    
    if (!name.trim()) {
      setError(t("assets.folder_name_required"))
      return false
    }

    if (name.trim().length > 50) {
      setError(t("assets.folder_name_exceeds"))
      return false
    }
    
    if (!regex.test(name)) {
      setError(t("assets.capital_folder_name"))
      return false
    }
    
    setError('')
    return true
  }

  const handleFolderNameChange = (value: string) => {
    setFolderName(value)
    if (value.trim()) {
      validateFolderName(value)
    } else {
      setError('')
    }
  }

  const handleCreate = async () => {
    if (validateFolderName(folderName)) {
      await onCreateFolder(folderName.trim())
      setFolderName('')
      setError('')
      onOpenChange(false)
    }
  }

  const handleCancel = () => {
    setFolderName('')
    setError('')
    onOpenChange(false)
  }
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md' hideClose>
        <DialogHeader className='flex flex-row items-center justify-between space-y-0 pb-0'>
          <DialogTitle className='text-xl font-semibold'>
           {t("assets.create_folder")}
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
                 {t("assets.folder_name")}<span className='text-red-500 ml-1'>*</span>
            </Label>
            <Input
              id='folderName'
              value={folderName}
              onChange={(e) => handleFolderNameChange(e.target.value)}
              placeholder={t("assets.placeholder_folder_name")}
              className={`bg-white border-gray-200 ${error ? 'border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30' : ''}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleCreate()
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
               {t("common.cancel")}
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
               {t("assets.button_create")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
