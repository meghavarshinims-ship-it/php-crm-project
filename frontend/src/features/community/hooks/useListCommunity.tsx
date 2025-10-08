import { useQuery } from '@tanstack/react-query'
import { listCommunity } from '../api/list-community'
import { CommunityResponse } from '../types'

export default function useListCommunity({
  page,
  q,
  status,
  statusAI
}: {
  page: number
  q?: string
  status?: string
  statusAI?:string
}) {
  return useQuery<CommunityResponse>({
    queryKey: ['list-community', page, q, status,statusAI],
    queryFn: () => listCommunity({ page, q, status,statusAI }),
    placeholderData: (old: CommunityResponse | undefined) => old,
    staleTime: 1000 * 60, // ✅ cache for 1 min (optional)
  })
}
