import axios from 'axios'

export const deleteFile = async (type:string,community_id: string, file_id: string) => {

   const link = type === 'community'
    ? `community-file-management` : `lot-file-management`;


  const { data } = await axios.delete(
    `/${link}/${community_id}/files/${file_id}`
  )
  return data
}
