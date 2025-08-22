import { createFileRoute } from '@tanstack/react-router'
import Opportunities from '@/features/opportunities'

export const Route = createFileRoute('/$identifier/_authenticated/opportunities/')({
  component: Opportunities,
})