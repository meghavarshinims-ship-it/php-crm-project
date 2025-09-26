import { createFileRoute } from '@tanstack/react-router'
import Index from '@/features/home-designs/add/Index'

export const Route = createFileRoute(
  '/$identifier/_authenticated/home-designs/add/'
)({
  component: RouteComponent,
})

function RouteComponent() {
  return <Index />
}
