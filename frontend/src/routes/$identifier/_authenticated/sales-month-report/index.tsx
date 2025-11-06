import { withAuth } from '@/components/withAuthAccess';
import SalesMonthReport from '@/features/Sales-month-report'
import { createFileRoute } from '@tanstack/react-router'

const Protected = withAuth(SalesMonthReport,'contacts.view');

export const Route = createFileRoute(
    '/$identifier/_authenticated/sales-month-report/',
)({
    component: Protected,
})
