import { createFileRoute } from '@tanstack/react-router'
import ComingSoon from '@/components/coming-soon'

export const Route = createFileRoute('/$identifier/_authenticated/help-center/')({
  component: ComingSoon,
})
