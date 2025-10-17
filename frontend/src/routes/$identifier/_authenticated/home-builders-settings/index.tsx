import { createFileRoute } from '@tanstack/react-router'
import HomeBuildersSettings from '@/features/home-builders-settings'
import { withAuth } from '@/components/withAuthAccess'

const ProtectedCommunity = withAuth(HomeBuildersSettings,'home_builders.settings.view');


export const Route = createFileRoute(
  '/$identifier/_authenticated/home-builders-settings/',
)({
  component: ProtectedCommunity,
})

