import CommunityCreations from '@/features/Community-Creations'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/Community-Creations/')(
    {
        component: CommunityCreations,
    }
)
