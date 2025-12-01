
import { STORAGE_PROVIDERS } from '../types'
import StorageToggle from './drive-status'

export const MediaStorageHeader = ({
  handleChangeDrive,
  isLoading = false,
  storageDrive,
}: {
  handleChangeDrive: (value: STORAGE_PROVIDERS) => void
  isLoading?: boolean
  storageDrive: string
}) => (
 <header className="flex flex-col md:flex-row md:items-end md:justify-end gap-4 mb-4">



    <div className='flex items-center gap-4'>
      <StorageToggle
        value={storageDrive}
        handleChange={handleChangeDrive}
        loading={isLoading}
      />
    </div>
  </header>
)
