import { useQuery } from '@tanstack/react-query'
import { getDriveStatus } from '../api'

export const useDriveStatus = () => {
  return useQuery({
    queryKey: ['drive-status'],
    queryFn: getDriveStatus,
    // staleTime: 1000 * 60, // 1 minute (optional)
    retry: 1, // retry once if it fails
  })
}
