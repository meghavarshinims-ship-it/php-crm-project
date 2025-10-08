import { createFileRoute } from '@tanstack/react-router';
import Community from '@/features/community';
import { withAuth } from '@/components/withAuthAccess';

const ProtectedCommunity = withAuth(Community,'home_builders.community.view');

export const Route = createFileRoute('/$identifier/_authenticated/community/')({
  component: ProtectedCommunity,
});
