import CreateSequence from '@/features/sequence'
import { createFileRoute } from '@tanstack/react-router'

import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(CreateSequence,'employees.view');

export const Route = createFileRoute('/$identifier/_authenticated/sequence/')({
  component: Protected,
})

