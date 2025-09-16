import Index from '@/features/opportunities/add'
import { AddOpportunity } from '@/features/opportunities/add/addOpportunity'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/opportunities/add/opportunity',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <Index component={<AddOpportunity />} title="Add Opportunity" />
  )
}
