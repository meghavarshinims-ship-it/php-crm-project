import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { CommunityProvider } from './context/community-context'
import CommunityList from './list'

export default function Community() {
  return (
    <CommunityProvider>
      <PageHeader>Community</PageHeader>
      <Main className='h-screen bg-white py-6 pl-2 pr-1 lg:pl-0 lg:pr-2'>
        <CommunityList />
      </Main>
    </CommunityProvider>
  )
}
