import axios from 'axios'
import { getGalleryType } from '../types';
export const addFile = async (id: string, type:string, data: FormData, fileId?: string) => {


  if (fileId) {
    const { data: response } = await axios.post(
      `/${getGalleryType(type)}/${id}/files/${fileId}`,
      data
    )
    return response
  }
  const { data: response } = await axios.post(
    `/${getGalleryType(type)}/${id}/files`,
    data
  )
  return response
}
