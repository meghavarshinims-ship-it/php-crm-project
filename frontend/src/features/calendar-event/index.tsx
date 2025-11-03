import { useEffect, useState } from 'react'
import { endOfMonth, format, startOfMonth } from 'date-fns'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { CalendarGrid } from './calendar-grid'
import { CalendarHeader } from './calendar-header'
import { CalendarSidebar } from './calendar-sidebar'
import { DailyCalendarView } from './day-view/daily-calendar-view'
import { useListAppointments } from './hooks/useListAppointments'

export default function CalendarView() {
  const [currentView, setCurrentView] = useState<'calendar' | 'list'>(
    'calendar'
  )
  const [currentDate, setCurrentDate] = useState(new Date())
  const [viewType, setViewType] = useState<'daily' | 'monthly'>('monthly')
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [selectedCalendar, setSelectedCalendar] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  console.log('Selected Users:', selectedUsers)
  const { data: calendarEvents = {}, refetch } = useListAppointments({
    calendar_id: selectedCalendar?.length ? selectedCalendar.join(',') : '',
    team_member: selectedUsers?.length ? selectedUsers.join(',') : '',
    start_date:
      viewType === 'monthly'
        ? format(startOfMonth(currentDate), 'MM-dd-yyyy')
        : format(currentDate, 'MM-dd-yyyy'),
    end_date:
      viewType === 'monthly'
        ? format(endOfMonth(currentDate), 'MM-dd-yyyy')
        : format(currentDate, 'MM-dd-yyyy'),
  })

  useEffect(() => {
    refetch()
  }, [selectedCalendar, selectedUsers, currentDate])

  const currentDay = format(currentDate, 'yyyy-MM-dd')
  const currentDayEvents = calendarEvents[currentDay] || []

  const isSuperAdmin = () => {
    const userData = localStorage.getItem('user_data')
    if (userData) {
      const user = JSON.parse(userData)
      return ['super_admin', 'administrator'].includes(user?.role?.slug)
    }
    return false
  }

  return (
    <>
      <PageHeader>Calendar</PageHeader>
      <Main className='bg-white pl-4'>
        <CalendarHeader
          currentView={currentView}
          onViewChange={setCurrentView}
          currentDate={currentDate}
          onDateChange={(date) => {
            setCurrentDate(date)
          }}
          viewType={viewType}
          onViewTypeChange={setViewType}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <div className='flex gap-4'>
          <div className={`mt-6 w-full`}>
            {currentView === 'calendar' ? (
              viewType === 'monthly' ? (
                <CalendarGrid
                  currentDate={currentDate}
                  viewType={viewType}
                  events={calendarEvents}
                />
              ) : (
                <DailyCalendarView
                  events={currentDayEvents?.map((el) => ({
                    id: el?.meta?.calendar?.id || '',
                    title:
                      el?.meta?.appointment_title ||
                      el?.meta?.calendar?.name ||
                      '',
                    startTime: format(new Date(el?.meta?.start_time), 'HH:mm'),
                    endTime: format(new Date(el?.meta?.end_time), 'HH:mm'),
                    color: el?.color || '',
                    meta: el?.meta,
                  }))}
                  currentDate={currentDate}
                  setCurrentDate={setCurrentDate}
                />
              )
            ) : (
              <div className='text-muted-foreground py-12 text-center'>
                List view coming soon...
              </div>
            )}
          </div>

          {isSuperAdmin() && (
            <div className='border-border mt-6 border-t lg:w-80 lg:border-t-0 lg:border-l'>
              <CalendarSidebar
                selectedUsers={selectedUsers}
                onUsersChange={setSelectedUsers}
                selectedCalendar={selectedCalendar}
                onCalendarChange={setSelectedCalendar}
              />
            </div>
          )}
        </div>
      </Main>
    </>
  )
}
