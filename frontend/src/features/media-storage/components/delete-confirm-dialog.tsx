import { AlertTriangle, LoaderCircle, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface DeleteConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  title?: string
  description?: string
  itemName?: string
  isLoading?: boolean
}

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  title = 'Delete Item',
  description,
  itemName,
  isLoading = false,
}: DeleteConfirmDialogProps) {
  const defaultDescription = itemName
    ? `Are you sure you want to delete "${itemName}"? This action cannot be undone.`
    : 'Are you sure you want to delete this item? This action cannot be undone.'

  const handleConfirm = () => {
    onConfirm()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className='sm:max-w-md'
        onClick={(e) => {
          e.stopPropagation()
        }}
      >
        <DialogHeader>
          <div className='flex items-center gap-3'>
            <div className='bg-destructive/10 flex h-10 w-10 items-center justify-center rounded-full'>
              <AlertTriangle className='text-destructive h-5 w-5' />
            </div>
            <div>
              <DialogTitle className='text-left'>{title}</DialogTitle>
            </div>
          </div>
          <DialogDescription className='pt-2 text-left'>
            {description || defaultDescription}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className='flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2'>
          <Button
            variant='outline'
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            variant='destructive'
            onClick={handleConfirm}
            disabled={isLoading}
          >
            {isLoading ? (
              <LoaderCircle className='h-4 w-4 animate-spin' />
            ) : (
              <Trash2 className='h-4 w-4' />
            )}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
