import { createFileRoute } from '@tanstack/react-router'
import Community from '@/features/community'

export const Route = createFileRoute('/$identifier/_authenticated/community/')({
  component: Community,
})
