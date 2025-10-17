import { createContext, useContext, useEffect, useState } from 'react'
import { format } from 'date-fns'
import { useParams } from '@tanstack/react-router'
import { useGetAvailability } from '../hooks/useGetAvailability'
import { useGetTimezone } from '../hooks/useGetLocation'
import { useListCalendars } from '../hooks/useListCalendars'

type AppointmentProviderProps = {
  children: React.ReactNode
}

type AppointmentFormData = {
  first_name: string
  last_name: string
  email: string
  phone: string
  start_time: Date
  end_time: Date
  selected_time?: string
  additional_info: string
}

type CalendarResponse = {
  calendar: {
    id: number
    name: string
    description: string
    meeting_duration: string
    slot_interval: string
    timezone_id: number
    timezone: string
    meeting_colour: string | null
    calendar_type: string
    logo: string | null
    weekly_availability: {
      [day: string]: {
        start_time: string
        end_time: string
      }[]
    }
  }
  date: string
  slots: {
    start_time: string
    end_time: string
  }[]
  available_days: string[]
  user_timezone: string
}

type AppointmentProviderValue = {
  formData: AppointmentFormData
  setFormData: React.Dispatch<React.SetStateAction<AppointmentFormData>>
  calendarAvailability: CalendarResponse | null
  isLoading: boolean
  userTimezone: { timezone: { name: string } } | undefined
  calendarId: string | undefined
}

const AppointmentContext = createContext<AppointmentProviderValue | null>(null)

export const AppointmentProvider = ({ children }: AppointmentProviderProps) => {
  const { calendarName } = useParams({
    from: '/$identifier/widget/booking/$calendarName/',
  })

  const [calendarId, setCalendarId] = useState<string>()

  const { data: calendarResponse } = useListCalendars({
    page: 1,
    limit: 1,
    q: calendarName?.replace(/-/g, ' '),
  })

  useEffect(() => {
    if (!calendarResponse?.data?.length) return
    // @ts-ignore
    setCalendarId(calendarResponse.data[0].id)
  }, [calendarResponse])

  const { data: userTimezone } = useGetTimezone()

  const [formData, setFormData] = useState<AppointmentFormData>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    start_time: new Date(),
    end_time: new Date(),
    additional_info: '',
    selected_time: '',
  })

  const { data: calendarAvailability, isLoading } = useGetAvailability(
    calendarId as string,
    format(formData.start_time, 'yyyy-MM-dd'),
    userTimezone?.timezone?.name
  )

  return (
    <AppointmentContext.Provider
      value={{
        formData,
        setFormData,
        calendarAvailability,
        userTimezone,
        isLoading,
        calendarId,
      }}
    >
      {children}
    </AppointmentContext.Provider>
  )
}

export const useAppointments = () => {
  const context = useContext(AppointmentContext)
  if (!context) {
    throw new Error(
      'useAppointments must be used within an AppointmentProvider'
    )
  }
  return context
}
