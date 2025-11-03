import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
//import { updateAppointment } from '../api/update-appointment'

export const useUpdateAppointment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    // mutationFn: async ({ id, payload }: { id: string; payload: any }) => {
    //   return updateAppointment(id, payload)
    // },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['list-appointments'] })
      toast.success('Appointment updated successfully', { duration: 3000 })
    },
    onError: () => {
      toast.error('There was an error updating the appointment', {
        duration: 3000,
      })
    },
  })
}
