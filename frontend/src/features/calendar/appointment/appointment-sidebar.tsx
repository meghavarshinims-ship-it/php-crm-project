import { format } from 'date-fns/format'
import { CalendarIcon, Clock } from 'lucide-react'
import { useAppointments } from './appointment-provider'

export function AppointmentSidebar() {
  const { calendarAvailability } = useAppointments()
  return (
    <div className='bg-card border-border space-y-6 rounded-lg border p-6'>
      <div className='flex items-center space-x-3'>
        <div>
          {calendarAvailability?.calendar?.logo ? (
            <img
              src={calendarAvailability.calendar.logo}
              className='h-6 w-6 rounded-sm'
              alt='Calendar Logo'
            />
          ) : (
            <div className='bg-primary h-6 w-6 rounded-sm'></div>
          )}
        </div>
        <div>
          <h3 className='text-foreground font-semibold'>
            {calendarAvailability?.calendar?.name}
          </h3>
          {/* <p className='text-muted-foreground text-sm'>{calendarAvailability?.calendar?.description}</p> */}
          <p className='text-muted-foreground text-xs'>
            {calendarAvailability?.calendar?.calendar_type}
          </p>
        </div>
      </div>

      <div>
        <h4 className='text-foreground mb-3 font-medium'></h4>

        <div className='space-y-3'>
          <div className='text-muted-foreground flex items-center space-x-2 text-sm'>
            <Clock className='h-4 w-4' />
            <span>
              {calendarAvailability?.calendar?.meeting_duration ?? ''}
            </span>
          </div>

          <div className='text-muted-foreground flex items-center space-x-2 text-sm'>
            <CalendarIcon className='h-4 w-4' />
            {calendarAvailability?.date && (
              <span>
                {format(
                  new Date(calendarAvailability?.date as string),
                  'EEE, MMM d, yyyy'
                )}
              </span>
            )}
          </div>
        </div>

        <div className='text-muted-foreground mt-4 space-y-2 text-sm'>
          <p>{calendarAvailability?.calendar?.description}</p>
        </div>
      </div>
    </div>
  )
}
