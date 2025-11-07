'use client'

import { useState } from 'react'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import DayView from './components/day-view'
import Header from './components/header'
import MonthView from './components/month-view'
import Sidebar from './components/sidebar'
import WeekView from './components/week-view'
import AddScheduleModal from "./components/AddScheduleModal"
import {
  CalendarProvider,
  useCalendarContext,
} from './context/calendar-context'

export default function Root() {
  return (
    <CalendarProvider>
      <CalendarHome />
    </CalendarProvider>
  )
}

function CalendarHome() {
  const { currentDate, setCurrentDate, calendarType, setCalendarType } =
    useCalendarContext()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [openModal, setOpenModal] = useState(false)

  return (
    <>
      <PageHeader>Calendar</PageHeader>
      <Main className='h-[92vh] flex-col overflow-hidden bg-white pt-0'>
        <div className='flex flex-1 overflow-hidden bg-white'>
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
          <AddScheduleModal open={openModal} onClose={() => setOpenModal(false)} />
          <div className='flex h-[90vh] w-full flex-1 flex-col'>
            <Header
              view={calendarType}
              setView={setCalendarType}
              currentDate={currentDate}
              setCurrentDate={setCurrentDate}
              onMenuClick={() => setSidebarOpen(!sidebarOpen)}
              onAddSchedule={() => setOpenModal(true)}
            />
            <div className='flex-1 overflow-auto rounded-xl border border-[#EEEEEE]'>
              {calendarType === 'day' && <DayView date={currentDate} />}
              {calendarType === 'week' && <WeekView date={currentDate} />}
              {calendarType === 'month' && <MonthView date={currentDate} />}
            </div>
          </div>
        </div>
      </Main>
    </>
  )
}
