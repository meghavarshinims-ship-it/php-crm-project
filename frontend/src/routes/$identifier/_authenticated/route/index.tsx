import { createFileRoute } from '@tanstack/react-router'
import RoutePlanner from '@/features/route-planner'

export const Route = createFileRoute('/$identifier/_authenticated/route/')({
  component: RoutePlanner,
})
// Trigger rebuild
