import ClientDetail from '@/features/contacts/ClientDetail'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
    '/$identifier/_authenticated/contacts/clientDetail',
)({
    component: ClientDetail,
})
