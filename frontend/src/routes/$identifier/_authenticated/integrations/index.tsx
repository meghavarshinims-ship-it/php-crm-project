import softwareIntegration from '@/features/software-Integration'
import { createFileRoute } from '@tanstack/react-router'
import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(softwareIntegration,'settings.software_integration.view');

export const Route = createFileRoute('/$identifier/_authenticated/integrations/')(
    {
        component: Protected,
    },
)

