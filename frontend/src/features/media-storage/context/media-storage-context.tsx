import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from 'react'
import { useRouter, useSearch } from '@tanstack/react-router'
import { useDebounce } from '../hooks/useDebounce'
import { useDriveStatus } from '../hooks/useDriveStatus'
import { useListFiles } from '../hooks/useListFiles'

type ViewMode = 'grid' | 'list'

interface MediaStorageContextValue {
  // Query state (TanStack managed)
  driveStatus: ReturnType<typeof useDriveStatus>
  files: ReturnType<typeof useListFiles>

  // UI state
  search: string
  sortBy: string
  viewMode: ViewMode

  onSearch: (query: string) => void
  handleSort: (value: string) => void
  handleChangeViewMode: (mode: ViewMode) => void
  handleChangeDrive: (value: string) => void
}

const MediaStorageContext = createContext<MediaStorageContextValue | undefined>(
  undefined
)

export const MediaStorageProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter()
  const queryParams = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })

  // --- API State via React Query ---
  const driveStatus = useDriveStatus()
  const files = useListFiles(queryParams)

  // --- UI State ---
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('name-asc')

  const [viewMode, setViewMode] = useState<ViewMode>('grid')

  // debounced value (only updates after 500ms of no typing)
  const debouncedSearchValue = useDebounce(search, 500)

  useEffect(() => {
    router.navigate({
      to: '/$identifier/media-storage',
      // @ts-ignore
      search: (prev) => ({
        ...prev,
        search: debouncedSearchValue,
      }),
      replace: true,
    })
  }, [debouncedSearchValue, router])

  const onSearch = (query: string) => setSearch(query)
  const handleSort = (value: string) => setSortBy(value)
  const handleChangeViewMode = (mode: ViewMode) => setViewMode(mode)
  const handleChangeDrive = (value: string) => {
    console.log(value)
  }

  const value: MediaStorageContextValue = {
    // API
    driveStatus: driveStatus,
    files: files,

    // UI
    search,
    sortBy,
    viewMode,
    onSearch,
    handleSort,
    handleChangeViewMode,
    handleChangeDrive,
  }

  return (
    <MediaStorageContext.Provider value={value}>
      {children}
    </MediaStorageContext.Provider>
  )
}

// Custom hook
export const useMediaStorage = () => {
  const ctx = useContext(MediaStorageContext)
  if (!ctx) {
    throw new Error('useMediaStorage must be used inside MediaStorageProvider')
  }
  return ctx
}
