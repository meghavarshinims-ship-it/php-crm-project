import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { CommunityProvider } from '../context/community-context'
import UpdateCommunity from './manage'

export default function ManageCommunity() {
  return (
    <CommunityProvider>
      <PageHeader>Manage Community</PageHeader>
      <Main>
        <UpdateCommunity />
      </Main>
    </CommunityProvider>
  )
}
