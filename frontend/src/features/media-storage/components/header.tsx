import { STORAGE_PROVIDERS } from '../types'
import StorageToggle from './drive-status'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import { useTranslation } from "react-i18next"

export const MediaStorageHeader = ({
  handleChangeDrive,
  isLoading = false,
  storageDrive,
  searchQuery,
  onSearch,
  currentProvider,
}: {
  handleChangeDrive: (value: STORAGE_PROVIDERS) => void
  isLoading?: boolean
  storageDrive: string
  searchQuery: string
  onSearch: (query: string) => void
  currentProvider?: STORAGE_PROVIDERS
}) => {
  const { t } = useTranslation();

  return (
    <header className="bg-white mb-4">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left Side: Search */}
        {/* Left Side: Search */}
        {storageDrive !== STORAGE_PROVIDERS.NONE && (
          <div className='relative w-full md:max-w-md'>
            <Search className='text-zinc-400 absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
            <Input
              placeholder={t("assets.search")}
              value={searchQuery}
              onChange={(e) => onSearch(e.target.value)}
              className='pl-10 h-[42px] rounded-xl border-slate-300 bg-slate-50/50 focus:bg-white transition-all duration-200 w-full'
            />
          </div>
        )}

        {/* Right Side: Storage Toggle */}
        <div className='flex items-center gap-4 w-full md:w-auto justify-end ml-auto'>
          <StorageToggle
            value={storageDrive}
            handleChange={handleChangeDrive}
            loading={isLoading}
            currentProvider={currentProvider}
          />
        </div>
      </div>
    </header>
  )
}
