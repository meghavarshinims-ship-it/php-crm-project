import { useQuery } from '@tanstack/react-query'
import { listStatus } from '../api/list-status'

export const useListStatus = () => {
  return useQuery({
    queryKey: ['list-status'],
    queryFn: () => listStatus(),
  })
}
