import whatsAppBusiness from '@/features/whatsApp-Business'
import { createFileRoute } from '@tanstack/react-router'
import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(whatsAppBusiness,'settings.whatsapp_setup.view');

export const Route = createFileRoute('/$identifier/_authenticated/whatsApp-setup/')(
    {
        component: Protected,
    },
)

