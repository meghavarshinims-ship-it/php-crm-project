import { createFileRoute } from '@tanstack/react-router'
import Employees from '@/features/qmi'
import { withAuth } from '@/components/withAuthAccess'
const ProtectedCommunity = withAuth(Employees,'home_builders.qmi_brochure.view');

export const Route = createFileRoute('/$identifier/_authenticated/qmi/')({
  component: ProtectedCommunity,
})

