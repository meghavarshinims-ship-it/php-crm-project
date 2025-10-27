import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/tickets/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/$identifier/_authenticated/tickets/"!</div>
}
