import { createFileRoute } from '@tanstack/react-router'
import EmailMarketingList from '@/features/email-marketing';

import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(EmailMarketingList,'email.view');

export const Route = createFileRoute(
  '/$identifier/_authenticated/email-marketing/',
)({
  component: Protected,
})
