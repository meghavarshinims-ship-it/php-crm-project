import CreateTemplate from '@/features/whatsApp-Business/components/createTemplate'
// import createTemplet from '@/features/whatsApp-Business/createTemplet'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/create-template/')(
    {
        component: CreateTemplate,
    },
)

