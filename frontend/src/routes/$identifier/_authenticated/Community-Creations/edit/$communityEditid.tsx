import EditCommunityPage from '@/features/Community-Creations/edit'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/Community-Creations/edit/$communityEditid',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <EditCommunityPage type ="edit"/>
  )
}
