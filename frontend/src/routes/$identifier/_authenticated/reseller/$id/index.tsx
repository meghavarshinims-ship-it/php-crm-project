import { createFileRoute } from '@tanstack/react-router'
import AddResellerForm from '@/features/reseller/$id/From'

export const Route = createFileRoute(
  '/$identifier/_authenticated/reseller/$id/' as any
)({
  component: AddResellerForm,
})
