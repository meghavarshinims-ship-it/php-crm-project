import BulkActionsPage from '@/features/bulk-actions/components/BulkActionsPage'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/contacts/bulk-actions/',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return <BulkActionsPage />
}
