import Index from '@/features/opportunities/edit'
import EditPipeline from '@/features/opportunities/edit/editPipeline'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/opportunities/edit/pipeline',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <Index component={<EditPipeline refreshData={() => {}} />} title="Edit Pipeline" />
  )
}
