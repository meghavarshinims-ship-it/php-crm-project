import axios from 'axios'
import { CategoryResponse } from '../types'

export const listCategories = async (type:string) => {

  const url_type = type === 'homes' ? 'model_home' : type;

  const { data } = await axios.get<CategoryResponse>(
    `/dropdown/gellary_categories/${url_type}`
  )
  return data.data
}
