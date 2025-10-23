import { createFileRoute } from '@tanstack/react-router';
import HomeBuildersSettings from '@/features/builder-options';
import { withAuth } from '@/components/withAuthAccess';

const Protected= withAuth(HomeBuildersSettings,'home_builders.settings.view');

export const Route = createFileRoute('/$identifier/_authenticated/builder-options/')({
  component: Protected,
});
