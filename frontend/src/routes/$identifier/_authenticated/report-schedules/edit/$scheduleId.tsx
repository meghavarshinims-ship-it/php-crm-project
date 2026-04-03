import AddReportSchedule from '@/features/report-schedules/add'
import { createFileRoute } from '@tanstack/react-router'

const EditWrapper = () => <AddReportSchedule type="edit" />

export const Route = createFileRoute(
    '/$identifier/_authenticated/report-schedules/edit/$scheduleId',
)({
    component: EditWrapper,
})
