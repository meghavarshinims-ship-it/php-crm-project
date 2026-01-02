'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { useListAppointments } from './hooks/useListAppointments'
import { ScrollableUserList } from './users-list'
import { useTranslation } from 'react-i18next'

interface CalendarSidebarProps {
  selectedUsers: string[]
  selectedCalendar: string[]
  onCalendarChange: (calendars: string[]) => void
  onUsersChange: (users: string[]) => void
}

export function CalendarSidebar({
  selectedUsers,
  selectedCalendar,
  onCalendarChange,
  onUsersChange,
}: CalendarSidebarProps) {
  const [activeTab, setActiveTab] = useState<'users' | 'calendar'>('users')
  const [searchQuery, setSearchQuery] = useState('')
  const { i18n } = useTranslation()
  // const { data: teamMembers, isLoading } = useListTeamMembers({
  //   page: 1,
  //   limit: 1000,
  //   q: '',
  // })

  const { data: appointments, isLoading: isLoadingAppointments } =
    useListAppointments({
      calendar_id: '',
      team_member: '',
    },
    i18n.language
  )

  const handleUserToggle = (user: string) => {
    const newSelection = selectedUsers.includes(user)
      ? selectedUsers.filter((u) => u !== user)
      : [...selectedUsers, user]
    onUsersChange(newSelection)
  }

  const handleCalendarToggle = (calendar: string) => {
    const newSelection = selectedCalendar.includes(calendar)
      ? selectedCalendar.filter((c) => c !== calendar)
      : [...selectedCalendar, calendar]
    onCalendarChange(newSelection)
  }

  return (
    <div className='bg-white h-full'>
      {/* Tab Headers */}
      <div className='border-border flex border-b'>
        <button
          onClick={() => setActiveTab('users')}
          className={cn(
            'flex-1 border-b-2 px-4 py-3 text-sm font-medium transition-colors',
            activeTab === 'users'
              ? 'border-blue-500 bg-blue-50 text-blue-600'
              : 'text-muted-foreground hover:text-foreground border-transparent'
          )}
        >
          Users
        </button>
        <button
          onClick={() => setActiveTab('calendar')}
          className={cn(
            'flex-1 border-b-2 px-4 py-3 text-sm font-medium transition-colors',
            activeTab === 'calendar'
              ? 'border-blue-500 bg-blue-50 text-blue-600'
              : 'text-muted-foreground hover:text-foreground border-transparent'
          )}
        >
          Calendar
        </button>
      </div>

      {/* Tab Content */}
      <div className='p-2'>
        {activeTab === 'users' ? (
          <div className='space-y-3'>
            <Input
              placeholder='Search users...'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <ScrollableUserList
              selectedUsers={selectedUsers}
              onUserToggle={handleUserToggle}
              searchQuery={searchQuery}
            />
            {/* {isLoading && (
              <div className='flex justify-center'>
                <Loader2 className='h-6 w-6 animate-spin' />
              </div>
            )}
            {Array.from(
              new Map(
                (teamMembers?.data || []).map((u: any) => [u.id?.toString(), u])
              ).values()
            ).map((user: any) => (
              <div key={user.id} className='flex items-center space-x-3'>
                <Checkbox
                  id={user.id?.toString()}
                  checked={selectedUsers.includes(user.id?.toString())}
                  onCheckedChange={() => handleUserToggle(user.id?.toString())}
                />
                <label
                  htmlFor={user.id?.toString()}
                  className='cursor-pointer text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70'
                >
                  {user.first_name + ' ' + user.last_name}
                </label>
              </div>
            ))} */}
          </div>
        ) : (
          <div className='space-y-3'>
            {isLoadingAppointments && (
              <div className='flex justify-center'>
                <Loader2 className='h-6 w-6 animate-spin' />
              </div>
            )}

            {Object.values(appointments || {})
              ?.flat()
              ?.filter((appointment) => Boolean(appointment?.meta?.calendar))
              ?.length === 0 &&
              !isLoadingAppointments && (
                <div className='text-muted-foreground py-12 text-center'>
                  No calendar appointments found.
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
              <div key={appointment.id} className='flex items-center space-x-3'>
                <Checkbox
                  id={appointment.id?.toString()}
                  checked={selectedCalendar.includes(
                    appointment.meta?.calendar?.id?.toString()
                  )}
                  onCheckedChange={() =>
                    handleCalendarToggle(
                      appointment.meta?.calendar?.id?.toString()
                    )
                  }
                />
                <label
                  htmlFor={appointment.id?.toString()}
                  className='cursor-pointer text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70'
                >
                  {appointment?.meta?.calendar?.name}
                </label>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
