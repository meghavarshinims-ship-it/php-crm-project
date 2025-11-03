import opportunityConversionReport from '@/features/opportunity-conversion-report'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/opportunity-conversion-report/',
)({
  component: opportunityConversionReport,
})
