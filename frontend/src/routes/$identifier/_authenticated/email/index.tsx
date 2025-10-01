import Email from '@/features/email'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/email/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <Email />
}
