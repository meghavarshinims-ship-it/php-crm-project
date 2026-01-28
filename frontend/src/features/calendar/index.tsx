import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import CalendarManagement from './calendar-management'
import { useSidebar } from '@/components/ui/sidebar'

export default function CalendarPage() {
  const { t } = useTranslation()
  const { setOpen } = useSidebar()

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
      <PageHeader className='border-b'>{t('calendar.title')}</PageHeader>
      <Main className=' bg-white pt-3 pl-3'>
        <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-0 block sm:hidden'>
          <h1 className="text-lg md:text-lg lg:text-xl font-bold">{t('calendar.title')} </h1>
        </div>
        <CalendarManagement />
      </Main>
    </>
  )
}
