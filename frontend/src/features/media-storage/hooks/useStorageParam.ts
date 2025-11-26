import { useParams } from '@tanstack/react-router'
import { STORAGE_PROVIDERS } from '../types'

export default function useStorageParam() {
  const { storage, folderId } = useParams({
    from: '/$identifier/_authenticated/media-storage/$storage/$folderId/',
  })

  const parsedStorage = storage
    ?.toUpperCase()
    .replace(/-/g, '_') as STORAGE_PROVIDERS


  const currentFolder = folderId=='home' ? 'root' : folderId

  return { storage: parsedStorage, currentFolder }
}
