import { useEffect } from 'react'
import { useRouter } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import UpdateCalendar from './update-calendar'
import { useSidebar } from '@/components/ui/sidebar'
import { useTranslation } from 'react-i18next'

export default function ManageCalendar() {
  const router = useRouter()
  const { setOpen } = useSidebar()
  const { t } = useTranslation()

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1280) {
        setOpen(false)
      }
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [setOpen])

  return (
    <>
      <PageHeader>
        <Button
          variant={'outline'}
          className='bg-[#F9F9FF]'
          onClick={() => router.history.back()}
        >
          <ChevronLeft className='h-4 w-4' />
          {t('calendar.back')}
        </Button>
      </PageHeader>
      <Main className='bg-white pt-3 pl-3'>
        <UpdateCalendar />
      </Main>
    </>
  )
}
