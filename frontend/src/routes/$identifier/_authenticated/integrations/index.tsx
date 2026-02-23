import softwareIntegration from '@/features/software-Integration'
import { createFileRoute } from '@tanstack/react-router'
import { withAuth } from '@/components/withAuthAccess'
import { z } from 'zod'

const Protected = withAuth(softwareIntegration,'settings.software_integration.view');

export const Route = createFileRoute('/$identifier/_authenticated/integrations/')(
    {
        validateSearch: z.object({
            highlight: z.string().optional(),
        }),
        component: Protected,
    },
)

