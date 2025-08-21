import MyProfiles from '@/features/my-profile'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/my-profile/')(
    {
        component: MyProfiles,
    },
)

