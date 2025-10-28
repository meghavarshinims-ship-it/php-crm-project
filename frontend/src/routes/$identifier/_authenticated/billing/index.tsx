import { createFileRoute } from '@tanstack/react-router'
import BillingList from '@/features/billing'

export const Route = createFileRoute(
  '/$identifier/_authenticated/billing/' as any
)({
  component: BillingList,
})
