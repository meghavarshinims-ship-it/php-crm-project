import CreateTemplate from '@/features/whatsApp-Business/components/createTemplate'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/create-template/')(
    {
        component: RouteComponent,
    },
)

function RouteComponent() {
    return <CreateTemplate type="add" />
}