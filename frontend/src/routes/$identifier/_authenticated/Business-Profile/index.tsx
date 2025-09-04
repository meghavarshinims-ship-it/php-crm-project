import BusinessProfile from '@/features/Business-Profile'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/Business-Profile/')(
    {
        component: BusinessProfile,
    },
)

