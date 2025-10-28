import { createFileRoute } from '@tanstack/react-router'
import AddBillingForm from '@/features/billing/$id/From'

export const Route = createFileRoute(
  '/$identifier/_authenticated/billing/$id/' as any
)({
  component: AddBillingForm,
})
