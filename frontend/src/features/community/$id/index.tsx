import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import UpdateCommunity from './manage'
import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

export default function ManageCommunity() {
    const { id ,identifier } = useParams({ strict: false })
    const { t } = useTranslation()
  

   
  return (
      <>
      <PageHeader className='border-b' showBackButton backTo={`/${identifier}/community`} >
     <p className="text-lg font-semibold">{id ==='add' ? t('common.add') : t('common.edit')} {t('community.title')}</p>
      </PageHeader>
      <Main className="px-4 py-6 min-h-screen">
        <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-0 block sm:hidden mb-4'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{id ==='add' ? t('common.add') : t('common.edit')} {t('community.title')}</h1>
        </div>
        <UpdateCommunity />
      </Main>
    </>
  )
}
