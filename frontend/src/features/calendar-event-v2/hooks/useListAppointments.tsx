import { useQuery } from '@tanstack/react-query'
import { listRawAppointments } from '../api/list-appointments'

export const useListAppointments = (params: {
  calendar_id?: string
  team_member?: string
  start_date?: string
  end_date?: string
}) => {
  console.log(`@appointment-params`, params)
  return useQuery({
    queryKey: ['list-appointments', params],
    queryFn: () => listRawAppointments(params),
  })
}
