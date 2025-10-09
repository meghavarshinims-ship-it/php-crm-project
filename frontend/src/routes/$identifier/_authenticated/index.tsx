import { createFileRoute } from '@tanstack/react-router'
import Dashboard from '@/features/dashboard'
import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(Dashboard,'settings.whatsapp_setup.view');

export const Route = createFileRoute('/$identifier/_authenticated/')({
  component: Protected,
})
