import whatsAppBusiness from '@/features/whatsApp-Business'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/whatsApp-Business/')(
    {
        component: whatsAppBusiness,
    },
)

