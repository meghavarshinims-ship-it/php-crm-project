import ClientDetail from '@/features/contacts/ClientDetail'
import { createFileRoute } from '@tanstack/react-router'

import { withAuth } from '@/components/withAuthAccess';

const Protected = withAuth(ClientDetail,'contacts.edit');

export const Route = createFileRoute(
    '/$identifier/_authenticated/contacts/clientDetail',
)({
    component: Protected,
})
