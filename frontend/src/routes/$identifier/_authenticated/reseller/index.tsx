import { createFileRoute } from '@tanstack/react-router'
import ResellerList from '@/features/reseller'

export const Route = createFileRoute(
  '/$identifier/_authenticated/reseller/' as any
)({
  component: ResellerList,
})
