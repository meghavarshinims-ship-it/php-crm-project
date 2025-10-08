import { createFileRoute } from '@tanstack/react-router'
import Opportunities from '@/features/opportunities'
import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(Opportunities,'opportunities.view');

export const Route = createFileRoute('/$identifier/_authenticated/opportunities/')({
  component: Protected,
})