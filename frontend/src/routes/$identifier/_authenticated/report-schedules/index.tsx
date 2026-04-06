import ReportSchedules from '@/features/report-schedules'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/report-schedules/')({
  component: ReportSchedules,
})
