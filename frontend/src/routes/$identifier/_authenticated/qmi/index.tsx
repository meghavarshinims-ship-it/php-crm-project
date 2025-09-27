import { createFileRoute } from '@tanstack/react-router'
import Employees from '@/features/qmi'

export const Route = createFileRoute('/$identifier/_authenticated/qmi/')({
  component: Employees,
})

