import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import NotFoundError from '@/features/errors/not-found-error'

export const Route = createFileRoute('/$identifier/clerk/_authenticated')({
  component: AuthenticatedLayout,
  notFoundComponent: NotFoundError,
})
