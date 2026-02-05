import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import BillingListView from './BillingListView'
import { useTranslation } from 'react-i18next'

export default function BillingList() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader className='border-b'>{t('billing.title')}</PageHeader>
      <Main className='px-4 bg-white pt-0'>
        <div className='pb-0 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t('billing.title')} </h1>
        </div>
        <div className='flex-1 pl-0 pr-0 lg:pl-0 lg:pr-1 lg:flex-row lg:space-y-0 lg:space-x-12'>
          <BillingListView />
        </div>
      </Main>
    </>
  )
}
