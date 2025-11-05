import { createFileRoute } from '@tanstack/react-router'
//import FolderTemplatesList from '@/features/email-marketing/folder'
import TableTemplates from '@/features/email-marketing/components/EmailMarketingTable/TableTemplates'

import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(TableTemplates,'email.view');

export const Route = createFileRoute(
  '/$identifier/_authenticated/email-marketing/folder/$id',
)({
  component: Protected,
})
