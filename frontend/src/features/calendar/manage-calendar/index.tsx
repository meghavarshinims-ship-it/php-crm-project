import { useParams } from '@tanstack/react-router'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import AddCalendar from './add-calendar'

export default function ManageCalendar() {
  const { id } = useParams({
    from: '/$identifier/_authenticated/calendar/$id/',
  })
  const title = id === 'add' ? 'Add Calendar' : 'Edit Calendar'

  return (
    <>
      <PageHeader>{title}</PageHeader>
      <Main className='h-screen bg-white pt-3 pl-3'>
        <AddCalendar />
      </Main>
    </>
  )
}
