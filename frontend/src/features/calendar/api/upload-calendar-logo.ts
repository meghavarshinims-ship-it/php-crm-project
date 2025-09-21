import axios from 'axios'

export const uploadCalendarLogo = async (
  calendarId: string,
  file: File,
  isRemove: 0 | 1
) => {
  const formData = new FormData()
  formData.append('logo', file)
  formData.append('remove_logo', isRemove.toString())

  const response = await axios.post(
    `/calendars/${calendarId}/upload-logo`,
    formData
  )

  if (response.status !== 200) {
    throw new Error('Failed to upload logo')
  }

  return response.data.url as string
}
