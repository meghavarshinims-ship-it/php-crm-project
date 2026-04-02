import AddEditNotificationTrigger from '@/features/notification-triggers/add'
import { createFileRoute } from '@tanstack/react-router'
// import { withAuth } from '@/components/withAuthAccess';

const EditWrapper = () => <AddEditNotificationTrigger type="edit" />
// const Protected = withAuth(EditWrapper,'settings.notification_trigger.view');

export const Route = createFileRoute(
    '/$identifier/_authenticated/notification-triggers/edit/$triggerId',
)({
    component: EditWrapper,
})
