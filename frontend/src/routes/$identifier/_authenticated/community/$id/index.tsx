import { createFileRoute } from '@tanstack/react-router'
import ManageCommunity from '@/features/community/$id'

export const Route = createFileRoute(
  '/$identifier/_authenticated/community/$id/'
)({
  component: ManageCommunity,
})
