import { createFileRoute } from '@tanstack/react-router'
import AddEditEmployee from '@/features/employees/add'

export const Route = createFileRoute('/$identifier/_authenticated/employees/edit/$employeeId')({
    component: RouteComponent,
})

function RouteComponent() {
    return <AddEditEmployee type="edit" />
}
