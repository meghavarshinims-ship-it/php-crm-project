import { createFileRoute } from '@tanstack/react-router'
import Dashboard from '@/features/dashboard'

export const Route = createFileRoute('/$identifier/_authenticated/')({
  component: Dashboard,
})
