import { createContext, useContext, useState } from 'react'
import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { useListAppointments } from '../hooks/useListAppointments'

type Task = {
  id: string
  title: string
  start_time: string
  end_time: string
  meta: any
  color: string
  date: Date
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

  const { data } = useListAppointments({
    calendar_id: selectedCalendars?.join(',') || '',
    team_member: selectedUsers?.join(',') || '',
    ...getDateFilter(),
  })

  return (
    <CalendarContext.Provider
      value={{
        tasks: data,
        calendarType,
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
