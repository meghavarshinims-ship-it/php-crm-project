import { useQuery } from '@tanstack/react-query'
import { listCategories } from '../api/list-category'

export default function useListCategories() {
  return useQuery({
    queryKey: ['list-homes-categories'],
    queryFn: () => listCategories(),
  })
}
