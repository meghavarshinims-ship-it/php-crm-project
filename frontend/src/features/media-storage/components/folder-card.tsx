import { Folder as FolderIcon, MoreHorizontal } from 'lucide-react'
import { Card } from '@/components/ui/card'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Folder } from '../types'

export const FolderCard = ({
  folder,
  onSelect,
  onDelete,
  onRename,
}: {
  folder: Folder
  onSelect?: (folder: Folder) => void
  onRename?: (folder: Folder) => void
  onDelete?: (folder: Folder) => void
}) => {
  return (
    <Card
      className='flex w-full cursor-pointer flex-col justify-between rounded-lg border border-gray-200 bg-white px-2 py-2 shadow-sm transition-shadow hover:shadow-md'
      onClick={() => onSelect?.(folder)}
    >
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-3 overflow-hidden'>
          <FolderIcon width={24} fill='bg-primary' />
          <div className='overflow-hidden'>
            <p className='truncate font-medium'>{folder.name}</p>
            <p className='truncate text-sm text-gray-500'>
              {folder.assetCount} Assets
            </p>
          </div>
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <button className='rounded p-1 hover:bg-gray-100'>
              <MoreHorizontal className='h-4 w-4' />
            </button>
          </PopoverTrigger>

          <PopoverContent align='end' side='bottom' className='w-32 p-0'>
            <button
              className='w-full px-3 py-2 text-left text-sm hover:bg-gray-50'
              onClick={() => onRename?.(folder)}
            >
              Rename
            </button>
            <button
              className='w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-gray-50'
              onClick={() => onDelete?.(folder)}
            >
              Delete
            </button>
          </PopoverContent>
        </Popover>
      </div>
    </Card>
  )
}
