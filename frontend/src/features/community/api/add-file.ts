import axios from 'axios'

export const addFile = async (id: string, data: FormData, fileId?: string) => {
  if (fileId) {
    const { data: response } = await axios.post(
      `/community-file-management/${id}/files/${fileId}`,
      data
    )
    return response
  }
  const { data: response } = await axios.post(
    `/community-file-management/${id}/files`,
    data
  )
  return response
}
