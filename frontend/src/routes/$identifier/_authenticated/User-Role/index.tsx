import UserRole from '@/features/User-Role'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/User-Role/')({
    component: UserRole,
})

