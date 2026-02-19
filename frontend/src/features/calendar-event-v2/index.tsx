'use client'

import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import DayView from './components/day-view'
import Header from './components/header'
import MonthView from './components/month-view'
import Sidebar from './components/sidebar'
import WeekView from './components/week-view'
import AddScheduleModal from "./components/AddScheduleModal"
import ViewScheduleModal from './components/ViewScheduleModal'
import { useTranslation } from "react-i18next"
import {
  CalendarProvider,
  useCalendarContext,
} from './context/calendar-context'
import { useSidebar } from '@/components/ui/sidebar'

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
  const { t } = useTranslation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [openModal, setOpenModal] = useState(false)
  const [viewModalOpen, setViewModalOpen] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const { setOpen } = useSidebar()
  const hasAutoCollapsedRef = useRef(false);

  useEffect(() => {
    const handleResize = () => {
      const isBelowXl = window.innerWidth < 1280;

      if (isBelowXl) {
        // Auto-collapse App Sidebar ONLY once
        if (!hasAutoCollapsedRef.current) {
          setOpen(false);
          setSidebarOpen(true); // hide internal sidebar
          hasAutoCollapsedRef.current = true;
        }
      } else {
        // Reset when going back to desktop
        hasAutoCollapsedRef.current = false;
        //setSidebarOpen(false); // show internal sidebar
        //setOpen(true); // open app sidebar (optional, but recommended)
      }
    };

    handleResize(); // run on mount
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, [setOpen]);

  return (
    <>
      <PageHeader className='border-b'>{t('calendar.title')}</PageHeader>
      <Main className='h-[92vh] flex-col overflow-hidden bg-white pt-0'>
        <div className='flex w-full flex-1 flex-col relative'>
          <Header
            view={calendarType}
            setView={setCalendarType}
            currentDate={currentDate}
            setCurrentDate={setCurrentDate}
            onMenuClick={() => setSidebarOpen(!sidebarOpen)}
            onAddSchedule={() => setOpenModal(true)}
          />
        </div>
        <div className='flex flex-1 overflow-hidden bg-white'>
          <div
            className={`${sidebarOpen ? 'w-0' : 'w-64'} transition-all duration-300 fixed z-40 h-[100vh] md:top-0 top-[64px] overflow-hidden md:relative md:block`}
          >
            <Sidebar
              currentDate={currentDate}
              setCurrentDate={setCurrentDate}
              onClose={() => setSidebarOpen(true)}
            />
          </div>
          {!sidebarOpen && (
            <div
              className='fixed inset-0 z-30 bg-black/50 md:hidden'
              onClick={() => setSidebarOpen(true)}
            />
          )}


          <div className='flex-1'>
            {calendarType === 'day' && <DayView date={currentDate} />}
            {calendarType === 'week' && <WeekView date={currentDate} />}
            {calendarType === 'month' && <MonthView date={currentDate} />}
          </div>

          <AddScheduleModal
            open={openModal}
            onClose={() => setOpenModal(false)}
            onReset={() => { }}
            onSaveSuccess={(id) => {
              setSelectedEventId(String(id))
              setViewModalOpen(true)
            }}
          />

          <ViewScheduleModal
            open={viewModalOpen}
            onClose={() => setViewModalOpen(false)}
            appointmentId={selectedEventId}
            onReset={() => { }}
          />
        </div>
      </Main>
    </>
  )
}
