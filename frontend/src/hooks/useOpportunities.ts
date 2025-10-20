import { getOpportunity } from "@/api/Opportunity"
import { useQuery } from "@tanstack/react-query"

export function useOpportunities(filters: Record<string, string[]>) {
    return useQuery({
        queryKey: ["opportunities", filters],
        queryFn: () => getOpportunity(filters),
        enabled: true,
    })
}
