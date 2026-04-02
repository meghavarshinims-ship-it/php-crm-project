import AddEditNotificationTrigger from '@/features/notification-triggers/add'
import { createFileRoute } from '@tanstack/react-router'
// import { withAuth } from '@/components/withAuthAccess';

// const Protected = withAuth(AddEditNotificationTrigger,'settings.notification_trigger.view');

export const Route = createFileRoute(
    '/$identifier/_authenticated/notification-triggers/add/add',
)({
    component: AddEditNotificationTrigger,
})
