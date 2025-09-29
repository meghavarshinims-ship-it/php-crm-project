import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { CommunityProvider } from './context/community-context'
import CommunityList from './list'

export default function Community() {
  return (
    <CommunityProvider>
      <PageHeader>Community</PageHeader>
      <Main>
        <CommunityList />
      </Main>
    </CommunityProvider>
  )
}
