import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { STORAGE_PROVIDERS } from '../types'
import StorageToggle from './drive-status'

export const MediaStorageHeader = ({
  searchQuery,
  onSearch,
  handleChangeDrive,
  isLoading = false,
  storageDrive,
}: {
  searchQuery: string
  onSearch: (query: string) => void
  handleChangeDrive: (value: STORAGE_PROVIDERS) => void
  isLoading?: boolean
  storageDrive: string
}) => (
  <header className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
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
    </div>

    <div className='flex items-center gap-4'>
      {/* <span className='text-primary text-lg font-semibold'>filesentry</span>
      <Switch />
      <GoogleDriveIcon className='h-6 w-6 text-green-600' /> */}
      <StorageToggle
        value={storageDrive}
        handleChange={handleChangeDrive}
        loading={isLoading}
      />
    </div>
  </header>
)
