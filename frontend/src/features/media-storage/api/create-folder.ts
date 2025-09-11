import axios from 'axios'

export const createFolder = async (name: string, parentId?: string) => {
  const { data } = await axios.post('/drive-folder', {
    name,
    parent_id: parentId,
  })
  return data
}
