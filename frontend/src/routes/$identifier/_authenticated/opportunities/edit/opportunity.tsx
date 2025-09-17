import Index from '@/features/opportunities/edit'
import EditOpportunities from '@/features/opportunities/edit/EditOpportunity'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/opportunities/edit/opportunity',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <Index component={<EditOpportunities />} title="Edit Opportunity" />
  )
}
