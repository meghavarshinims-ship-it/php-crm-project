import UserRole from '@/features/User-Role'
import { createFileRoute } from '@tanstack/react-router'

import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(UserRole,'settings.user_role.view');

export const Route = createFileRoute('/$identifier/_authenticated/User-Role/')({
    component: Protected,
})

