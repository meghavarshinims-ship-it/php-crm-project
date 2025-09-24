'use client'

import { Button } from '@/components/ui/button'
import type { BookingData } from './appointment-booking'
import { useAppointments } from './appointment-provider'
import { AppointmentSidebar } from './appointment-sidebar'
import { Calendar } from './calendar'
import { TimeSlots } from './time-slots'

interface AppointmentStepProps {
  bookingData: BookingData
  onDataChange: (data: Partial<BookingData>) => void
  onNext: () => void
}

export function AppointmentStep({ onNext }: AppointmentStepProps) {
  const { formData } = useAppointments()
  const isNextEnabled =
    formData.start_time && formData.selected_time?.trim().length

  return (
    <div className='grid gap-8 lg:grid-cols-3'>
      <div className='lg:col-span-1'>
        <AppointmentSidebar />
      </div>

      <div className='space-y-8 lg:col-span-2'>
        <div>
          <h1 className='text-foreground mb-2 text-2xl font-semibold'>
            Appointment
          </h1>
        </div>

        <div className='grid gap-8 md:grid-cols-2'>
          <div>
            <h2 className='text-foreground mb-4 text-lg font-medium'>
              Select Date & Time
            </h2>
            <p className='text-muted-foreground mb-6 text-sm'>
              Pick a date & time for appointment
            </p>

            <Calendar />
          </div>

          <div>
            <h2 className='text-foreground mb-4 text-lg font-medium'>
              Availability
            </h2>

            <TimeSlots />
          </div>
        </div>

        <div className='flex justify-between pt-6'>
          <Button variant='outline' disabled>
            Cancel
          </Button>
          <Button
            onClick={onNext}
            disabled={!isNextEnabled}
            className='bg-primary hover:bg-primary/90'
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
