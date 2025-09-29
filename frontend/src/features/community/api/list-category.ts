import axios from 'axios'
import { CategoryResponse } from '../types'

export const listCategories = async () => {
  const { data } = await axios.get<CategoryResponse>(
    `/dropdown/gellary_categories/home_design`
  )
  return data.data
}
