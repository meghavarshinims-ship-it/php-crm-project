import { useRef } from 'react'
import { FolderPlus, LoaderCircle, Plus,LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useMediaStorage } from '../context/media-storage-context'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Trash2 } from 'lucide-react'
import { useParams,useNavigate } from '@tanstack/react-router'

export const MediaStorageControls = ({
  sortBy,
  onSort,

  onAddFile,
  onAddFolder,
  isLoading,
    searchQuery,
  onSearch,
}: {
  sortBy: string
  onSort: (value: string) => void
  onAddFile?: (files: FileList) => void
  onAddFolder?: () => void
  onTrashClick?: () => void
  isLoading?: boolean
    searchQuery: string
  onSearch: (query: string) => void
   isTrashEnabled?: boolean
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null)
  const { isTrashEnabled, storageProvider,handleDisconnectDrive,disconnecting } = useMediaStorage()

    const navigate = useNavigate()
  const { identifier, storage } = useParams({
    from: "/$identifier/_authenticated/media-storage/$storage/$folderId/",
  })


   return (
    <div className='flex flex-col md:flex-row md:items-center md:justify-between'>
      {/* Left side: Search and Sort */}
      <div className='flex items-center gap-4'>
        <div className='relative flex-1 md:w-80'>
          <Search className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
          <Input
            placeholder='Search'
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            className='pl-10'
          />
        </div>

        <Select value={sortBy} onValueChange={onSort} >
          <SelectTrigger className='md:w-48'>
            <SelectValue placeholder='Sort by' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='name-asc'>Name: A to Z</SelectItem>
            <SelectItem value='name-desc'>Name: Z to A</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Right side: Add File, Add Folder, Trash, etc. */}
      <div className='flex items-center gap-4'>
        {/* Add File and Folder Controls */}
        {!isTrashEnabled && (
          <>
            <input
              type='file'
              className='hidden'
              ref={fileRef}
              multiple
              onChange={(e) => e.target?.files ? onAddFile?.(e.target.files) : null}
            />
            <Button
              onClick={() => fileRef?.current?.click()}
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
          </>
        )}

        {/* Trash Button */}
        <Button
          variant='outline'
          onClick={() => navigate({ to: `/${identifier}/media-storage/${storage}/trash` })}
        >
          <Trash2 className='mr-2 h-4 w-4' />
          Trash
        </Button>

   

        {/* Disconnect button (Google Drive) */}
        <div className='flex items-center space-x-2'>
          {storageProvider?.provider === 'GOOGLE_DRIVE' && (
            <Button onClick={handleDisconnectDrive} variant='outline' disabled={disconnecting}>
              {disconnecting ? (
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="mr-2 h-4 w-4" />
              )}
              Disconnect
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
