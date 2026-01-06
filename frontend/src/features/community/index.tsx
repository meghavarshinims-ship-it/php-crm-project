import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { CommunityProvider } from './context/community-context'
import CommunityList from './list'
import { useTranslation } from 'react-i18next'

export default function Community() {
  const { t } = useTranslation()

  return (
    <CommunityProvider>
      <PageHeader>{t('community.title')}</PageHeader>
      <Main className=' bg-white py-3 pl-2 pr-2 lg:pl-3 lg:pr-3'>
        <CommunityList />
      </Main>
    </CommunityProvider>
  )
}
