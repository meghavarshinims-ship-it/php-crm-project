//import Index from '@/features/model-homes/add'
import AddModalHomePage from '@/features/model-homes/add/Index'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/model-homes/add/',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <AddModalHomePage />
  )
}
