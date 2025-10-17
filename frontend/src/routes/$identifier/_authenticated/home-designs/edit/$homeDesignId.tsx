import { createFileRoute } from '@tanstack/react-router'
import Index from '@/features/home-designs/add/Index'

import { withAuth } from '@/components/withAuthAccess';
const Protected = withAuth(Index,'home_builders.home_designs.edit');



export const Route = createFileRoute(
  '/$identifier/_authenticated/home-designs/edit/$homeDesignId'
)({
  component: Protected,
})

