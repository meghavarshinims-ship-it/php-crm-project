import { createFileRoute } from '@tanstack/react-router'
import Employees from '@/features/employees'
import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(Employees,'employees.view');

export const Route = createFileRoute('/$identifier/_authenticated/employees/')({
  component: Protected,
})

