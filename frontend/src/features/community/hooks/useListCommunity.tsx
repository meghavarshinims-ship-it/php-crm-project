import { useQuery } from '@tanstack/react-query'
import { listCommunity } from '../api/list-community'
import { CommunityResponse } from '../types'

export default function useListCommunity({
  page,
  q,
  statusAI,
  agent,
  lang
}: {
  page: number
  q?: string
  statusAI?:string
  agent?:string
  lang: string
}) {
  return useQuery<CommunityResponse>({
    queryKey: ['list-community', page, q,statusAI,agent,lang],
    queryFn: () => listCommunity({ page, q,statusAI,agent,lang }),
    placeholderData: (old: CommunityResponse | undefined) => old,
    staleTime: 1000 * 60, // ✅ cache for 1 min (optional)
  })
}
