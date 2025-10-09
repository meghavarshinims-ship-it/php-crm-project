import BusinessProfile from '@/features/Business-Profile'
import { createFileRoute } from '@tanstack/react-router'
import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(BusinessProfile,'settings.business_profile.view');

export const Route = createFileRoute('/$identifier/_authenticated/company-Profile/')(
    {
        component: Protected,
    },
)

