import { createFileRoute } from '@tanstack/react-router'
import Index from '@/features/home-designs/add/Index'

// Edit Home Design route: /$identifier/_authenticated/home-designs/edit/$id
export const Route = createFileRoute(
  '/$identifier/_authenticated/home-designs/edit/$homeDesignId'
)({
  component: RouteComponent,
})

function RouteComponent() {
  return <Index />
}
