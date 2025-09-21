import softwareIntegration from '@/features/software-Integration'
import { createFileRoute } from '@tanstack/react-router'


export const Route = createFileRoute('/$identifier/_authenticated/software-Integration/')(
    {
        component: softwareIntegration,
    },
)

