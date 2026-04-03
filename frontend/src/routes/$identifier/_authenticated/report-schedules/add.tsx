import AddReportSchedule from '@/features/report-schedules/add'
import { createFileRoute } from '@tanstack/react-router'

const AddWrapper = () => <AddReportSchedule type="add" />

export const Route = createFileRoute(
    '/$identifier/_authenticated/report-schedules/add',
)({
    component: AddWrapper,
})
