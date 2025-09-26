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
    <div className='bg-card grid h-auto min-h-[600px] gap-8 rounded-xl p-0 shadow-lg lg:grid-cols-3'>
      <div className='border-b p-5 lg:col-span-1 lg:border-r lg:border-b-0 lg:p-7'>
        <AppointmentSidebar />
      </div>

      <div className='space-y-8 p-5 lg:col-span-2 lg:p-7'>
        <div className='grid gap-8 md:grid-cols-2'>
          <div className='px-0 md:px-2'>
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
          <div className='flex justify-end space-x-2 pt-4 md:col-span-2'>
            <Button
              size={'lg'}
              className='w-[150px] p-2'
              variant='outline'
              disabled
            >
              Cancel
            </Button>
            <Button
              size={'lg'}
              onClick={onNext}
              disabled={!isNextEnabled}
              className='bg-primary hover:bg-primary/90 w-[150px] p-2'
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
