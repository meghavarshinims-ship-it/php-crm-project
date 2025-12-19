'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'
import { useCalendarContext } from '../context/calendar-context'
import { useListAppointments } from '../hooks/useListAppointments'
import MiniCalendar from './mini-calendar'
import { ScrollableUserList } from './users-list'
import { useTranslation } from 'react-i18next'

interface SidebarProps {
  currentDate: Date
  setCurrentDate: (date: Date) => void
  onClose: () => void
}

export default function Sidebar({ currentDate, setCurrentDate }: SidebarProps) {
  const { t, i18n } = useTranslation()
  const {
    selectedCalendars,
    setSelectedCalendars,
    selectedUsers,
    setSelectedUsers,
  } = useCalendarContext()
  const [activeTab, setActiveTab] = useState<'users' | 'calendar'>('users')
  const [searchQuery] = useState('')

  const { data: appointments, isLoading: isLoadingAppointments } =
    useListAppointments({
      calendar_id: '',
      team_member: '',
    }, i18n.language)

  const handleUserToggle = (user: string) => {
    const newSelection = selectedUsers.includes(user)
      ? selectedUsers.filter((u) => u !== user)
      : [...selectedUsers, user]
    setSelectedUsers(newSelection)
  }

  const handleCalendarToggle = (calendar: string) => {
    const newSelection = selectedCalendars.includes(calendar)
      ? selectedCalendars.filter((c) => c !== calendar)
      : [...selectedCalendars, calendar]
    setSelectedCalendars(newSelection)
  }

  return (
    <div className='border-border relative flex h-full w-64 flex-col overflow-hidden bg-white p-3'>
      <div className='h-full flex-1 space-y-6 p-0'>
        <MiniCalendar
          currentDate={currentDate}
          setCurrentDate={setCurrentDate}
        />

        <div className='flex h-full flex-col gap-2 overflow-hidden px-0'>
          <div className='border-border mb-2 flex border-b'>
            <button
              onClick={() => setActiveTab('users')}
              className={cn(
                'flex-1 border-b-2 px-4 py-2 text-sm font-medium transition-colors',
                activeTab === 'users'
                  ? 'border-blue-500 bg-blue-50 text-blue-600'
                  : 'text-muted-foreground hover:text-foreground border-transparent'
              )}
            >
              {t('common.users')}
            </button>
            <button
              onClick={() => setActiveTab('calendar')}
              className={cn(
                'flex-1 border-b-2 px-4 py-2 text-sm font-medium transition-colors',
                activeTab === 'calendar'
                  ? 'border-blue-500 bg-blue-50 text-blue-600'
                  : 'text-muted-foreground hover:text-foreground border-transparent'
              )}
            >
              {t('calendar.title')}
            </button>
          </div>

          {/* <div className='p-2'> */}
          {activeTab === 'users' ? (
            <>
              {/* <div>
                <Input
                  placeholder='Search users...'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div> */}
              <div className='min-h-0 flex-1 overflow-y-auto pb-[75px]'>
                <ScrollableUserList
                  selectedUsers={selectedUsers}
                  onUserToggle={handleUserToggle}
                  searchQuery={searchQuery}
                />
              </div>
            </>
          ) : (
            <div className='space-y-3 max-h-[calc(100vh-470px)] overflow-y-auto'>
              {isLoadingAppointments && (
                <div className='flex justify-center'>
                  <Loader2 className='h-6 w-6 animate-spin' />
                </div>
              )}

              {Object.values(appointments || {})
                ?.flat()
                // @ts-ignore
                ?.filter((appointment) => Boolean(appointment?.meta?.calendar))
                ?.length === 0 &&
                !isLoadingAppointments && (
                  <div className='text-muted-foreground py-12 text-center'>
                    {t('calendar.no_calendar_appointments_found')}
                  </div>
                )}

              {Array.from(
                new Map(
                  (Object.values(appointments || {}) as any[])
                    .flat()
                    .filter((appointment: any) =>
                      Boolean(appointment?.meta?.calendar)
                    )
                    .map((appointment: any) => [
                      appointment?.meta?.calendar?.id?.toString(),
                      appointment,
                    ])
                ).values()
              ).map((appointment: any) => (
                <div
                  key={appointment.id}
                  className='flex items-center space-x-3 mt-2 mb-5'
                >
                  <Checkbox
                    id={appointment.id?.toString()}
                    checked={selectedCalendars.includes(appointment.meta?.calendar?.id?.toString())}
                    onCheckedChange={() => handleCalendarToggle(appointment.meta?.calendar?.id?.toString())}
                    style={{
                      "--calendar-color": appointment?.meta?.calendar?.meeting_colour || "#4DB251",
                    } as React.CSSProperties}
                    className="border-2 border-gray-400 data-[state=checked]:bg-[var(--calendar-color)] data-[state=checked]:border-[var(--calendar-color)]"
                  />
                  <label
                    htmlFor={appointment.id?.toString()}
                    className='font-regular flex-1 cursor-pointer text-sm leading-none text-[#111322]'
                  >
                    {appointment?.meta?.calendar?.name}
                  </label>
                </div>
              ))}
            </div>
          )}
          {/* </div> */}
        </div>
      </div>
    </div>
  )
}
