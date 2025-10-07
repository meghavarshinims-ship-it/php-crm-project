import { useQuery } from '@tanstack/react-query'
import { listInfo } from '../api/api'

export default function useListInfo(tab: string,page:number ) {
  return useQuery({
    queryKey: ['list-builders-settings',tab,page],
    queryFn: () => listInfo(tab,page),

  })
}
