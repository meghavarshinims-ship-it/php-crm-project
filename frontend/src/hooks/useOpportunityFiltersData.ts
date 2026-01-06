import { getEmployees } from "@/api/Employee"
import { getSources, getStatuses } from "@/api/Opportunity"
import { useQuery } from "@tanstack/react-query"

export function useFiltersData(lang?: string) {
    const ownersQuery = useQuery({
        queryKey: ["filters", "owners", lang],
        queryFn: () => getEmployees(lang),
        staleTime: 5 * 60 * 1000,
    })

    const statusesQuery = useQuery({
        queryKey: ["filters", "statuses", lang],
        queryFn: () => getStatuses(lang),
        staleTime: 10 * 60 * 1000,
    })

    const sourcesQuery = useQuery({
        queryKey: ["filters", "sources", lang],
        queryFn: () => getSources(lang),
        staleTime: 10 * 60 * 1000,
    })

    return {
        owners: ownersQuery.data ?? [],
        statuses: statusesQuery.data ?? [],
        sources: sourcesQuery.data ?? [],
        isLoading:
            ownersQuery.isLoading ||
            statusesQuery.isLoading ||
            sourcesQuery.isLoading,
    }
}
