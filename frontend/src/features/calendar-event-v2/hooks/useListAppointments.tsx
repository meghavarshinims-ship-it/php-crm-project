import { useQuery } from '@tanstack/react-query'
import { listRawAppointments } from '../api/list-appointments'

export const useListAppointments = (params: {
  calendar_id?: string
  team_member?: string
  start_date?: string
  end_date?: string
},
  lang?: string) => {
  return useQuery({
    queryKey: ['list-appointments', params, lang],
    queryFn: () => listRawAppointments(params, lang),
    enabled: !!(params.start_date && params.end_date)
  })
}
