import { createFileRoute } from '@tanstack/react-router'
import AddEditEmployee from '@/features/employees/add'

import { withAuth } from '@/components/withAuthAccess'

function RouteComponent() {
    return <AddEditEmployee type="edit" />
}

const Protected = withAuth(RouteComponent,'employees.edit');

export const Route = createFileRoute('/$identifier/_authenticated/employees/edit/$employeeId')({
    component: Protected,
})
