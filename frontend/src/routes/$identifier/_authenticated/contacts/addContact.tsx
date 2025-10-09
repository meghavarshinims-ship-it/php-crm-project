import { createFileRoute } from '@tanstack/react-router'
import AddContact from '@/features/contacts/add'
import { withAuth } from '@/components/withAuthAccess';

const Protected = withAuth(AddContact,'contacts.add');

export const Route = createFileRoute('/$identifier/_authenticated/contacts/addContact')({
  component: Protected,
})
