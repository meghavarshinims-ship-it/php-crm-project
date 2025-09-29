import { useQuery } from '@tanstack/react-query'
import { listCommunity } from '../api/list-community'
import { CommunityResponse } from '../types'

export default function useListCommunity({
  page,
  q,
  status,
}: {
  page: number
  q?: string
  status?: string
}) {
  return useQuery<CommunityResponse>({
    queryKey: ['list-community', page, q, status],
    queryFn: () => listCommunity({ page, q, status }),
    placeholderData: (old: CommunityResponse | undefined) => old,
    staleTime: 1000 * 60, // ✅ cache for 1 min (optional)
  })
}
