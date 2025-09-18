import { useMutation } from '@tanstack/react-query'
import { uploadCalendarLogo } from '../api/upload-calendar-logo'

export const useUploadCalendarLogo = () => {
  return useMutation({
    mutationFn: ({
      calendarId,
      file,
      isRemove,
    }: {
      calendarId: string
      file: File
      isRemove: 0 | 1
    }) => uploadCalendarLogo(calendarId, file, isRemove),
  })
}
