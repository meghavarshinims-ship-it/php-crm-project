import { createContext, useContext, useState } from 'react'
import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  parse,
} from 'date-fns'
import { useListAppointments } from '../hooks/useListAppointments'
import { useTranslation } from 'react-i18next'

type Task = {
  id: string
  title: string
  start_time: string
  end_time: string
  meta: any
  color: string
  date: Date
  appointment_color?: string
}

type ViewType = 'day' | 'week' | 'month'

type CalendarContextType = {
  tasks: Task[]
  setCalendarType: React.Dispatch<React.SetStateAction<ViewType>>
  calendarType: ViewType
  currentDate: Date
  setCurrentDate: React.Dispatch<React.SetStateAction<Date>>
  selectedCalendars: string[]
  setSelectedCalendars: React.Dispatch<React.SetStateAction<string[]>>
  selectedUsers: string[]
  setSelectedUsers: React.Dispatch<React.SetStateAction<string[]>>
  isLoading: boolean
}

const CalendarContext = createContext<CalendarContextType | undefined>(
  undefined
)

export const useCalendarContext = () => {
  const context = useContext(CalendarContext)
  if (!context)
    throw new Error('useCalendarContext must be used within a CalendarProvider')
  return context
}

export const CalendarProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [selectedCalendars, setSelectedCalendars] = useState<string[]>([])
  const [calendarType, setCalendarType] = useState<ViewType>('month')
  const [currentDate, setCurrentDate] = useState(new Date())
  const { i18n } = useTranslation()
  const getDateFilter = () => {
    if (calendarType === 'day') {
      return {
        start_date: format(startOfDay(currentDate), 'MM-dd-yyyy'),
        end_date: format(endOfDay(currentDate), 'MM-dd-yyyy'),
      }
    }

    if (calendarType === 'week') {
      return {
        start_date: format(startOfWeek(currentDate), 'MM-dd-yyyy'),
        end_date: format(endOfWeek(currentDate), 'MM-dd-yyyy'),
      }
    }

    return {
      start_date: format(startOfMonth(currentDate), 'MM-dd-yyyy'),
      end_date: format(endOfMonth(currentDate), 'MM-dd-yyyy'),
    }
  }

  const { data, isLoading } = useListAppointments({
    calendar_id: selectedCalendars?.join(',') || '',
    team_member: selectedUsers?.join(',') || '',
    ...getDateFilter(),
  }, i18n.language)

  return (
    <CalendarContext.Provider
      value={{
        tasks:
          data?.map((ev: any) => {
            // Date/time conversion already working
            const baseDate = new Date(ev.start_date || ev.date || ev.created_at)
            const time = parse(ev.start_time, "HH:mm", new Date())
            baseDate.setHours(time.getHours())
            baseDate.setMinutes(time.getMinutes())

            return {
              ...ev,
              appointment_color: ev.meta?.appointment_color || ev.color,
              date: baseDate,
            }
          }) || [],
        calendarType,
        isLoading,
        setCalendarType,
        currentDate,
        setCurrentDate,
        selectedCalendars,
        setSelectedCalendars,
        selectedUsers,
        setSelectedUsers,
      }}
    >
      {children}
    </CalendarContext.Provider>
  )
}
