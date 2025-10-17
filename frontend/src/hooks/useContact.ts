import { useQuery } from '@tanstack/react-query'
import { getContactsForAppointment } from '@/api/contact'

export const useContacts = (params: any) => {
  return useQuery({
    queryKey: ['contacts', params],
    queryFn: async () => getContactsForAppointment(params),
  })
}
