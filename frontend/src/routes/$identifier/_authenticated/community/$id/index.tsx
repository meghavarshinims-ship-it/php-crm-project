import { createFileRoute } from '@tanstack/react-router'
import ManageCommunity from '@/features/community/$id'
import { withAuth } from '@/components/withAuthAccess'
import { useParams } from '@tanstack/react-router'

function ManageCommunityWrapper() {
  const { id } = useParams({ strict: false })
  const permission =
    id === 'add'
      ? 'home_builders.community.add'
      : 'home_builders.community.edit'

  const ProtectedManageCommunity = withAuth(ManageCommunity, permission)
  return <ProtectedManageCommunity />
}

export const Route = createFileRoute(
  '/$identifier/_authenticated/community/$id/'
)({
  component: ManageCommunityWrapper,
})
