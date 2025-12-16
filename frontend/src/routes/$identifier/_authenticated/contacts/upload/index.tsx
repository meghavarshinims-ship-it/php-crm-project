import { withAuth } from '@/components/withAuthAccess';
import { index } from '@/features/upload';
import { createFileRoute } from '@tanstack/react-router'

const Protected = withAuth(index,'contacts.view');

export const Route = createFileRoute('/$identifier/_authenticated/contacts/upload/')({
  component: Protected,
})
