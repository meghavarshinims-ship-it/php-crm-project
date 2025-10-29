import { useParams } from '@tanstack/react-router'
import { STORAGE_PROVIDERS } from '../types'

export default function useStorageParam() {
  const { storage, _splat } = useParams({
    from: '/$identifier/_authenticated/media-storage/$storage/$/',
  })

  const parsedStorage = storage
    ?.toUpperCase()
    .replace(/-/g, '_') as STORAGE_PROVIDERS

  const folders = _splat ? _splat.split('/') : []
  const currentFolder = folders.length > 0 ? folders[folders.length - 1] : null

  return { storage: parsedStorage, currentFolder }
}
