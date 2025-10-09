import { createFileRoute } from '@tanstack/react-router'
import ClientDetail from '@/features/contacts/ClientDetail'

export const Route = createFileRoute(
  '/$identifier/_authenticated/contacts/edit/$id',
)({
  component: ClientDetail,
})
