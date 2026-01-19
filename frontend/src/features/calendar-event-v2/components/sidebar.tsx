'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'
import { useCalendarContext } from '../context/calendar-context'

import MiniCalendar from './mini-calendar'
import { useQuery } from '@tanstack/react-query'
import { getAllCalendarsList } from '../api/get-calendar'
import { ScrollableUserList } from './users-list'
import { useTranslation } from 'react-i18next'
import { ICalendar } from '@/features/calendar/types'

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



  const { data: calendarsData, isLoading: isLoadingCalendars } = useQuery({
    queryKey: ['calendars-list', i18n.language],
    queryFn: () => getAllCalendarsList(i18n.language),
  })

  const calendars: ICalendar[] = Array.isArray(calendarsData) ? calendarsData : calendarsData?.data || []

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
            <div className='space-y-3 md:max-h-[calc(100vh-470px)] max-h-[calc(100vh-400px)] overflow-y-auto'>
              {isLoadingCalendars && (
                <div className='flex justify-center'>
                  <Loader2 className='h-6 w-6 animate-spin' />
                </div>
              )}

              {calendars?.length === 0 && !isLoadingCalendars && (
                <div className='text-muted-foreground py-12 text-center'>
                  {t('calendar.no_calendars_found')}
                </div>
              )}

              {calendars?.map((calendar) => (
                <div
                  key={calendar.id}
                  className='flex items-center space-x-3 mt-2 mb-5'
                >
                  <Checkbox
                    id={calendar.id?.toString()}
                    checked={selectedCalendars.includes(calendar.id?.toString())}
                    onCheckedChange={() => handleCalendarToggle(calendar.id?.toString())}
                    style={{
                      "--calendar-color": "#4DB251", // Default color as API response doesn't provide color yet
                    } as React.CSSProperties}
                    className="border-2 border-gray-400 data-[state=checked]:bg-[var(--calendar-color)] data-[state=checked]:border-[var(--calendar-color)]"
                  />
                  <label
                    htmlFor={calendar.id?.toString()}
                    className='font-regular flex-1 cursor-pointer text-sm leading-none text-[#111322]'
                  >
                    {calendar.name}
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
