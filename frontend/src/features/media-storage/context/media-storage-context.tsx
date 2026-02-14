import { createContext, useContext, useState, ReactNode, useEffect } from 'react'
import { useParams, useNavigate } from '@tanstack/react-router'
import { toast } from '@/lib/toast-utils'
import { useCreateFolder } from '../hooks/useCreateFolder'
import { useDebounce } from '../hooks/useDebounce'
import { useDownloadFile } from '../hooks/useDownload'
import { useDriveStatus } from '../hooks/useDriveStatus'
import { useListFiles, useListFolders } from '../hooks/useListFiles'
import { useSetStorageProvider } from '../hooks/useSetStorageProvider'
//import { useUploadFile } from '../hooks/useUploadFile'
import { DriveStatusResponse, STORAGE_PROVIDERS } from '../types'
import { useDisconnectProvider } from '../hooks/useDisconnectProvider'
import { ListFilesParams } from '../api/list-files'
import { useChunkUploadMutation } from '../hooks/useChunkUploadMutation'
import { useTranslation } from 'react-i18next'
import { handleApiError } from '@/lib/api'

type ViewMode = 'grid' | 'list'

interface MediaStorageContextValue {
  driveStatus: ReturnType<typeof useDriveStatus>
  files: ReturnType<typeof useListFiles>
  fetchNextPage: () => void
  hasNextPage: boolean
  isFetchingNextPage: boolean
  folders: ReturnType<typeof useListFolders>

  search: string
  sortBy: string
  viewMode: ViewMode
  isLoading?: boolean
  isfolderLoading?: boolean
  isdownloadLoading?: boolean
  disconnecting?: boolean
  isTrashEnabled?: boolean
  storageProvider?: DriveStatusResponse
  updatingStorageProvider?: boolean
  targetProvider?: STORAGE_PROVIDERS | null
  currentUrlStorage?: string

  onSearch: (query: string) => void
  handleSort: (value: string) => void
  handleChangeViewMode: (mode: ViewMode) => void
  handleChangeDrive: (value: STORAGE_PROVIDERS) => void
  handleCreateFolder: (name: string) => Promise<void>
  handleUploadFiles: (files: FileList) => Promise<void>
  handleDownloadFile: (id: string, fileName: string) => Promise<void>
  handleTrashView: (checked: boolean) => void
  handleDisconnectDrive: () => Promise<void>

  params: ListFilesParams
  setParams: React.Dispatch<React.SetStateAction<ListFilesParams>>
  allowedExtensions: string[]
  progress: Record<string, number>;
  setUploadProgress: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}

const MediaStorageContext = createContext<MediaStorageContextValue | undefined>(undefined)

export const MediaStorageProvider = ({ children }: { children: ReactNode }) => {
  const { i18n, t } = useTranslation();
  const { folderId: rawFolderId, storage } = useParams({
    from: '/$identifier/_authenticated/media-storage/$storage/$folderId/',
  })

  const lastFolder = !rawFolderId || rawFolderId === 'home' ? 'root' : rawFolderId
  const isTrashView = lastFolder === 'trash'



  // MAIN PARAM STATE
  const [params, setParams] = useState<ListFilesParams>({
    folder: lastFolder,
    search: '',
    sort_by: 'name',
    sort_direction: 'asc',
    page: 1,
    per_page: 30,
    trashView: isTrashView,
    lang: i18n.language
  })

  useEffect(() => {
    setParams(prev => ({ ...prev, lang: i18n.language }))
  }, [i18n.language])


  useEffect(() => {
    const newFolder = !rawFolderId || rawFolderId === 'home' ? 'root' : rawFolderId
    const trash = newFolder === 'trash'

    setParams(prev => ({
      ...prev,
      folder: newFolder,
      trashView: trash,
      page: 1,
    }))


  }, [rawFolderId])

  // Local UI State
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('name-asc')
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    return (localStorage.getItem("viewMode") as ViewMode) || "grid";
  });

  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [targetProvider, setTargetProvider] = useState<STORAGE_PROVIDERS | null>(null);



  const allowedExtensions = [
    // Images
    ".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".svg",
    // Video
    ".mp4", ".mov", ".avi", ".mkv", ".wmv",
    // Audio
    ".mp3", ".wav", ".aac", ".m4a",
    // Documents
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".csv",
    // Compressed
    ".zip", ".rar"
  ];


  const debouncedSearchValue = useDebounce(search, 500)
  const driveStatus = useDriveStatus()
  const { mutateAsync: createFolder, isPending: isfolderLoading } = useCreateFolder()
  //const { mutateAsync: upload, isPending: uploadingFile } = useUploadFile()
  const { mutateAsync: download, isPending: loadingDownload } = useDownloadFile()
  const { mutateAsync: setStorageProvider, isPending: updatingStorageProvider } = useSetStorageProvider()
  const { mutateAsync: disconnectProvider, isPending: disconnecting } = useDisconnectProvider(handleChangeDrive)
  const chunkUpload = useChunkUploadMutation(setUploadProgress);

  const navigate = useNavigate()
  const { identifier } = useParams({
    from: '/$identifier/_authenticated/media-storage/$storage/$folderId/',
  })

  // Sync URL with actual storage provider
  useEffect(() => {
    // Don't redirect while updating provider to avoid race conditions
    if (updatingStorageProvider) return

    if (driveStatus.data?.provider && !driveStatus.isLoading) {
      const actualProvider = driveStatus.data.provider.toLowerCase().replace(/_/g, '-')
      const currentUrlProvider = storage?.toLowerCase()

      // Cache the provider in localStorage for sidebar use
      localStorage.setItem('media_storage_provider', actualProvider)

      // Always redirect to match actual provider (including 'none')
      if (actualProvider !== currentUrlProvider) {

        navigate({
          to: `/${identifier}/media-storage/${actualProvider}/${'home'}`,
          replace: true,
        })
      }
    }
  }, [driveStatus.data?.provider, driveStatus.isLoading, updatingStorageProvider, storage, identifier, navigate])


  useEffect(() => {
    setParams(prev => ({ ...prev, search: debouncedSearchValue, page: 1, pageToken: null }))
  }, [debouncedSearchValue])

  const onSearch = (query: string) => setSearch(query)

  const handleSort = (value: string) => {
    setSortBy(value)
    const [sort_by, sort_direction] = value.split('-') as [string, 'asc' | 'desc']
    setParams(prev => ({ ...prev, sort_by, sort_direction, page: 1, pageToken: null }))
  }

  useEffect(() => {
    localStorage.setItem("viewMode", viewMode);
  }, [viewMode]);

  const handleChangeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
  };

  const storage_provider_labels: Record<STORAGE_PROVIDERS, string> = {
    [STORAGE_PROVIDERS.GOOGLE_DRIVE]: "Google Drive",
    [STORAGE_PROVIDERS.FILESENTRY]: "Files Entry",
    [STORAGE_PROVIDERS.DROPBOX]: "Dropbox",
    [STORAGE_PROVIDERS.NONE]: "None"
  }

  async function handleChangeDrive(value: STORAGE_PROVIDERS) {
    try {
      if (!value.trim().length) return
      setTargetProvider(value)
      await setStorageProvider(value)
      const providerLabel = storage_provider_labels[value] ?? value
      toast.success(`${t('assets.switched_to', 'Switched to')} ${providerLabel}`, { duration: 5000 })
    } catch {
      toast.error(t('common.error_update_storge_provider'))
    } finally {
      setTargetProvider(null)
    }
  }

  const handleCreateFolder = async (name: string) => {
    try {
      await createFolder({ name, parentId: lastFolder })
      toast.success(t('common.folder_created_succesfully'), { duration: 3000 })
    } catch (error) {
      toast.error(handleApiError(error), { duration: 3000 })
    }
  }

  const handleUploadFiles = async (files: FileList, parentIds: string[] = []) => {
    const fileArray = Array.from(files);
    if (fileArray.length > 20) {
      toast.error(t('common.max_upload_file_limit'), {
        duration: 4000,
      });
      return;
    }

    const validFiles: File[] = [];
    const invalidFiles: string[] = [];

    for (const file of fileArray) {
      const ext = "." + file.name.split(".").pop()?.toLowerCase();

      if (allowedExtensions.includes(ext)) {
        validFiles.push(file);
      } else {
        invalidFiles.push(file.name);
      }
    }

    if (invalidFiles.length > 0) {
      toast.error(`${t('common.un_supported_files')} ${invalidFiles.join(", ")}`, {
        duration: 4000,
      });
    }

    if (validFiles.length > 0) {
      const dt = new DataTransfer();
      validFiles.forEach((f) => dt.items.add(f));
      await handleUploadFilesAfterValid(dt.files, parentIds);
    }
  };

  const handleUploadFilesAfterValid = (filesList: FileList, parentIds: string[] = []) => {
    if (!filesList || filesList.length === 0) return;

    const files = Array.from(filesList);

    // Initialize progress for all files
    setUploadProgress(prev => {
      const updated = { ...prev };
      files.forEach(file => updated[file.name] = 0);
      return updated;
    });

    chunkUpload.mutate({
      files,
      parentId: lastFolder,
      parentIds
    });
  };



  /* const handleUploadFilesAfterValid = async (filesList: FileList) => {
     try {
       const fd = new FormData()
       for (const file of filesList) fd.append('file[]', file)
       fd.append('parent_id',lastFolder)
       await upload(fd)
       toast.success(`${filesList.length} file(s) uploaded!`, {duration:3000})
     } catch {
       toast.error('Error uploading files', {duration:3000})
     }
   }*/



  const handleDownloadFile = async (id: string, fileName: string) => {
    await download({ id, name: fileName })
  }

  const handleTrashView = (checked: boolean) => {
    setParams(prev => ({ ...prev, trashView: checked, folder: checked ? 'trash' : 'root' }))
  }

  const handleDisconnectDrive = async () => {
    try {
      if (!parsedStorage) return
      await disconnectProvider(parsedStorage)
      const providerLabel = storage_provider_labels[parsedStorage] ?? parsedStorage
      toast.success(`${providerLabel} disconnected`, { duration: 3000 })
    } catch {
      toast.error('Failed to disconnect', { duration: 3000 })
    }
  }


  const parsedStorage = storage
    ?.toUpperCase()
    .replace(/-/g, '_') as STORAGE_PROVIDERS

  const folderParams = { ...params, page: 1, per_page: 0 }
  const filesQuery = useListFiles(params, parsedStorage)
  const value: MediaStorageContextValue = {
    driveStatus,
    files: filesQuery,
    fetchNextPage: filesQuery.fetchNextPage,
    hasNextPage: filesQuery.hasNextPage,
    isFetchingNextPage: filesQuery.isFetchingNextPage,
    folders: useListFolders(folderParams, parsedStorage),
    search,
    sortBy,
    viewMode,
    isTrashEnabled: params.trashView,
    storageProvider: driveStatus?.data,
    updatingStorageProvider,
    targetProvider,
    // isLoading: uploadingFile,
    isdownloadLoading: loadingDownload,
    isfolderLoading,
    disconnecting,
    params,
    setParams,
    onSearch,
    handleSort,
    handleChangeViewMode,
    handleChangeDrive,
    handleCreateFolder,
    handleUploadFiles,
    handleDownloadFile,
    handleTrashView,
    handleDisconnectDrive,
    allowedExtensions,
    progress: uploadProgress,
    setUploadProgress
  }

  return <MediaStorageContext.Provider value={value}>{children}</MediaStorageContext.Provider>
}

export const useMediaStorage = () => {
  const { t } = useTranslation()
  const ctx = useContext(MediaStorageContext)
  if (!ctx) throw new Error(t('common.use_media_storage_inside_provoder'))
  return ctx
}
