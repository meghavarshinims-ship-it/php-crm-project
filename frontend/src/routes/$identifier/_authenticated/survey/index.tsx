import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/survey/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/$identifier/_authenticated/survey/"!</div>
}
