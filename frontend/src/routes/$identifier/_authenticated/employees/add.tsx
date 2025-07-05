import { createFileRoute } from '@tanstack/react-router'
import AddEmployee from '@/features/employees/add'


export const Route = createFileRoute('/$identifier/_authenticated/employees/add')({
  component: AddEmployee,
})
