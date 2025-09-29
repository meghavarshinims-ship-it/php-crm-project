import axios from 'axios'

export const deleteFile = async (community_id: string, file_id: string) => {
  const { data } = await axios.delete(
    `/community-file-management/${community_id}/files/${file_id}`
  )
  return data
}
