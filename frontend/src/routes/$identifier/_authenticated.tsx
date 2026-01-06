import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'

export const Route = createFileRoute('/$identifier/_authenticated')({
  component: AuthenticatedLayout,
})
