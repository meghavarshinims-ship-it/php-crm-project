import { getEmployees } from "@/api/Employee"
import { getSources, getStatuses } from "@/api/Opportunity"
import { useQuery } from "@tanstack/react-query"

export function useFiltersData() {
    const ownersQuery = useQuery({
        queryKey: ["filters", "owners"],
        queryFn: getEmployees,
        staleTime: 5 * 60 * 1000,
    })

    const statusesQuery = useQuery({
        queryKey: ["filters", "statuses"],
        queryFn: getStatuses,
        staleTime: 10 * 60 * 1000,
    })

    const sourcesQuery = useQuery({
        queryKey: ["filters", "sources"],
        queryFn: getSources,
        staleTime: 10 * 60 * 1000,
    })

    return {
        owners: ownersQuery.data ?? [],
        statuses: statusesQuery.data ?? [],
        sources: sourcesQuery.data ?? [],
        isLoading: ownersQuery.isLoading || statusesQuery.isLoading || sourcesQuery.isLoading,
    }
}
