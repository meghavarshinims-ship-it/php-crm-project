import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import UpdateCalendar from './update-calendar'

export default function ManageCalendar() {
  return (
    <>
      <PageHeader>
        <Button variant={'outline'} className='bg-[#F9F9FF]'>
          <ChevronLeft className='h-4 w-4' />
          Back
        </Button>
      </PageHeader>
      <Main className='h-screen bg-white pt-3 pl-3'>
        <UpdateCalendar />
      </Main>
    </>
  )
}
