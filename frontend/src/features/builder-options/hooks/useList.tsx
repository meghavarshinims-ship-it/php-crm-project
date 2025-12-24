import { useQuery } from '@tanstack/react-query'
import { listInfo } from '../api/api'

export default function useListInfo(tab: string,page:number, lang?:string) {
  return useQuery({
    queryKey: ['list-builders-settings',tab,page, lang],
    queryFn: () => listInfo(tab,page, lang),

  })
}
