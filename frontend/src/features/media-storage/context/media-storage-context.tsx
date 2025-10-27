import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from 'react'
import { useRouter, useSearch } from '@tanstack/react-router'
import { toast } from '@/lib/toast-utils'
import { useCreateFolder } from '../hooks/useCreateFolder'
import { useDebounce } from '../hooks/useDebounce'
import { useDownloadFile } from '../hooks/useDownload'
import { useDriveStatus } from '../hooks/useDriveStatus'
import { useListFiles } from '../hooks/useListFiles'
import { useSetStorageProvider } from '../hooks/useSetStorageProvider'
import { useUploadFile } from '../hooks/useUploadFile'
import { DriveStatusResponse, STORAGE_PROVIDERS } from '../types'

type ViewMode = 'grid' | 'list'

interface MediaStorageContextValue {
  // Query state (TanStack managed)
  driveStatus: ReturnType<typeof useDriveStatus>
  files: ReturnType<typeof useListFiles>

  // UI state
  search: string
  sortBy: string
  viewMode: ViewMode

  isLoading?: boolean
  isTrashEnabled?: boolean
  storageProvider?: DriveStatusResponse
  updatingStorageProvider?: boolean

  onSearch: (query: string) => void
  handleSort: (value: string) => void
  handleChangeViewMode: (mode: ViewMode) => void
  handleChangeDrive: (value: STORAGE_PROVIDERS) => void
  handleCreateFolder: (name: string) => Promise<void>
  handleUploadFiles: (files: FileList) => Promise<void>
  handleDownloadFile: (id: string, fileName: string) => Promise<void>
  handleTrashView: (checked: boolean) => void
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

  useEffect(() => {
    if (driveStatus.isSuccess && !queryParams?.storage) {
      console.log(`@drive-status-update`, driveStatus.data.provider)
      router.navigate({
        from: '/$identifier/media-storage',
        // @ts-ignore
        search: (old) => ({
          ...old,
          storage: driveStatus?.data?.provider,
        }),
      })
    }
  }, [driveStatus])

  // if (driveStatus.isSuccess) {
  //   console.log(`@drive-status-update`, driveStatus.data.provider)
  //   router.navigate({
  //     from: '/$identifier/media-storage',
  //     // @ts-ignore
  //     search: (old) => ({
  //       ...old,
  //       storage: driveStatus?.data?.provider,
  //     }),
  //   })
  // }

  const { mutateAsync: createFolder, isPending: loadingCreateFolder } =
    useCreateFolder()
  const { mutateAsync: upload, isPending: uploadingFile } = useUploadFile()
  const { mutateAsync: download, isPending: loadingDownload } =
    useDownloadFile()
  const {
    mutateAsync: setStorageProvider,
    isPending: updatingStorageProvider,
  } = useSetStorageProvider()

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
  const handleSort = (value: string) => {
    setSortBy(value)
    const [sort_by, sort_direction] = value.split('-')
    router.navigate({
      from: '/$identifier/media-storage',
      // @ts-ignore
      search: (prev) => ({
        ...prev,
        sort_by: sort_by,
        sort_direction: sort_direction,
      }),
    })
  }

  const handleChangeViewMode = (mode: ViewMode) => setViewMode(mode)

  const handleChangeDrive = async (value: STORAGE_PROVIDERS) => {
    try {
      if (!value.trim().length) return
      console.log(`@change-drive`, value)
      router.navigate({
        from: '/$identifier/media-storage',
        // @ts-ignore
        search: (prev) => ({
          ...prev,
          folder: '',
          reset: true,
        }),
        replace: true,
      })
      await setStorageProvider(value)
      toast.success(`Updated storage provider to ${value}`, { duration: 3000 })
    } catch (error) {
      toast.error(`Error while updating storage provider`, { duration: 2000 })
    }
  }

  const handleCreateFolder = async (name: string) => {
    try {
      await createFolder({
        name,
        parentId: queryParams.folder ?? 'root',
      })
      toast.success('Folder created successfully!', { duration: 3000 })
    } catch (error) {
      toast.error('Failed to create folder. Please try again.', {
        duration: 3000,
      })
    }
  }

  const handleUploadFiles = async (files: FileList) => {
    for (const file of files) {
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('parent_id', queryParams.folder ?? 'root')
        await upload(formData)
        toast.success(`${file.name} uploaded successfully!`, { duration: 3000 })
      } catch (error) {
        toast.error(`Error while uploading file ${file.name}`, {
          duration: 3000,
        })
      }
    }
  }

  const handleDownloadFile = async (id: string, fileName: string) => {
    try {
      toast.success(`Downloading "${fileName}"...`, { duration: 3000 })
      await download({
        id,
        name: fileName,
      })
      toast.success(`File downloaded successfully!`, { duration: 3000 })
    } catch (error) {
      toast.error(`Error while downloading file`, { duration: 3000 })
    }
  }

  const handleTrashView = (checked: boolean) => {
    router.navigate({
      from: '/$identifier/media-storage',
      // @ts-ignore
      search: (prev) => ({
        ...prev,
        trashView: checked,
      }),
    })
  }

  const value: MediaStorageContextValue = {
    // API
    driveStatus: driveStatus,
    files: files,
    isTrashEnabled: queryParams.trashView,
    storageProvider: driveStatus?.data,
    updatingStorageProvider: updatingStorageProvider,

    // UI
    search,
    sortBy,
    viewMode,
    isLoading: loadingCreateFolder || uploadingFile || loadingDownload,
    onSearch,
    handleSort,
    handleChangeViewMode,
    handleChangeDrive,
    handleCreateFolder,
    handleUploadFiles,
    handleDownloadFile,
    handleTrashView,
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
