import Phone from '@/features/phone'
import { createFileRoute } from '@tanstack/react-router'
import { withAuth } from '@/components/withAuthAccess'

const Protected = withAuth(Phone,'settings.phone.view');

export const Route = createFileRoute('/$identifier/_authenticated/phone/')({
    component: Protected,
})

