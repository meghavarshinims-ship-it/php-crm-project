import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import BillingAccount from './BillingAccount'
import { useTranslation } from 'react-i18next'

export default function BillingAccountList() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader className='border-b'>{t('invoice.title')}</PageHeader>
      
      <Main className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 py-2'>
        <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-2 block sm:hidden'>
          <h1 className="text-lg md:text-lg lg:text-xl font-bold">{t('invoice.title')} </h1>
        </div>
        <div className='flex-1 pl-2 pr-0 lg:pl-0 lg:pr-1 lg:flex-row lg:space-y-0 lg:space-x-12 pt-2'>
          <BillingAccount />
        </div>
      </Main>
    </>
  )
}
