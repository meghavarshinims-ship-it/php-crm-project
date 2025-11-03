import { createFileRoute } from '@tanstack/react-router'
import LeadConversion from '@/features/lead-conversion-report'

export const Route = createFileRoute(
  '/$identifier/_authenticated/lead-conversion-report/',
)({
  component: LeadConversion,
})

