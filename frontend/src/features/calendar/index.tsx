import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import CalendarManagement from './calendar-management'

export default function CalendarPage() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader>{t('calendar.title')}</PageHeader>
      <Main className=' bg-white pt-3 pl-3'>
        <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-2'>
          <h1 className="text-lg md:text-lg lg:text-xl font-bold block sm:hidden">{t('calendar.title')} </h1>
        </div>
        <CalendarManagement />
      </Main>
    </>
  )
}
