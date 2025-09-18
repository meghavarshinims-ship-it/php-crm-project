import Index from '@/features/opportunities/add'
import { AddPipeline } from '@/features/opportunities/add/addPipeline'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/opportunities/add/pipeline',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <Index component={<AddPipeline />} title="Add Pipeline" />
  )
}
