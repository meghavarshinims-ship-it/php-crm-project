import axios from 'axios'

export const addFile = async (id: string, type:string, data: FormData, fileId?: string) => {

    const link = type === 'community'
    ? `community-file-management` : `lot-file-management`;

  if (fileId) {
    const { data: response } = await axios.post(
      `/${link}/${id}/files/${fileId}`,
      data
    )
    return response
  }
  const { data: response } = await axios.post(
    `/${link}/${id}/files`,
    data
  )
  return response
}
