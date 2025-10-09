import { useQuery } from '@tanstack/react-query'
import { listCommunity } from '../api/list-community'
import { CommunityResponse } from '../types'

export default function useListCommunity({
  page,
  q,
  status,
  statusAI,
  region,
  agent
}: {
  page: number
  q?: string
  status?: string
  statusAI?:string
  region?:string
  agent?:string
}) {
  return useQuery<CommunityResponse>({
    queryKey: ['list-community', page, q, status,statusAI,region,agent],
    queryFn: () => listCommunity({ page, q, status,statusAI,region,agent }),
    placeholderData: (old: CommunityResponse | undefined) => old,
    staleTime: 1000 * 60, // ✅ cache for 1 min (optional)
  })
}
