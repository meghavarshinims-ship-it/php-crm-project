import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import CalendarManagement from './calendar-management'

export default function CalendarPage() {
  return (
    <>
      <PageHeader>Calendar</PageHeader>
      <Main className='h-screen bg-white pt-3 pl-3'>
        <CalendarManagement />
      </Main>
    </>
  )
}
