import { createFileRoute } from '@tanstack/react-router'
import ComingSoon from '@/features/coming-soon'

export const Route = createFileRoute('/$identifier/_authenticated/coming-soon/')({
  component: ComingSoon,
})
