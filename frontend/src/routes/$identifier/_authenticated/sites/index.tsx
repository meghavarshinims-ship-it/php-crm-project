import Sites from '@/features/sites'
import { createFileRoute } from '@tanstack/react-router'
import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(Sites,'settings.sites.view');

export const Route = createFileRoute('/$identifier/_authenticated/sites/')({
  component: Protected,
})

