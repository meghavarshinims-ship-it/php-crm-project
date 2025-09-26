import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/qmi/edit/$qmiID',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/$identifier/_authenticated/qmi/edit/$qmiID"!</div>
}
