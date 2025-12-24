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
        <CalendarManagement />
      </Main>
    </>
  )
}
