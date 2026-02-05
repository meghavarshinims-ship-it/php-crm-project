import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { CommunityProvider } from './context/community-context'
import CommunityList from './list'
import { useTranslation } from 'react-i18next'

export default function Community() {
  const { t } = useTranslation()

  return (
    <CommunityProvider>
      <PageHeader className='border-b'>{t('community.title')}</PageHeader>
      <Main className=' bg-white py-3 pl-2 pr-2 lg:pl-3 lg:pr-3'>
        <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-0 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t('community.title')}</h1>
        </div>
        <CommunityList />
      </Main>
    </CommunityProvider>
  )
}
