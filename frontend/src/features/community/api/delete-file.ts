import axios from 'axios'
import { getGalleryType } from '../types';

export const deleteFile = async (type:string,community_id: string, file_id: string) => {

  const { data } = await axios.delete(
    `/${getGalleryType(type)}/${community_id}/files/${file_id}`
  )
  return data
}
