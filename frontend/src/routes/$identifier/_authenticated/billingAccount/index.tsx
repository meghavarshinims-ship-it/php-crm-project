import BillingAccountList from '@/features/billing/billingAccount'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/billingAccount/' as any,
)({
  component: BillingAccountList,
})

