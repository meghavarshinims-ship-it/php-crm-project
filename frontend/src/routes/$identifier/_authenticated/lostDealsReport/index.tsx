import LostDealsReport from '@/features/lostDealsReport'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/lostDealsReport/',
)({
  component: LostDealsReport,
})