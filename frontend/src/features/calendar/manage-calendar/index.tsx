import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import UpdateCalendar from './update-calendar'

export default function ManageCalendar() {
  const title = 'Availability'

  return (
    <>
      <PageHeader>{title}</PageHeader>
      <Main className='h-screen bg-white pt-3 pl-3'>
        <UpdateCalendar />
      </Main>
    </>
  )
}
