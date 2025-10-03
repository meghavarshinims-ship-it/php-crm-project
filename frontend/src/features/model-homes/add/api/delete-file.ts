import axios from 'axios'

export const deleteFile = async (homes_id: string, file_id: string) => {
  const { data } = await axios.delete(
    `/model-home-file-management/${homes_id}/files/${file_id}`
  )
  return data
}
