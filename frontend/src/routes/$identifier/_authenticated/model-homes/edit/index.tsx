import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/model-homes/edit/',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/$identifier/_authenticated/model-homes/edit/"!</div>
}
