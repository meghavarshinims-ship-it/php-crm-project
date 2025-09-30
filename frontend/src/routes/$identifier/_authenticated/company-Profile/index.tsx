import BusinessProfile from '@/features/Business-Profile'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/company-Profile/')(
    {
        component: BusinessProfile,
    },
)

