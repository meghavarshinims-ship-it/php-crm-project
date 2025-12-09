import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import BillingAccount from './BillingAccount'
import { useTranslation } from 'react-i18next'

export default function BillingAccountList() {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader>{t('invoice.title')}</PageHeader>
      <Main className='px-4'>
        <div className='flex-1 pl-2 pr-0 lg:pl-0 lg:pr-1 lg:flex-row lg:space-y-0 lg:space-x-12'>
          <BillingAccount />
        </div>
      </Main>
    </>
  )
}
