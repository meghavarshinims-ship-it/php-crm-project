import { createFileRoute } from '@tanstack/react-router'
import Contacts from '@/features/contacts'
import { withAuth } from '@/components/withAuthAccess';

const Protected = withAuth(Contacts,'contacts.view');

export const Route = createFileRoute('/$identifier/_authenticated/contacts/')({
  component: Protected,
})