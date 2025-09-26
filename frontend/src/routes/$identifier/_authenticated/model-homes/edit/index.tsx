import EditModalHomePage from '@/features/model-homes/edit'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/model-homes/edit/',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <EditModalHomePage />
  )
}
