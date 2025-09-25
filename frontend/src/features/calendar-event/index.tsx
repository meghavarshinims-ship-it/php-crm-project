import { useState } from 'react'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { CalendarGrid } from './calendar-grid'
import { CalendarHeader } from './calendar-header'
import { CalendarSidebar } from './calendar-sidebar'

export default function CalendarView() {
  const [currentView, setCurrentView] = useState<'calendar' | 'list'>(
    'calendar'
  )
  const [currentDate, setCurrentDate] = useState(new Date(2024, 9, 1)) // October 2024
  const [viewType, setViewType] = useState<'daily' | 'monthly'>('monthly')
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  return (
    <>
      <PageHeader>Calendar</PageHeader>
      <Main>
        <CalendarHeader
          currentView={currentView}
          onViewChange={setCurrentView}
          currentDate={currentDate}
          onDateChange={setCurrentDate}
          viewType={viewType}
          onViewTypeChange={setViewType}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <div className='flex gap-4'>
          <div className='mt-6 flex-1'>
            {currentView === 'calendar' ? (
              <CalendarGrid
                currentDate={currentDate}
                viewType={viewType}
                selectedUsers={selectedUsers}
              />
            ) : (
              <div className='text-muted-foreground py-12 text-center'>
                List view coming soon...
              </div>
            )}
          </div>
          <div className='border-border mt-6 border-t lg:w-80 lg:border-t-0 lg:border-l'>
            <CalendarSidebar
              selectedUsers={selectedUsers}
              onUsersChange={setSelectedUsers}
            />
          </div>
        </div>
      </Main>
    </>
  )
}
