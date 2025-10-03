import axios from 'axios'
import { CategoryResponse } from '../../types'

export const listCategories = async () => {
  const { data } = await axios.get<CategoryResponse>(
    `/dropdown/gellary_categories/model_home`
  )

  return data.data
}
