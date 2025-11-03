import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
//import { deleteAppointment } from '../api/delete-appointment'

export const useDeleteAppointment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    // mutationFn: async (id: string) => {
    //   return deleteAppointment(id)
    // },
     mutationFn: async () => {
      //return deleteAppointment(id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['list-appointments'] })
      toast.success('Appointment deleted', { duration: 3000 })
    },
    onError: () => {
      toast.error('Error deleting appointment', { duration: 3000 })
    },
  })
}
