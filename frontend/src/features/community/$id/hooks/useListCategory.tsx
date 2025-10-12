import { useQuery } from '@tanstack/react-query'
import { listCategories } from '../../api/list-category'

export default function useListCategories(type:string) {
  return useQuery({
    queryKey: ['list-community-categories',type],
    queryFn: () => listCategories(type),
  })
}
