import { PageHeader } from '@/components/ui/page-header'
import { Main } from '@/components/layout/main'
import { CommunityProvider } from '../context/community-context'
import UpdateCommunity from './manage'
import { useParams } from '@tanstack/react-router'

export default function ManageCommunity() {
    const { id ,identifier } = useParams({ strict: false })
  

   
  return (
    <CommunityProvider>
      <PageHeader showBackButton hideSidebar backTo={`/${identifier}/community`} >
     <p className="text-lg font-semibold">{id ==='add' ? "Add" : "Edit"} Community</p>
      </PageHeader>
      <Main className="pt-6 px-4 py-4">
        <UpdateCommunity />
      </Main>
    </CommunityProvider>
  )
}
