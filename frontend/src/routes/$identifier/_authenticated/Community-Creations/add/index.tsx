import AddCommunityPage from '@/features/Community-Creations/add'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/Community-Creations/add/',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <AddCommunityPage type ="add"/>
  )
}
