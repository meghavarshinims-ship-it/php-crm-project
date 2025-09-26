import { createFileRoute } from '@tanstack/react-router'
import HomeDesigns from '@/features/home-designs'

export const Route = createFileRoute(
  '/$identifier/_authenticated/home-designs/'
)({
  component: RouteComponent,
})

function RouteComponent() {
  return <HomeDesigns />
}
