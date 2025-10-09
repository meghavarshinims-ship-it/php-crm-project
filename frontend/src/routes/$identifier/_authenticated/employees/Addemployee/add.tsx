import AddEditEmployee from '@/features/employees/add'
import { createFileRoute } from '@tanstack/react-router'
import { withAuth } from '@/components/withAuthAccess';

const Protected = withAuth(AddEditEmployee,'employees.add');

export const Route = createFileRoute(
    '/$identifier/_authenticated/employees/Addemployee/add',
)({
    component: Protected,
})


