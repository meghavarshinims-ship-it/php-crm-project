import axios from 'axios'
import { CategoryResponse } from '../types'

export const listCategories = async (type:string) => {
  const { data } = await axios.get<CategoryResponse>(
    `/dropdown/gellary_categories/${type === 'community' ? 'community' : 'model_home'}`
  )
  return data.data
}
