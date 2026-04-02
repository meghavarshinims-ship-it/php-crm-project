import NotificationTriggers from '@/features/notification-triggers'
import { createFileRoute } from '@tanstack/react-router'
// import { withAuth } from '@/components/withAuthAccess';

// const Protected = withAuth(NotificationTriggers,'settings.notification_trigger.view');

export const Route = createFileRoute('/$identifier/_authenticated/notification-triggers/')({
  component: NotificationTriggers,
})
