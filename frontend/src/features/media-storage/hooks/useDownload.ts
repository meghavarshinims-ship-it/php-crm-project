import { useMutation } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { downloadFile } from '../api/download-file'

export function useDownloadFile() {
  const { storage } = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const blob = await downloadFile(storage, id)
      return { blob, name }
    },
    onSuccess: ({ blob, name }) => {
      triggerDownload(blob, name)
    },
  })
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}
