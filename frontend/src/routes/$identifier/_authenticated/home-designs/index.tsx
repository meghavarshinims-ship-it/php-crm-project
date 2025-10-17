import { createFileRoute } from '@tanstack/react-router'
import HomeDesigns from '@/features/home-designs'
import { withAuth } from '@/components/withAuthAccess'

const ProtectedCommunity = withAuth(HomeDesigns,'home_builders.home_designs.view');


export const Route = createFileRoute(
  '/$identifier/_authenticated/home-designs/'
)({
  component: ProtectedCommunity,
})

