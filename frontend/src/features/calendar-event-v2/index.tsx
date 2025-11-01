'use client'

import { useState } from 'react'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import DayView from './components/day-view'
import Header from './components/header'
import MonthView from './components/month-view'
import Sidebar from './components/sidebar'
import WeekView from './components/week-view'

type ViewType = 'day' | 'week' | 'month'

export default function Home() {
  const [view, setView] = useState<ViewType>('week')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <>
      <PageHeader>Calendar</PageHeader>
      <Main className='h-[92vh] flex-col overflow-hidden pt-0'>
        <div className='bg-background flex flex-1 overflow-hidden'>
          <div
            className={`${sidebarOpen ? 'block' : 'hidden'} fixed z-40 h-[90vh] overflow-hidden md:relative md:block`}
          >
            <Sidebar
              currentDate={currentDate}
              setCurrentDate={setCurrentDate}
              onClose={() => setSidebarOpen(false)}
            />
          </div>
          {sidebarOpen && (
            <div
              className='fixed inset-0 z-30 bg-black/50 md:hidden'
              onClick={() => setSidebarOpen(false)}
            />
          )}
          <div className='flex h-[90vh] w-full flex-1 flex-col'>
            <Header
              view={view}
              setView={setView}
              currentDate={currentDate}
              setCurrentDate={setCurrentDate}
              onMenuClick={() => setSidebarOpen(!sidebarOpen)}
            />
            <div className='m-2 flex-1 overflow-auto rounded-xl border border-[#EEEEEE]'>
              {view === 'day' && <DayView date={currentDate} />}
              {view === 'week' && <WeekView date={currentDate} />}
              {view === 'month' && <MonthView date={currentDate} />}
            </div>
          </div>
        </div>
      </Main>
    </>
  )
}
