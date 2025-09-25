import { useMutation } from '@tanstack/react-query'
import { connectFilesentry } from '../api/connect-storage'

export function useConnectFilesentry() {
  return useMutation({
    mutationFn: connectFilesentry,
  })
}
