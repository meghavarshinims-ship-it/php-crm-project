import LostDealsReport from '@/features/lostDealsReport'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/lost-deals-report/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>
    <LostDealsReport/>
  </div>
}
