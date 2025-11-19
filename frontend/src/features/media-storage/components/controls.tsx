import { useRef } from 'react'
import clsx from 'clsx'
import { FolderPlus, Grid3X3, List, LoaderCircle, Plus,LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useMediaStorage } from '../context/media-storage-context'


export const MediaStorageControls = ({
  sortBy,
  onSort,
  viewMode,
  onViewModeChange,
  onAddFile,
  onAddFolder,
  isLoading,
}: {
  sortBy: string
  onSort: (value: string) => void
  viewMode: 'grid' | 'list'
  onViewModeChange: (mode: 'grid' | 'list') => void
  onAddFile?: (files: FileList) => void
  onAddFolder?: () => void
  onTrashClick?: () => void
  isLoading?: boolean
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null)
  const { isTrashEnabled, handleTrashView, storageProvider,handleDisconnectDrive,disconnecting } = useMediaStorage()
  return (
    <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
      <Select value={sortBy} onValueChange={onSort}>
        <SelectTrigger className='w-full md:w-48'>
          <SelectValue placeholder='Sort by' />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='name-asc'>Name: A to Z</SelectItem>
          <SelectItem value='name-desc'>Name: Z to A</SelectItem>
          {/* <SelectItem value='timestamp-asc'>Date: Newest</SelectItem>
          <SelectItem value='timestamp-desc'>Date: Oldest</SelectItem>
          <SelectItem value='size-desc'>Size: Largest</SelectItem>
          <SelectItem value='size-asc'>Size: Smallest</SelectItem> */}
        </SelectContent>
      </Select>

      <div className='flex flex-wrap items-center gap-2'>
        <input
          type='file'
          className='hidden'
          ref={fileRef}
          onChange={(e) =>
            e.target?.files ? onAddFile?.(e.target.files) : null
          }
        />
        <Button
          onClick={() => {
            fileRef?.current?.click()
          }}
          className='bg-primary'
          disabled={isLoading}
        >
          {isLoading ? (
            <LoaderCircle className='h-4 w-4 animate-spin' />
          ) : (
            <Plus className='mr-2 h-4 w-4' />
          )}
          Add File
        </Button>

        <Button variant='outline' onClick={onAddFolder}>
          <FolderPlus className='mr-2 h-4 w-4' />
          Add Folder
        </Button>
        {/* <Button variant='outline' onClick={onTrashClick}>
          <Trash2 className='mr-2 h-4 w-4' />
          Trash
        </Button> */}

        <div className='bg-white'>
          <ToggleGroup
            type='single'
            value={viewMode}
            onValueChange={(value) =>
              value && onViewModeChange(value as 'grid' | 'list')
            }
            className='overflow-hidden rounded-2xl shadow-sm'
          >
            <ToggleGroupItem
              value='list'
              aria-label='List view'
              className={clsx('px-4 py-2', viewMode === 'list' && 'bg-primary')}
            >
              <List className='h-4 w-4' />
            </ToggleGroupItem>
            <ToggleGroupItem
              value='grid'
              aria-label='Grid view'
              className={clsx('px-4 py-2', viewMode === 'grid' && 'bg-primary')}
            >
              <Grid3X3 className='h-4 w-4' />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className='flex items-center space-x-2'>
          <Label htmlFor='airplane-mode'>View Trash</Label>
          <Switch
            id='airplane-mode'
            checked={isTrashEnabled}
            onCheckedChange={handleTrashView}
          />
        </div>
           <div className='flex items-center space-x-2'>
          { storageProvider?.provider === 'GOOGLE_DRIVE' && 
           <Button
              onClick={handleDisconnectDrive}
             variant='outline'
              disabled={disconnecting}
            >
              {disconnecting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> :   <LogOut className="mr-2 h-4 w-4" />}
               Disconnect
            </Button>
        }
        </div>

      </div>
    </div>
  )
}
