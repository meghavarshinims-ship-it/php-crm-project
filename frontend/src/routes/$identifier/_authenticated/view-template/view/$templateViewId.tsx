import ViewTemplate from '@/features/whatsApp-Business/components/viewTemplate'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
    '/$identifier/_authenticated/view-template/view/$templateViewId',
)({
    component: RouteComponent,
})

function RouteComponent() {
    return (
        <ViewTemplate type="view" />
    )
}
