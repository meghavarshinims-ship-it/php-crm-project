import { createFileRoute } from '@tanstack/react-router'
import Employees from '@/features/employees'

export const Route = createFileRoute('/$identifier/_authenticated/employees/')({
  component: Employees,
})

