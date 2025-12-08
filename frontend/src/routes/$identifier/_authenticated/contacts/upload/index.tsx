import { withAuth } from '@/components/withAuthAccess';
import ContactUploadWizard from '@/features/upload/components/ContactUploadWizard'
import { createFileRoute } from '@tanstack/react-router'

const Protected = withAuth(ContactUploadWizard,'contacts.view');

export const Route = createFileRoute('/$identifier/_authenticated/contacts/upload/')({
  component: Protected,
})
