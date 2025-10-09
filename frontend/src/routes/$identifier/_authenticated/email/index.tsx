import Email from '@/features/email'
import { createFileRoute } from '@tanstack/react-router'

import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(Email,'email.view');

export const Route = createFileRoute('/$identifier/_authenticated/email/')({
  component: Protected,
})

// function RouteComponent() {
//   return <Email />
// }