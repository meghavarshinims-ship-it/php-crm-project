import ViewTemplate from '@/features/whatsApp-Business/components/viewTemplate'

import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
    '/$identifier/_authenticated/view-template/',
)({
    component: RouteComponent,
})

function RouteComponent() {
    return <ViewTemplate type="view" />
}
