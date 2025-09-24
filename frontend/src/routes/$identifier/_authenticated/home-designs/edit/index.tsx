import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/home-designs/edit/'
)({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/$identifier/_authenticated/home-designs/edit/"!</div>
}
