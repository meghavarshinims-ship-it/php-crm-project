import SalesMonthReport from '@/features/Sales-month-report'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
    '/$identifier/_authenticated/sales-month-report/',
)({
    component: SalesMonthReport,
})
