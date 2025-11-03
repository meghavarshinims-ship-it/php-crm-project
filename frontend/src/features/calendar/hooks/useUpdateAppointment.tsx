import { useMutation } from '@tanstack/react-query'
//import { Appointment, updateAppointment } from '../api/update-appointment'

export const useUpdateAppointment = () => {
   return useMutation({
  //   mutationFn: (payload: Appointment) => updateAppointment(payload),
  //   onSuccess: () => {},
   })
}
