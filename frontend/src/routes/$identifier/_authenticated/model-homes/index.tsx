import ModelHomes from '@/features/model-homes'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/model-homes/',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return <ModelHomes />
}
