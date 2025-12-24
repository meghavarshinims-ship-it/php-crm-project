import { useQuery } from '@tanstack/react-query'
import { getDriveStatus } from '../api'

export const useDriveStatus = () => {
  return useQuery({
    queryKey: ['drive-status'],
    queryFn: getDriveStatus,
    staleTime: 0, // Always consider data stale to ensure freshness
    refetchOnWindowFocus: true, // Refetch when switching tabs
    refetchOnMount: true, // Refetch when component mounts
    retry: 1, 
  })
}
