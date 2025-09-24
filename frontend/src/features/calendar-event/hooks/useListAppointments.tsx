import { useQuery } from '@tanstack/react-query'
import { listAppointments } from '../api/list-appointments'

export const useListAppointments = (params: {
  calendar_id?: string
  team_member?: string
}) => {
  return useQuery({
    queryKey: ['list-appointments', params],
    queryFn: () => listAppointments(params),
  })
}
