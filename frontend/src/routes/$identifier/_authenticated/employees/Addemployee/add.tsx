import AddEditEmployee from '@/features/employees/add'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
    '/$identifier/_authenticated/employees/Addemployee/add',
)({
    component: AddEditEmployee,
})


